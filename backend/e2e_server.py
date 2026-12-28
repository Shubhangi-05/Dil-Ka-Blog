"""Isolated database for local browser tests."""
import atexit
import os
import secrets
import tempfile

workspace = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = "sqlite:///" + workspace.name + "/browser.db"
os.environ["SECRET_KEY"] = secrets.token_hex(32)
os.environ["UPLOAD_DIR"] = workspace.name + "/media"
os.environ["AI_URL"] = ""
os.environ["AI_MODEL"] = ""
os.environ["AI_KEY"] = ""
os.environ["AI_LOCAL"] = os.getenv("LIVE_AI", "false")

from app.main import app
from app.database import Base, engine

Base.metadata.create_all(engine)
atexit.register(engine.dispose)
