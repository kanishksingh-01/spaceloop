"""
SpaceLoop Fraud Engine Database Session & Repository Layer
Reuses existing database models (User, Space, Booking, FraudEventRecord, FraudAlertRecord).
"""
import logging
import os
from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from config import Config
from models import db, User, Space, Booking, DeviceSession, FraudEventRecord, FraudAlertRecord

logger = logging.getLogger("spaceloop.fraud.db")

_is_production = (
    os.environ.get("FLASK_ENV") == "production"
    or os.environ.get("ENV") == "production"
    or bool(os.environ.get("RENDER"))
    or bool(os.environ.get("VERCEL"))
)

# Configure SQLAlchemy engine using the project's canonical DB URI
try:
    engine = create_engine(
        Config.SQLALCHEMY_DATABASE_URI,
        connect_args={"check_same_thread": False} if "sqlite" in Config.SQLALCHEMY_DATABASE_URI else {}
    )
except Exception as primary_exc:
    _fallback_uri = Config.SQLALCHEMY_DATABASE_URI
    if "postgresql" in _fallback_uri and "+psycopg2" not in _fallback_uri:
        _fallback_uri = _fallback_uri.replace("postgresql://", "postgresql+psycopg2://", 1)
        logger.warning("Primary fraud DB engine failed (%s); retrying with psycopg2 driver.", type(primary_exc).__name__)
    elif _is_production:
        logger.error("Fraud DB engine initialization failed in production: %s", primary_exc)
        raise
    else:
        logger.warning("Primary fraud DB engine failed (%s); falling back to local SQLite in non-production.", type(primary_exc).__name__)
        _fallback_uri = "sqlite:///app.db"
    engine = create_engine(
        _fallback_uri,
        connect_args={"check_same_thread": False} if "sqlite" in _fallback_uri else {}
    )
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency for thread-safe database sessions."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


from sqlalchemy import inspect, text
from models import db, User, Space, Booking, DeviceSession, FraudEventRecord, FraudAlertRecord, RiskAssessment


def ensure_fraud_tables():
    """Ensures device_sessions, risk_assessments, fraud_events and fraud_alerts tables exist."""
    try:
        DeviceSession.__table__.create(bind=engine, checkfirst=True)
        RiskAssessment.__table__.create(bind=engine, checkfirst=True)
        FraudEventRecord.__table__.create(bind=engine, checkfirst=True)
        FraudAlertRecord.__table__.create(bind=engine, checkfirst=True)

        inspector = inspect(engine)
        if "spaces" in inspector.get_table_names():
            space_cols = {col["name"] for col in inspector.get_columns("spaces")}
            if "embedding_json" not in space_cols:
                with engine.connect() as conn:
                    col_type = "JSON" if "postgres" in str(engine.url).lower() else "TEXT"
                    conn.execute(text(f"ALTER TABLE spaces ADD COLUMN embedding_json {col_type}"))
                    conn.commit()
    except Exception as exc:
        logger.warning("ensure_fraud_tables encountered an error: %s", exc)


# Ensure tables are present on module load
ensure_fraud_tables()
