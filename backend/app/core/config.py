import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "NEON VELOCITY: BLACKLIST OVERDRIVE"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "c2VjcmV0X25lb25fdmVsb2NpdHlfYmxhY2tsaXN0X3N5bmRpY2F0ZV8yMDI2"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 horas
    DATABASE_URL: str = "sqlite:///./data/velocity.db"
    HOST: str = "127.0.0.1"
    PORT: int = 8000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
