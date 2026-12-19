import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    APP_NAME: str = "HypoDrive AI Prediction & Data Processing Service"
    VERSION: str = "1.0.0"
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    STALE_READING_MINUTES: int = int(os.getenv("STALE_READING_MINUTES", "180"))
    ALLOWED_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
        if o.strip()
    ]

settings = Settings()
