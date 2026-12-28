
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    APP_NAME: str = "Dil Ka Blog API"

    DATABASE_URL: str

    SECRET_KEY: str = Field(min_length=1)
    AI_URL: str = ""
    AI_LOCAL: bool = False
    AI_MODEL: str = ""
    AI_KEY: str = ""

    ALGORITHM: str = "HS256"

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
