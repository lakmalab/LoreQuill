from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.db.database import get_db, engine, Base
from app.models.models import Novel, Volume, Chapter, Character, PlotThread
from app.core.config import settings
from app.core.llm import LLMConfig, LLMClient
from app.services.memory_engine import MemoryEngine
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from openai import APIConnectionError, APIStatusError

# Create database tables
Base.metadata.create_all(bind=engine)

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
    world_bible: Optional[dict] = None

class NovelRead(BaseModel):
    id: int
    title: str
    description: str
    world_bible: Optional[dict] = None
    class Config:
        from_attributes = True

class ChapterGenerateRequest(BaseModel):
    novel_id: int
    chapter_number: int
    outline: str
    provider_config: Optional[Dict[str, Any]] = None

# --- Routes ---
@app.get("/novels", response_model=List[NovelRead])
def get_novels(db: Session = Depends(get_db)):
    return db.query(Novel).all()

@app.post("/novels", response_model=NovelRead)
def create_novel(novel: NovelCreate, db: Session = Depends(get_db)):
    db_novel = Novel(
        title=novel.title,
        description=novel.description,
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
    
    context = memory.assemble_context(req.novel_id, req.chapter_number)
    
    prompt = f"""
    {context}
    
    CURRENT CHAPTER OUTLINE:
    {req.outline}
    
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
    
    return {"content": content}
