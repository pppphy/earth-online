import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

# Database: use PostgreSQL on Render, SQLite locally
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'database.db'}")

# DeepSeek API
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "")
DEEPSEEK_API_URL = os.getenv("DEEPSEEK_API_URL", "https://api.deepseek.com/v1/chat/completions")

# App
SECRET_KEY = os.getenv("SECRET_KEY", "earth-online-secret-key-2026")
DEBUG = os.getenv("FLASK_ENV", "development") == "development"
