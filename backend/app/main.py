from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.database import Base, engine
import app.models

from app.routers import auth, users, study, dashboard
from app.routes import ai

# ----------------------------------------------------
# Create Database Tables
# ----------------------------------------------------

Base.metadata.create_all(bind=engine)

# ----------------------------------------------------
# FastAPI App
# ----------------------------------------------------

app = FastAPI(
    title="LifeAssist AI Backend",
    description="Production-ready FastAPI backend powering LifeAssist AI.",
    version="1.0.0"
)

# ----------------------------------------------------
# Static Files & Templates
# ----------------------------------------------------

app.mount(
    "/static",
    StaticFiles(directory="static"),
    name="static"
)

templates = Jinja2Templates(directory="templates")

# ----------------------------------------------------
# CORS
# ----------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------------------------------
# API Routes
# ----------------------------------------------------

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(study.router)
app.include_router(dashboard.router)
app.include_router(ai.router)

# ----------------------------------------------------
# Frontend Page Routes  (served by Jinja2)
# ----------------------------------------------------

@app.get("/", include_in_schema=False)
async def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")

@app.get("/login", include_in_schema=False)
async def login_page(request: Request):
    return templates.TemplateResponse(request=request, name="login.html")

@app.get("/signup", include_in_schema=False)
async def signup_page(request: Request):
    return templates.TemplateResponse(request=request, name="signup.html")

@app.get("/register", include_in_schema=False)
async def register_page(request: Request):
    return templates.TemplateResponse(request=request, name="register.html")

@app.get("/dashboard", include_in_schema=False)
async def dashboard_page(request: Request):
    return templates.TemplateResponse(request=request, name="dashboard.html")

@app.get("/fitness", include_in_schema=False)
async def fitness_page(request: Request):
    return templates.TemplateResponse(request=request, name="fitness.html")

@app.get("/nutrition", include_in_schema=False)
async def nutrition_page(request: Request):
    return templates.TemplateResponse(request=request, name="nutrition.html")

@app.get("/planner", include_in_schema=False)
async def planner_page(request: Request):
    return templates.TemplateResponse(request=request, name="planner.html")

@app.get("/journal", include_in_schema=False)
async def journal_page(request: Request):
    return templates.TemplateResponse(request=request, name="journal.html")

@app.get("/ai-coach", include_in_schema=False)
async def ai_coach_page(request: Request):
    return templates.TemplateResponse(request=request, name="ai-coach.html")

@app.get("/study-hub", include_in_schema=False)
async def study_hub_page(request: Request):
    return templates.TemplateResponse(request=request, name="study-hub.html")

# ----------------------------------------------------
# Run locally
# ----------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
