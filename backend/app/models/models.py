from sqlalchemy import Column, Integer, String, Text, ForeignKey, Float, JSON, Boolean, DateTime
from sqlalchemy.orm import relationship
from ..db.database import Base
import datetime
from typing import Optional

class Novel(Base):
    __tablename__ = "novels"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    # New fields for the Wizard
    plot_type = Column(String)  # e.g., "Original", "Fanfic", "Alternate Universe"
    references = Column(JSON)    # List of sources/characters to reference
    
    world_bible = Column(JSON)  # Compact rules, tone, style
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    volumes = relationship("Volume", back_populates="novel")

class Volume(Base):
    __tablename__ = "volumes"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    novel_id = Column(Integer, ForeignKey("novels.id"))
    
    novel = relationship("Novel", back_populates="volumes")
    chapters = relationship("Chapter", back_populates="volume")

class Chapter(Base):
    __tablename__ = "chapters"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    content = Column(Text)
    summary = Column(Text) # 150-word summary
    novel_id = Column(Integer, ForeignKey("novels.id"))
    volume_id = Column(Integer, ForeignKey("volumes.id"))
    chapter_number = Column(Integer)
    
    volume = relationship("Volume", back_populates="chapters")
    # Metadata for the "Memory Engine"
    state_diffs = Column(JSON) # Character/Plot updates from Step 3
    embedding_id = Column(String, nullable=True) # For vector search

class Character(Base):
    __tablename__ = "characters"
    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"))
    name = Column(String)
    description = Column(Text)
    # Dynamic state from the Memory Engine
    current_status = Column(JSON) # Physical/Mental status, inventory, goals
    relationships = Column(JSON) # Relationship shifts
    
    novel = relationship("Novel")

class PlotThread(Base):
    __tablename__ = "plot_threads"
    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"))
    description = Column(Text)
    status = Column(String) # Open, Closed, Foreshadowing
    is_resolved = Column(Boolean, default=False)

class LoreEntry(Base):
    __tablename__ = "lore_entries"
    id = Column(Integer, primary_key=True, index=True)
    novel_id = Column(Integer, ForeignKey("novels.id"))
    category = Column(String) # e.g., Geography, Magic System
    content = Column(Text)
