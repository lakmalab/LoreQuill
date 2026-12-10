import chromadb
from chromadb.utils import embedding_functions
from sqlalchemy.orm import Session
from typing import List, Optional
from app.models.models import Chapter

class VectorStore:
    def __init__(self, db_path: str = "chroma_db"):
        self.client = chromadb.PersistentClient(path=db_path)
        self.embedding_function = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )

    def get_collection(self, novel_id: int):
        collection_name = f"novel_{novel_id}"
        return self.client.get_or_create_collection(
            name=collection_name,
            embedding_function=self.embedding_function
        )

    def add_chapter_embedding(self, novel_id: int, chapter_id: int, content: str):
        collection = self.get_collection(novel_id)
        collection.add(
            documents=[content],
            ids=[str(chapter_id)]
        )

    def query_relevant_chapters(self, novel_id: int, query_text: str, n_results: int = 3):
        collection = self.get_collection(novel_id)
        results = collection.query(
            query_texts=[query_text],
            n_results=n_results
        )
        return results
