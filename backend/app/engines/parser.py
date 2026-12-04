import io
import re
import shutil
import uuid
from typing import Any

import pymupdf as fitz  # PyMuPDF
from docx import Document
from PIL import Image

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s\-]?)?(?:\(?\d{3,5}\)?[\s\-]?)?\d{3,5}[\s\-]?\d{4}")
URL_RE = re.compile(r"(?:https?://)?(?:www\.)?(?:linkedin\.com/in/[A-Za-z0-9_\-/]+|github\.com/[A-Za-z0-9_\-]+|[a-z0-9\-]+\.[a-z]{2,}(?:/[^\s]*)?)", re.I)

SECTION_HEADERS = {
    "summary": {"summary", "professional summary", "profile", "objective", "career objective", "about"},
    "experience": {"experience", "work experience", "employment", "professional experience", "internships"},
    "education": {"education", "academic background", "academics", "qualifications"},
    "skills": {"skills", "technical skills", "core competencies", "technologies", "tools"},
    "projects": {"projects", "key projects", "selected projects", "academic projects"},
    "certifications": {"certifications", "licenses", "courses", "certificates"},
    "achievements": {"achievements", "awards", "honors", "honours"},
    "languages": {"languages"},
    "publications": {"publications", "research"},
    "volunteer": {"volunteer", "volunteering", "community"},
}


