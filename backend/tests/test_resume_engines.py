import io
import pymupdf as fitz
from docx import Document

from app.engines.analyzer import analyze_resume
from app.engines.enhancer import deterministic_rewrite
from app.engines.exporter import export_docx_bytes, export_pdf_bytes
from app.engines.matcher import match_resume_to_jd
from app.engines.parser import extract_text_and_layout
from app.models.resume import EducationItem, ExperienceItem, PersonalInfo, ProjectItem, StructuredResume


def _sample_resume(stage: str = "mid") -> StructuredResume:
    return StructuredResume(
        id="res-test",
        title="Software Engineer Resume",
        careerStage=stage,
        targetRole="Full Stack Developer",
        personal=PersonalInfo(
            fullName="Aarav Sharma",
            headline="Full Stack Software Engineer",
            email="aarav.sharma@example.com",
            phone="+91-9876543210",
            location="Bengaluru, IN",
            github="github.com/aaravsharma",
            linkedin="linkedin.com/in/aaravsharma",
        ),
        summary="Built TypeScript and Python web applications across React, Next.js, FastAPI, and PostgreSQL.",
        experience=[
            ExperienceItem(
                id="e1",
                role="Software Engineer",
                company="NexaCloud Systems",
                startDate="Jan 2024",
                current=True,
                bullets=[
                    "Architected FastAPI microservice reducing p95 latency by 38% across 120k daily API requests.",
                    "Implemented React Table and Zustand virtualized grid improving dashboard responsiveness.",
                ],
            )
        ],
        projects=[
            ProjectItem(
                id="p1",
                name="OpenDoc Parser",
                techStack="Python, PyMuPDF, FastAPI",
                bullets=["Created automated PDF layout analyzer achieving 95% text accuracy on multi-page exports."],
            )
        ],
        education=[
            EducationItem(
                id="ed1",
                degree="B.Tech in Computer Science",
                institution="NIT Surathkal",
                graduationDate="2023",
            )
        ],
        technicalSkills=["Python", "TypeScript", "React", "Next.js", "FastAPI", "PostgreSQL"],
    )


def test_deterministic_scoring_and_fresher_fairness():
    mid_res = _sample_resume("mid")
    report1 = analyze_resume(mid_res)
    report2 = analyze_resume(mid_res)
    assert report1["overallScore"] == report2["overallScore"]
    assert 75 <= report1["overallScore"] <= 100

    # Fresher with strong projects and zero full-time experience is NOT penalized like mid-level
    fresher = _sample_resume("fresher")
    fresher.experience = []
    f_report = analyze_resume(fresher)
    assert f_report["categoryScores"]["experience"] >= 90.0


def test_job_matching_uses_actual_evidence_only():
    res = _sample_resume()
    jd = "Looking for a Full Stack Developer skilled in Python, FastAPI, React, Docker, Kubernetes, and AWS with 2 years experience."
    match = match_resume_to_jd(res, jd)
    matched_kw = {m["keyword"] for m in match["matchedKeywords"]}
    assert "python" in matched_kw and "fastapi" in matched_kw and "react" in matched_kw
    assert "kubernetes" in match["missingKeywords"]


def test_enhancer_preserves_facts_and_never_fabricates_metrics():
    raw = "responsible for utilizing django apis for internal billing tools"
    out = deterministic_rewrite(raw, "professional")
    assert out["suggested"].startswith("Led")
    assert "utiliz" not in out["suggested"].lower()
    assert out["needsMetricConfirmation"] is True  # asks user instead of inventing numbers!


def test_pdf_and_docx_export_selectable_text_and_roundtrip_parse():
    res = _sample_resume()
    pdf_bytes = export_pdf_bytes(res)
    assert len(pdf_bytes) > 1000
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    extracted = "\n".join(page.get_text("text") for page in doc)
    assert "Aarav Sharma" in extracted
    assert "NexaCloud Systems" in extracted

    # Round-trip PDF parser check
    parsed_pdf = extract_text_and_layout("test_resume.pdf", pdf_bytes)
    assert parsed_pdf["resume"]["personal"]["email"] == "aarav.sharma@example.com"

    # Editable DOCX check
    docx_bytes = export_docx_bytes(res)
    dx = Document(io.BytesIO(docx_bytes))
    full_docx_text = "\n".join(p.text for p in dx.paragraphs)
    assert "Aarav Sharma" in full_docx_text
    assert "OpenDoc Parser" in full_docx_text

    parsed_docx = extract_text_and_layout("test_resume.docx", docx_bytes)
    assert parsed_docx["extractionConfidence"] >= 0.65
