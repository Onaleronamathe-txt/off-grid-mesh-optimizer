# backend/utils/logger.py
import logging
import logging.handlers
import os

def setup_logger(name):
    """Configure logging for the application."""
    
    # Create logs folder
    os.makedirs("logs", exist_ok=True)
    
    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)
    
    # Console output (what you see in terminal)
    console = logging.StreamHandler()
    console.setLevel(logging.DEBUG)
    
    # File output (stored in logs/)
    file_handler = logging.handlers.RotatingFileHandler(
        "logs/mesh_simulator.log",
        maxBytes=10485760,  # 10MB before rotating
        backupCount=5
    )
    file_handler.setLevel(logging.DEBUG)
    
    # Format (what the log message looks like)
    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    console.setFormatter(formatter)
    file_handler.setFormatter(formatter)
    
    logger.addHandler(console)
    logger.addHandler(file_handler)
    
    return logger