import json
from sqlalchemy.orm import Session
from app.models.models import Novel, Character, PlotThread, Chapter
from app.core.llm import LLMClient

class MemoryEngine:
    def __init__(self, db: Session, llm_client: LLMClient):
        self.db = db
        self.llm = llm_client

    def assemble_context(self, novel_id: int, chapter_number: int) -> str:
        novel = self.db.query(Novel).filter(Novel.id == novel_id).first()
        if not novel:
            return ""
        
        characters = self.db.query(Character).filter(Character.novel_id == novel_id).all()
        char_context = json.dumps([{"name": c.name, "status": c.current_status} for c in characters], default=str)
        
        threads = self.db.query(PlotThread).filter(PlotThread.novel_id == novel_id).all()
        thread_context = json.dumps([{"description": t.description, "status": t.status} for t in threads], default=str)
        
        prev_chapter = self.db.query(Chapter).filter(
            Chapter.novel_id == novel_id,
            Chapter.chapter_number == chapter_number - 1
        ).order_by(Chapter.chapter_number.desc()).first()
        
        prev_content = prev_chapter.content if prev_chapter else "Beginning of story."
        
        return f"""
        WORLD BIBLE: {novel.world_bible}
        
        CHARACTERS:
        {char_context}
        
        PLOT THREADS:
        {thread_context}
        
        PREVIOUS CHAPTER:
        {prev_content}
        """

    def extract_updates(self, content: str) -> dict:
        # This will be used in Step 3 of the workflow
        response_format = {
            "type": "json_object",
            "schema": {
                "type": "object",
                "properties": {
                    "summary": {"type": "string", "description": "150-word summary of the chapter"},
                    "character_updates": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "name": {"type": "string"},
                                "status_change": {"type": "string"},
                                "new_items": {"type": "array", "items": {"type": "string"}}
                            }
                        }
                    },
                    "plot_updates": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "description": {"type": "string"},
                                "status": {"type": "string"}
                            }
                        }
                    }
                }
            }
        }
        return self.llm.extract_state(content, response_format)
