from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.database import init_db
from app.api import storage, cache, comprehensive
from app.background_tasks import periodic_storage_monitor
import os
import asyncio
from dotenv import load_dotenv

load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    
    # Start background storage monitoring
    asyncio.create_task(periodic_storage_monitor())
    
    yield
    # Shutdown
    pass

app = FastAPI(
    title="macOS Storage Monitor API",
    description="Intelligent storage monitoring and cleanup system",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(storage.router)
app.include_router(cache.router)
app.include_router(comprehensive.router)

@app.get("/")
async def root():
    return {
        "message": "macOS Storage Monitor API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
