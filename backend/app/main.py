from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.api import api_router
from app.models.base import create_db_and_tables

app = FastAPI(
    title="ZenithIQ AI Wealth & Trading Intelligence Platform",
    description="Unified trading and intelligence platform powered by SnapTrade",
    version="0.1.0"
)

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Welcome to the SnapTrade AI Intelligence API"}

app.include_router(api_router, prefix="/api/v1")
