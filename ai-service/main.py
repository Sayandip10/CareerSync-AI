
import os
import logging

from dotenv import load_dotenv

# Load environment variables before importing AI modules
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from neural_universal_predict import predict_neural_universal_skills
from combined_predict import predict_combined_skills
from universal_predict import predict_universal_skills
from hybrid_predict import predict_hybrid_skills


# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# FastAPI application
app = FastAPI(
    title="Job Portal AI API",
    description="Custom-trained BiLSTM Resume Skill Analyzer",
    version="1.0.0"
)


# CORS configuration
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "AI_ALLOWED_ORIGINS",
        "http://localhost:5173,"
        "http://localhost:8000,"
        "http://127.0.0.1:5173,"
        "http://127.0.0.1:8000"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"]
)


# Request model
class ResumeRequest(BaseModel):
    text: str = Field(
        min_length=1,
        max_length=100000
    )


# Response model
class ResumeResponse(BaseModel):
    skills: list[str]
    total_skills: int


# Helper function
def analyze_skills(text: str, predictor, error_message: str):
    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="Resume text cannot be empty"
        )

    try:
        skills = predictor(text)

        if not isinstance(skills, (list, tuple, set)):
            raise ValueError("AI predictor returned invalid skills")

        # Normalize and remove duplicate skills
        unique_skills = []
        seen = set()

        for skill in skills:
            if not isinstance(skill, str):
                continue

            cleaned = skill.strip()

            if not cleaned:
                continue

            key = cleaned.lower()

            if key not in seen:
                seen.add(key)
                unique_skills.append(cleaned)

        return ResumeResponse(
            skills=unique_skills,
            total_skills=len(unique_skills)
        )

    except Exception:
        logger.exception("AI resume analysis failed")

        raise HTTPException(
            status_code=500,
            detail=error_message
        )


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Job Portal AI API is running!",
        "model": "Custom BiLSTM + Technical Skills Dictionary",
        "device": "CPU"
    }


# Health endpoint
@app.get("/health")
def health():
    return {
        "status": "ok"
    }


# Hybrid resume analysis
@app.post(
    "/analyze",
    response_model=ResumeResponse
)
def analyze_resume(request: ResumeRequest):
    return analyze_skills(
        request.text,
        predict_hybrid_skills,
        "Resume analysis failed"
    )


# Universal resume analysis
@app.post(
    "/analyze-universal",
    response_model=ResumeResponse
)
def analyze_universal_resume(request: ResumeRequest):
    return analyze_skills(
        request.text,
        predict_universal_skills,
        "Universal resume analysis failed"
    )


# Combined resume analysis
@app.post(
    "/analyze-combined",
    response_model=ResumeResponse
)
def analyze_combined_resume(request: ResumeRequest):
    return analyze_skills(
        request.text,
        predict_combined_skills,
        "Combined resume analysis failed"
    )


# Neural universal BiLSTM analysis
@app.post(
    "/analyze-neural-universal",
    response_model=ResumeResponse
)
def analyze_neural_universal(request: ResumeRequest):
    return analyze_skills(
        request.text,
        predict_neural_universal_skills,
        "Neural universal analysis failed"
    )
