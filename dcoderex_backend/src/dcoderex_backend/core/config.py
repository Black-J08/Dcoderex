"""Application configuration loaded from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Backend configuration with sensible defaults for local development."""

    # External API keys
    tavily_api_key: str = ""
    openrouter_api_key: str = ""

    # Model configuration
    model_name: str = "openrouter:nvidia/nemotron-3.5-lightning:free"

    # Server configuration
    host: str = "0.0.0.0"
    port: int = 8000

    # Logging
    log_level: str = "INFO"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()