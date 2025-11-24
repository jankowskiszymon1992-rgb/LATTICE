import os
from typing import Optional, List
from openai import OpenAI, APIError, RateLimitError, APITimeoutError

class LLMClient:
    def __init__(self):
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is not set in environment")
        self.client = OpenAI(api_key=api_key)
        self.default_model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

    def generate(self, prompt: str, model: Optional[str] = None, temperature: float = 0.4, max_tokens: int = 800) -> str:
        try:
            used_model = model or self.default_model
            resp = self.client.responses.create(
                model=used_model,
                input=prompt,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return resp.output_text
        except (APITimeoutError, RateLimitError) as e:
            raise RuntimeError(f"LLM temporary error: {str(e)}")
        except APIError as e:
            raise RuntimeError(f"LLM API error: {str(e)}")

llm_client_singleton: Optional[LLMClient] = None

def get_llm_client() -> LLMClient:
    global llm_client_singleton
    if llm_client_singleton is None:
        llm_client_singleton = LLMClient()
    return llm_client_singleton
