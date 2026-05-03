"""Configuration module for JARVIS AI Study Assistant."""
import os
from dotenv import load_dotenv

# Always load .env from the same directory as this config file
_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(_BASE_DIR, ".env"))

AI_PROVIDER = os.getenv("AI_PROVIDER", "g4f")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
DEFAULT_CITY = os.getenv("DEFAULT_CITY", "Islamabad")
DEFAULT_COUNTRY = os.getenv("DEFAULT_COUNTRY", "PK")
PRAYER_METHOD = int(os.getenv("PRAYER_METHOD", "2"))
DATABASE_PATH = os.path.join(os.path.dirname(__file__), "data", "jarvis.db")
FLASK_ENV = os.getenv("FLASK_ENV", "production")
PORT = int(os.getenv("PORT", "5000"))
