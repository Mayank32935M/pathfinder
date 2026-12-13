from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.db import init_db
from app.routers import auth, careers, careerverse, discovery, futureme, health, myspace, profile


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    settings.FUTUREME_DIR.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/storage",
    StaticFiles(directory=str(settings.STORAGE_DIR)),
    name="storage",
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(futureme.router)
app.include_router(careers.router)
app.include_router(discovery.router)
app.include_router(myspace.router)
app.include_router(careerverse.router)
