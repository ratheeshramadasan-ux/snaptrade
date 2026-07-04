from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "ZenithIQ AI Wealth & Trading Intelligence Platform"
    API_V1_STR: str = "/api/v1"
    
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/snaptrade"
    
    SNAPTRADE_CLIENT_ID: Optional[str] = None
    SNAPTRADE_CONSUMER_KEY: Optional[str] = None
    
    KAFKA_BOOTSTRAP_SERVERS: str = "localhost:9092"
    REDIS_URL: str = "redis://localhost:6380/0"
    
    OPENAI_API_KEY: Optional[str] = None

    class Config:
        env_file = ".env"

settings = Settings()
