"""
Database connection & session management for NeonDB PostgreSQL.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from config import settings

# ─── Engine ───────────────────────────────────────────────
# NeonDB requires SSL – the connection string already has ?sslmode=require
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,       # auto-reconnect stale connections
    pool_size=5,              # keep 5 connections ready
    max_overflow=10,          # allow 10 extra under load
    echo=False,               # set True to see SQL logs
)

# ─── Session Factory ──────────────────────────────────────
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    """
    FastAPI dependency – yields a DB session per request,
    and auto-closes it when done.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Create all tables defined in db_models.py.
    Safe to call multiple times – only creates if not exists.
    """
    from models.db_models import Base
    Base.metadata.create_all(bind=engine)
