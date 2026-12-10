import os
from typing import List, Dict, Any, Optional
from openai import OpenAI
from pydantic import BaseModel, Field

class LLMConfig(BaseModel):
    provider: str  # "lm_studio", "openai", "openrouter", "custom"
    base_url: str
    api_key: Optional[str] = None
    model: str
    temperature: float = 0.7
    max_tokens: int = 4096

class LLMClient:
    def __init__(self, config: LLMConfig):
        self.config = config
        self.client = OpenAI(
            base_url=config.base_url,
            api_key=config.api_key if config.api_key else "lm-studio"
        )

    def generate_prose(self, prompt: str, **kwargs) -> str:
        response = self.client.chat.completions.create(
            model=self.config.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=self.config.temperature,
            max_tokens=self.config.max_tokens,
            **kwargs
        )
        return response.choices[0].message.content

    def extract_state(self, content: str, response_format: Dict[str, Any]) -> Dict[str, Any]:
        """
        Uses structured output (JSON) to extract memory updates from a chapter.
        """
        response = self.client.chat.completions.create(
            model=self.config.model,
            messages=[
                {"role": "system", "content": "Extract summary and state updates from the following novel chapter. Return ONLY JSON."},
                {"role": "user", "content": content}
            ],
            response_format=response_format,
            temperature=0.1
        )
        return response.choices[0].message.content