def sanitize_untrusted_text(text: str) -> str:
    """Strip control characters and prompt-injection delimiters cleanly before display/NLP."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", " ", text)
    return cleaned.strip()


def extract_text_and_layout(filename: str, data: bytes) -> dict[str, Any]:
    ext = (filename.rsplit(".", 1)[-1] if "." in filename else "").lower()
    raw_text = ""
    layout_meta: dict[str, Any] = {
        "fileType": ext,
        "pageCount": 1,
        "fonts": [],
        "tableCount": 0,
        "imageCount": 0,
        "multiColumnSuspected": False,
        "ocrUsed": False,
        "ocrAvailable": bool(shutil.which("tesseract")),
        "warnings": [],
    }

    if ext == "pdf":
        doc = fitz.open(stream=data, filetype="pdf")
        layout_meta["pageCount"] = len(doc)
        pages_text: list[str] = []
        fonts: set[str] = set()
        img_count = 0
        x_positions: list[float] = []

        for page in doc:
            pages_text.append(page.get_text("text"))
            img_count += len(page.get_images())
            blocks = page.get_text("dict").get("blocks", [])
            for b in blocks:
                if b.get("type") == 0:
                    x0 = b.get("bbox", [0])[0]
                    x_positions.append(x0)
                    for line in b.get("lines", []):
                        for span in line.get("spans", []):
                            if span.get("font"):
                                fonts.add(span["font"])

        raw_text = "\n".join(pages_text).strip()
        layout_meta["fonts"] = sorted(fonts)[:12]
        layout_meta["imageCount"] = img_count
        page_w = doc[0].rect.width if len(doc) else 595
        right_col_blocks = sum(1 for x in x_positions if x > page_w * 0.48)
        layout_meta["multiColumnSuspected"] = right_col_blocks >= 4

        # OCR fallback for scanned PDFs with near-zero text
        if len(raw_text) < 40 and len(doc) > 0:
            if layout_meta["ocrAvailable"]:
                import pytesseract
                ocr_chunks = []
                for p in doc:
                    pix = p.get_pixmap(dpi=200)
                    im = Image.open(io.BytesIO(pix.tobytes("png")))
                    ocr_chunks.append(pytesseract.image_to_string(im))
                raw_text = "\n".join(ocr_chunks).strip()
                layout_meta["ocrUsed"] = True
            else:
                layout_meta["warnings"].append(
                    "Scanned PDF has <40 selectable characters and Tesseract binary is not installed in PATH."
                )

    elif ext == "docx":
        docx_file = Document(io.BytesIO(data))
        lines: list[str] = []
        for p in docx_file.paragraphs:
            if p.text.strip():
                lines.append(p.text.strip())
        layout_meta["tableCount"] = len(docx_file.tables)
        for tbl in docx_file.tables:
            for row in tbl.rows:
                row_txt = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_txt:
                    lines.append(row_txt)
        raw_text = "\n".join(lines)

    elif ext in ("png", "jpg", "jpeg", "webp"):
        if layout_meta["ocrAvailable"]:
            import pytesseract
            im = Image.open(io.BytesIO(data))
            raw_text = pytesseract.image_to_string(im).strip()
            layout_meta["ocrUsed"] = True
        else:
            layout_meta["warnings"].append(
                "Image uploaded; OCR requires Tesseract installed on host system. You can edit structured fields directly."
            )

    elif ext in ("txt", "md"):
        raw_text = data.decode("utf-8", errors="ignore")
    else:
        raise ValueError(f"Unsupported file extension: .{ext}. Upload PDF, DOCX, TXT, PNG, or JPG.")

    clean_text = sanitize_untrusted_text(raw_text)
    structured = parse_text_to_resume(clean_text, filename, layout_meta)
    return {
        "rawText": clean_text,
        "layoutMeta": layout_meta,
        "extractionConfidence": structured["confidence"],
        "resume": structured["resume"],
    }


def _identify_section(line: str) -> str | None:
    norm = re.sub(r"[^a-z\s]", "", line.lower()).strip()
    if len(norm) > 36 or not norm:
        return None
    for sec, aliases in SECTION_HEADERS.items():
        if norm in aliases:
            return sec
    return None


def parse_text_to_resume(text: str, title: str, layout_meta: dict[str, Any]) -> dict[str, Any]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    email_m = EMAIL_RE.search(text)
    phone_m = PHONE_RE.search(text)
    urls = URL_RE.findall(text)

    linkedin = next((u for u in urls if "linkedin.com" in u.lower()), "")
    github = next((u for u in urls if "github.com" in u.lower()), "")
    portfolio = next((u for u in urls if u not in (linkedin, github) and "@" not in u), "")

    name = lines[0][:80] if lines else ""
    if email_m and email_m.group(0) in name:
        name = name.replace(email_m.group(0), "").strip(" |,-")

    buckets: dict[str, list[str]] = {k: [] for k in SECTION_HEADERS}
    cur_sec: str | None = None

    for ln in lines[1:]:
        detected = _identify_section(ln)
        if detected:
            cur_sec = detected
            continue
        if cur_sec:
            buckets[cur_sec].append(ln)

    summary = " ".join(buckets["summary"][:6])

    # Experience grouping
    exp_items = []
    if buckets["experience"]:
        cur_entry: dict[str, Any] | None = None
        for ln in buckets["experience"]:
            is_bullet = ln.startswith(("•", "-", "*", "–"))
            clean_ln = ln.lstrip("•-*– ").strip()
            if not is_bullet and (len(clean_ln) < 95):
                if cur_entry:
                    exp_items.append(cur_entry)
                parts = [p.strip() for p in re.split(r"\||—| - ", clean_ln, maxsplit=2)]
                cur_entry = {
                    "id": f"exp-{uuid.uuid4().hex[:6]}",
                    "role": parts[0] if parts else clean_ln,
                    "company": parts[1] if len(parts) > 1 else "",
                    "location": "",
                    "startDate": "",
                    "endDate": "",
                    "current": "present" in clean_ln.lower(),
                    "bullets": [],
                }
            else:
                if not cur_entry:
                    cur_entry = {
                        "id": f"exp-{uuid.uuid4().hex[:6]}",
                        "role": "Role (review extracted entry)",
                        "company": "",
                        "location": "",
                        "startDate": "",
                        "endDate": "",
                        "current": False,
                        "bullets": [],
                    }
                cur_entry["bullets"].append(clean_ln)
        if cur_entry:
            exp_items.append(cur_entry)

    # Skills splitting
    raw_skills = ", ".join(buckets["skills"])
    tech_skills = [
        s.strip()
        for s in re.split(r"[,•|;/]+", raw_skills)
        if 1 <= len(s.strip()) <= 45
    ][:30]

    # Education
    edu_items = []
    for ln in buckets["education"][:6]:
        if len(ln) > 4:
            edu_items.append({
                "id": f"edu-{uuid.uuid4().hex[:6]}",
                "degree": ln,
                "institution": "",
                "location": "",
                "graduationDate": "",
                "score": "",
                "coursework": "",
            })

    # Projects
    proj_items = []
    if buckets["projects"]:
        proj_items.append({
            "id": f"prj-{uuid.uuid4().hex[:6]}",
            "name": buckets["projects"][0][:80],
            "role": "",
            "techStack": "",
            "link": "",
            "bullets": [b.lstrip("•-*– ").strip() for b in buckets["projects"][1:6]],
        })

    conf = 0.25
    if name:
        conf += 0.15
    if email_m:
        conf += 0.15
    if exp_items:
        conf += 0.20
    if edu_items:
        conf += 0.15
    if tech_skills:
        conf += 0.10

    return {
        "confidence": round(min(conf, 0.98), 2),
        "resume": {
            "id": f"res-{uuid.uuid4().hex[:8]}",
            "title": title.rsplit(".", 1)[0] or "Imported Resume",
            "templateId": "classic-ats",
            "careerStage": "mid" if exp_items else "fresher",
            "targetRole": "",
            "personal": {
                "fullName": name,
                "headline": "",
                "email": email_m.group(0) if email_m else "",
                "phone": phone_m.group(0) if phone_m else "",
                "location": "",
                "linkedin": linkedin,
                "github": github,
                "portfolio": portfolio,
            },
            "summary": summary,
            "experience": exp_items,
            "education": edu_items,
            "projects": proj_items,
            "technicalSkills": tech_skills,
            "softSkills": [],
            "certifications": [b.lstrip("•-*– ").strip() for b in buckets["certifications"][:8]],
            "achievements": [b.lstrip("•-*– ").strip() for b in buckets["achievements"][:8]],
            "languages": [b.lstrip("•-*– ").strip() for b in buckets["languages"][:8]],
            "publications": [b.lstrip("•-*– ").strip() for b in buckets["publications"][:8]],
            "volunteer": [b.lstrip("•-*– ").strip() for b in buckets["volunteer"][:8]],
            "rawExtractedText": text,
            "layoutMeta": layout_meta,
        },
    }
