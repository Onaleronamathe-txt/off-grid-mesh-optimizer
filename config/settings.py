# config/settings.py
import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    """Central configuration for the entire system."""
    
    # Environment
    ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
    DEBUG = os.getenv("DEBUG", "True").lower() == "true"
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
    
    # API Configuration
    API_HOST = os.getenv("API_HOST", "0.0.0.0")
    API_PORT = int(os.getenv("API_PORT", 8000))
    
    # Simulation Settings
    MAX_NODES = int(os.getenv("MAX_NODES", 100))
    MAX_BATTERY_CAPACITY = int(os.getenv("MAX_BATTERY_CAPACITY", 500))
    
    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

 
settings = Settings()