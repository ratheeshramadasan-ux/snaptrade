from cryptography.fernet import Fernet
import os
from app.core.config import settings

# In a production app, the ENCRYPTION_KEY should be in an environment variable
# and rotated regularly. For this demo, we'll use a fixed key if not provided.
ENCRYPTION_KEY = os.getenv("DB_ENCRYPTION_KEY", Fernet.generate_key().decode())

cipher_suite = Fernet(ENCRYPTION_KEY.encode())

def encrypt_string(value: str) -> str:
    if not value:
        return ""
    return cipher_suite.encrypt(value.encode()).decode()

def decrypt_string(value: str) -> str:
    if not value:
        return ""
    try:
        return cipher_suite.decrypt(value.encode()).decode()
    except Exception:
        return ""
