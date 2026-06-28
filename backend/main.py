from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from config import settings
from database import init_db
from routes import generate, variations, estimate, export, projects, chat, camera, suggestions, architect


# ─── Lifespan: Run once on startup ───────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables in NeonDB
    print("🔗 Connecting to NeonDB PostgreSQL...")
    init_db()
    print("✅ Database tables created / verified!")
    yield
    # Shutdown
    print("👋 Shutting down...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AI-Powered Architectural Design System — Browser-Based CAD + Gemini AI",
    lifespan=lifespan,
)

# ─── CORS Middleware ──────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, use settings.ALLOWED_ORIGINS
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Register Routes ─────────────────────────────────────
app.include_router(generate.router, prefix=settings.API_PREFIX, tags=["Generate"])
app.include_router(variations.router, prefix=settings.API_PREFIX, tags=["Variations"])
app.include_router(suggestions.router, prefix=settings.API_PREFIX, tags=["Suggestions"])
app.include_router(estimate.router, prefix=settings.API_PREFIX, tags=["Cost Estimate"])
app.include_router(export.router, prefix=settings.API_PREFIX, tags=["Export"])
app.include_router(projects.router, prefix=settings.API_PREFIX, tags=["Projects"])
app.include_router(chat.router, prefix=settings.API_PREFIX, tags=["AI Chat"])
app.include_router(camera.router, prefix=settings.API_PREFIX, tags=["Camera"])
app.include_router(architect.router, prefix=settings.API_PREFIX, tags=["Architect Report"])


@app.get("/")
async def root():
    return {
        "name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "running",
        "docs": "/docs",
        "message": "AI Architect Pro Backend — Visit /docs for API documentation",
    }


@app.get("/health")
async def health_check():
    db_connected = False
    try:
        from database import engine
        with engine.connect() as conn:
            conn.execute(__import__("sqlalchemy").text("SELECT 1"))
            db_connected = True
    except Exception:
        pass
    return {
        "status": "healthy",
        "api_key_configured": bool(settings.OPENAI_API_KEY),
        "database_connected": db_connected,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
