from typing import Any
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.core.config import settings
from app.engines.analyzer import analyze_resume
from app.engines.enhancer import (
    active_ai_provider,
    enhance_text_block,
    generate_career_tools,
    generate_cover_letter,
)
from app.engines.exporter import export_docx_bytes, export_pdf_bytes
from app.engines.matcher import match_resume_to_jd
from app.engines.parser import extract_text_and_layout
from app.models.resume import StructuredResume

app = FastAPI(title=settings.app_name, version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    resume: StructuredResume
    weights: dict[str, float] | None = None


class MatchRequest(BaseModel):
    resume: StructuredResume
    jobDescription: str = Field(..., min_length=15)


class EnhanceRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=3000)
    mode: str = "professional"
    targetRole: str = ""


class CoverLetterRequest(BaseModel):
    resume: StructuredResume
    company: str = Field(..., min_length=1)
    roleTitle: str = Field(..., min_length=1)
    tone: str = "professional"
    jobDescription: str = ""


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {"status": "ok", "service": settings.app_name, "ai": active_ai_provider()}


@app.post("/api/parse")
async def parse_uploaded_resume(file: UploadFile = File(...)) -> dict[str, Any]:
    data = await file.read()
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Uploaded file exceeds 8 MB safety limit.")
    try:
        return extract_text_and_layout(file.filename or "resume.txt", data)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


@app.post("/api/analyze")
async def run_analysis(req: AnalyzeRequest) -> dict[str, Any]:
    return analyze_resume(req.resume, req.weights)


@app.post("/api/match")
async def run_job_match(req: MatchRequest) -> dict[str, Any]:
    return match_resume_to_jd(req.resume, req.jobDescription)


@app.post("/api/enhance")
async def run_enhancement(req: EnhanceRequest) -> dict[str, Any]:
    return await enhance_text_block(req.text, req.mode, req.targetRole)


@app.post("/api/cover-letter")
async def build_cover_letter(req: CoverLetterRequest) -> dict[str, Any]:
    return await generate_cover_letter(req.resume, req.company, req.roleTitle, req.tone, req.jobDescription)


@app.post("/api/tools")
async def build_career_tools(req: AnalyzeRequest, jobDescription: str = "") -> dict[str, Any]:
    return generate_career_tools(req.resume, jobDescription)


@app.post("/api/export/pdf")
async def export_pdf(resume: StructuredResume) -> Response:
    pdf_bytes = export_pdf_bytes(resume)
    safe_name = (
        (resume.title or "resume")
        .replace('"', "")
        .replace("/", "_")
        .encode("ascii", "ignore")
        .decode("ascii")
        .strip()
        or "resume"
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.pdf"'},
    )


@app.post("/api/export/docx")
async def export_docx(resume: StructuredResume) -> Response:
    docx_bytes = export_docx_bytes(resume)
    safe_name = (
        (resume.title or "resume")
        .replace('"', "")
        .replace("/", "_")
        .encode("ascii", "ignore")
        .decode("ascii")
        .strip()
        or "resume"
    )
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.docx"'},
    )
