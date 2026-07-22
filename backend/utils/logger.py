import logging
import sys

def setup_logger(name):
    """Setup logger with UTF-8 encoding support."""
    logger = logging.getLogger(name)
    logger.setLevel(logging.INFO)
    
    # Create console handler with UTF-8 support
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(logging.INFO)
    
    # Create formatter
    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    handler.setFormatter(formatter)
    
    # Add handler to logger
    if not logger.handlers:
        logger.addHandler(handler)
    
    return logger