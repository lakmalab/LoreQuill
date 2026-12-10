import json
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.db.database import get_db, engine, Base
from app.models.models import Novel, Volume, Chapter, Character, PlotThread
from app.core.config import settings
from app.core.llm import LLMConfig, LLMClient
from app.services.memory_engine import MemoryEngine
from app.services.vector_store import VectorStore
from app.services.reference_research import ReferenceResearch
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from openai import APIConnectionError, APIStatusError
from sqlalchemy import text

# Create database tables
Base.metadata.create_all(bind=engine)


def ensure_database_schema() -> None:
    with engine.begin() as connection:
        novel_columns = {
            row[1]
            for row in connection.execute(text("PRAGMA table_info(novels)")).fetchall()
        }
        if "plot_type" not in novel_columns:
            connection.execute(text("ALTER TABLE novels ADD COLUMN plot_type VARCHAR"))
        if "references" not in novel_columns:
            connection.execute(text("ALTER TABLE novels ADD COLUMN \"references\" JSON"))


ensure_database_schema()

app = FastAPI(title=settings.PROJECT_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Schemas ---
class NovelCreate(BaseModel):
    title: str
    description: str
    plot_type: str
    references: List[str] = []
    world_bible: Optional[dict] = None

class NovelRead(BaseModel):
    id: int
    title: str
    description: str
    plot_type: Optional[str] = None
    references: Optional[List[str]] = None
    world_bible: Optional[dict] = None
    class Config:
        from_attributes = True

class ChapterGenerateRequest(BaseModel):
    novel_id: int
    chapter_number: int
    outline: str
    provider_config: Optional[Dict[str, Any]] = None

class ChapterCreateRequest(BaseModel):
    novel_id: int
    volume_id: int
    chapter_number: int
    title: str
    content: str
    summary: Optional[str] = None
    state_diffs: Optional[dict] = None

# --- Routes ---
@app.get("/novels", response_model=List[NovelRead])
def get_novels(db: Session = Depends(get_db)):
    return db.query(Novel).all()

@app.post("/novels", response_model=NovelRead)
def create_novel(novel: NovelCreate, db: Session = Depends(get_db)):
    db_novel = Novel(
        title=novel.title,
        description=novel.description,
        plot_type=novel.plot_type,
        references=novel.references,
        world_bible=novel.world_bible
    )
    db.add(db_novel)
    db.commit()
    db.refresh(db_novel)
    return db_novel

@app.get("/novels/{novel_id}/volumes")
def get_volumes(novel_id: int, db: Session = Depends(get_db)):
    return db.query(Volume).filter(Volume.novel_id == novel_id).all()

@app.get("/novels/{novel_id}/chapters")
def get_chapters(novel_id: int, db: Session = Depends(get_db)):
    return db.query(Chapter).join(Volume).filter(Volume.novel_id == novel_id).all()

@app.get("/novels/{novel_id}/characters")
def get_characters(novel_id: int, db: Session = Depends(get_db)):
    return db.query(Character).filter(Character.novel_id == novel_id).all()

@app.get("/novels/{novel_id}/plot_threads")
def get_plot_threads(novel_id: int, db: Session = Depends(get_db)):
    return db.query(PlotThread).filter(PlotThread.novel_id == novel_id).all()

@app.post("/chapters")
def save_chapter(req: ChapterCreateRequest, db: Session = Depends(get_db)):
    chapter = Chapter(
        title=req.title,
        content=req.content,
        summary=req.summary,
        novel_id=req.novel_id,
        volume_id=req.volume_id,
        chapter_number=req.chapter_number,
        state_diffs=req.state_diffs
    )
    db.add(chapter)
    db.commit()
    db.refresh(chapter)
    return chapter

@app.post("/generate_chapter")
def generate_chapter(req: ChapterGenerateRequest, db: Session = Depends(get_db)):
    novel = db.query(Novel).filter(Novel.id == req.novel_id).first()
    if not novel:
        raise HTTPException(status_code=404, detail="Novel not found")

    llm = LLMConfig(
        provider=req.provider_config.get("provider", settings.DEFAULT_LLM_PROVIDER) if req.provider_config else settings.DEFAULT_LLM_PROVIDER,
        base_url=req.provider_config.get("base_url", settings.DEFAULT_BASE_URL) if req.provider_config else settings.DEFAULT_BASE_URL,
        api_key=req.provider_config.get("api_key", settings.DEFAULT_API_KEY) if req.provider_config else settings.DEFAULT_API_KEY,
        model=req.provider_config.get("model", settings.DEFAULT_MODEL) if req.provider_config else settings.DEFAULT_MODEL,
        temperature=req.provider_config.get("temperature", 0.7) if req.provider_config else 0.7,
        max_tokens=req.provider_config.get("max_tokens", 4096) if req.provider_config else 4096
    )
    client = LLMClient(llm)
    memory = MemoryEngine(db, client)
    vector_store = VectorStore()
    
    context = memory.assemble_context(req.novel_id, req.chapter_number)
    
    # Add RAG search
    relevant_docs = []
    if req.outline:
        results = vector_store.query_relevant_chapters(req.novel_id, req.outline)
        if results and results['documents']:
            relevant_docs = results['documents']

    reference_research = ""
    if novel.plot_type in ("Fanfic", "Alternate Universe") and novel.references:
        try:
            research = ReferenceResearch().search_source_work(novel.references[0])
            reference_research = research["summary"]
        except Exception as exc:
            print(f"Reference research failed: {exc}")
            reference_research = "Online reference research unavailable. Use only facts already supplied by canon context or clearly mark uncertainty."

    prompt = f"""
    {context}
    
    RELEVANT PREVIOUS CHAPTERS:
    {relevant_docs if relevant_docs else "None found."}

    SOURCE WORK REFERENCE CONTEXT:
    {reference_research or "No online references found. Do not invent canon facts."}
    
    CURRENT CHAPTER OUTLINE:
    {req.outline}
    
    STORY SETUP:
    Plot type: {novel.plot_type or "Original"}
    Premise: {novel.description}
    References: {novel.references or []}

    {"SOURCE WORK INSTRUCTION: This is fanfiction or alternate-universe fiction. Use the supplied Source Work Reference Context to preserve canon details about characters, setting, terminology, and timeline. Distinguish canon facts from this story's changes, and do not invent facts when reliable references are unavailable." if novel.plot_type in ("Fanfic", "Alternate Universe") else ""}

    Instructions: Write a high-quality, immersive webnovel chapter following these beats. Use a prose-heavy, dialogue-driven style.
    """
    
    try:
        content = client.generate_prose(prompt)
    except APIConnectionError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Could not connect to the LLM server at {llm.base_url}. Start the local model server or check the provider configuration."
        ) from exc
    except APIStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"The LLM server returned an error ({exc.status_code})."
        ) from exc
    
    # Step 3: Post-Chapter Memory Extraction
    try:
        updates = memory.extract_updates(content)
        if isinstance(updates, str):
            updates = json.loads(updates)
    except Exception as e:
        print(f"Memory extraction failed: {e}")
        updates = {}

    # Save the new chapter's content to the vector store
    vector_store.add_chapter_embedding(req.novel_id, req.chapter_number, content)

    return {
        "content": content,
        "memory_diff": updates
    }
