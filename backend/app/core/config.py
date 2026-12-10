import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

load_dotenv()

class Settings(BaseSettings):
    PROJECT_NAME: str = "LoreQuill AI Studio"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./lorequill.db")
    
    # LLM Settings
    DEFAULT_LLM_PROVIDER: str = "lm_studio"
    DEFAULT_BASE_URL: str = "http://127.0.0.1:1235/v1"
    DEFAULT_API_KEY: str = "lm-studio"
    DEFAULT_MODEL: str = "local-model"
    
    class Config:
        env_file = ".env"

settings = Settings()
