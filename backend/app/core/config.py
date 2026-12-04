from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "FolioStudio API"
    ai_provider: str = "auto"  # auto | openai | gemini | claude | ollama | offline
    openai_api_key: str = ""
    gemini_api_key: str = ""
    anthropic_api_key: str = ""
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2"
    cors_origins: str = "http://localhost:3004,http://127.0.0.1:3004,http://localhost:3000"
    max_upload_bytes: int = 8 * 1024 * 1024

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
