import re
from typing import Any
import httpx

from app.core.config import settings
from app.models.resume import StructuredResume

WEAK_REPLACEMENTS: list[tuple[str, str, str]] = [
    (r"^responsible for\s+", "Led ", "Replaced passive 'Responsible for' opener with active verb."),
    (r"^worked on\s+", "Developed ", "Replaced vague 'Worked on' with specific action."),
    (r"^helped with\s+", "Supported ", "Replaced informal 'Helped with'."),
    (r"^assisted in\s+", "Contributed to ", "Strengthened passive opener."),
    (r"^handled\s+", "Managed ", "Clarified ownership verb."),
    (r"\butilizing\b", "using", "Replaced AI buzzword 'utilizing' with plain 'using'."),
    (r"\butilize[ds]?\b", "used", "Removed AI buzzword 'utilize' for clear plain English."),
    (r"\bleverag(?:e|ed|ing)\b", "applied", "Replaced cliché 'leverage'."),
    (r"\bcutting[- ]edge\b", "modern", "Removed inflated adjective."),
    (r"\bsynerg(?:y|ies)\b", "collaboration", "Replaced jargon with plain term."),
]


def active_ai_provider() -> dict[str, Any]:
    pref = settings.ai_provider.lower()
    avail = {
        "openai": bool(settings.openai_api_key),
        "gemini": bool(settings.gemini_api_key),
        "claude": bool(settings.anthropic_api_key),
        "ollama": bool(settings.ollama_base_url),
    }
    selected = "offline_deterministic"
    if pref != "offline":
        if pref in avail and avail[pref]:
            selected = pref
        elif avail["gemini"]:
            selected = "gemini"
        elif avail["openai"]:
            selected = "openai"
        elif avail["claude"]:
            selected = "claude"
    return {"selectedProvider": selected, "configuredProviders": avail}


async def _call_external_llm(system_prompt: str, user_prompt: str) -> str | None:
    provider_info = active_ai_provider()
    sel = provider_info["selectedProvider"]
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if sel == "gemini" and settings.gemini_api_key:
                r = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={settings.gemini_api_key}",
                    json={"contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}]},
                )
                if r.status_code == 200:
                    return r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            elif sel == "openai" and settings.openai_api_key:
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.3,
                    },
                )
                if r.status_code == 200:
                    return r.json()["choices"][0]["message"]["content"].strip()
            elif sel == "claude" and settings.anthropic_api_key:
                r = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": settings.anthropic_api_key,
                        "anthropic-version": "2023-06-01",
                    },
                    json={
                        "model": "claude-3-5-haiku-latest",
                        "max_tokens": 500,
                        "system": system_prompt,
                        "messages": [{"role": "user", "content": user_prompt}],
                    },
                )
                if r.status_code == 200:
                    return r.json()["content"][0]["text"].strip()
    except Exception:
        return None
    return None


def deterministic_rewrite(text: str, mode: str = "professional") -> dict[str, Any]:
    out = text.strip()
    reasons: list[str] = []
    for pat, rep, why in WEAK_REPLACEMENTS:
        nxt = re.sub(pat, rep, out, flags=re.I)
        if nxt != out:
            reasons.append(why)
            out = nxt

    if out and out[0].islower():
        out = out[0].upper() + out[1:]

    if mode == "concise" and len(out.split()) > 24:
        words = out.split()
        out = " ".join(words[:24]).rstrip(",;") + "."
        reasons.append("Trimmed filler words for faster 6-second scanning.")

    if out and not out.endswith((".", "!", "?")):
        out += "."

    has_metric = bool(re.search(r"\d+%|\₹\d+|\$\d+|\d+x|\d+\s?(?:ms|hrs|users|projects)", out, re.I))
    needs_metric_prompt = None
    if not has_metric:
        needs_metric_prompt = "Can you add an actual measured outcome (e.g., build time saved, users served, error reduction) without estimating?"

    return {
        "original": text,
        "suggested": out,
        "explanation": " ".join(reasons) if reasons else "Standardized capitalization, punctuation, and clarity while keeping facts intact.",
        "needsMetricConfirmation": needs_metric_prompt is not None,
        "metricQuestion": needs_metric_prompt,
        "provider": "offline_deterministic",
    }


async def enhance_text_block(
    text: str,
    mode: str = "professional",
    target_role: str = "",
) -> dict[str, Any]:
    det = deterministic_rewrite(text, mode)
    sys_prompt = (
        "You refine existing resume text ONLY. Never invent numbers, metrics, employers, tools, or dates. "
        "Keep every factual detail verbatim. Return only the single rewritten paragraph/bullet without quotes or commentary."
    )
    usr_prompt = f"Mode: {mode}. Target Role: {target_role or 'General'}.\nOriginal text:\n{text}"
    llm_out = await _call_external_llm(sys_prompt, usr_prompt)
    if llm_out:
        prov = active_ai_provider()["selectedProvider"]
        return {
            **det,
            "suggested": llm_out.strip('"` '),
            "explanation": f"Refined via {prov} ({mode} mode) preserving original facts.",
            "provider": prov,
        }
    return det


async def generate_cover_letter(
    resume: StructuredResume,
    company: str,
    role_title: str,
    tone: str = "professional",
    jd_text: str = "",
) -> dict[str, Any]:
    name = resume.personal.fullName or "Candidate"
    skills = ", ".join(resume.technicalSkills[:8]) or "relevant technical skills"
    exp_line = ""
    if resume.experience:
        e = resume.experience[0]
        b = e.bullets[0] if e.bullets else f"served as {e.role} at {e.company}"
        exp_line = f"In my recent role as {e.role} at {e.company}, I {b.rstrip('.').lower()}."
    elif resume.projects:
        p = resume.projects[0]
        exp_line = f"Through building {p.name} ({p.techStack}), I applied practical problem-solving to real deliverables."

    llm_body = await _call_external_llm(
        "Write a concise, grounded 3-paragraph cover letter strictly using the provided candidate resume facts and company/role. Never invent employers, degrees, metrics, or clichés like 'passionate self-starter'.",
        f"Candidate: {name}\nSkills: {skills}\nSummary: {resume.summary}\nExperience evidence: {exp_line}\nTarget Company: {company}\nTarget Role: {role_title}\nTone: {tone}\nJob excerpt: {jd_text[:600]}",
    )

    if llm_body:
        return {"body": llm_body, "provider": active_ai_provider()["selectedProvider"], "tone": tone}

    body = (
        f"Dear Hiring Team at {company},\n\n"
        f"I am applying for the {role_title} position at {company}. With hands-on experience in {skills}, "
        f"I focus on shipping reliable, maintainable work aligned with practical product requirements.\n\n"
        f"{exp_line or 'My background combines structured execution with clear technical documentation.'} "
        f"I would welcome the opportunity to discuss how this experience maps to your current team goals.\n\n"
        f"Sincerely,\n{name}"
    )
    return {"body": body, "provider": "offline_deterministic", "tone": tone}


def generate_career_tools(resume: StructuredResume, jd_text: str = "") -> dict[str, Any]:
    name = resume.personal.fullName or "Candidate"
    skills_top = ", ".join(resume.technicalSkills[:5])
    headline = f"{resume.targetRole or resume.personal.headline or 'Software & Digital Specialist'} | {skills_top}".strip(" |")
    about = resume.summary or f"{name} builds reliable work across {skills_top or 'modern software workflows'}."

    short_bio = f"{name} is a {resume.targetRole or 'specialist'} working with {skills_top or 'digital tools'}."
    questions = [
        f"Walk through a challenge in your work with {resume.technicalSkills[0] if resume.technicalSkills else 'your recent project'} and how you verified the fix.",
        "How do you prioritize tradeoffs between delivery speed and long-term maintainability?",
    ]
    if resume.experience:
        questions.append(f"At {resume.experience[0].company}, what measurable change did your contributions create?")
    if jd_text.strip():
        questions.append("Which requirement from this job description aligns strongest with your past work, and where would you ramp up first?")

    return {
        "linkedin": {"headline": headline, "about": about},
        "bio": {"short": short_bio, "long": f"{short_bio} {about}"},
        "interviewPracticeQuestions": questions,
        "interviewDisclaimer": "Practice prompts derived from your resume & job text — not actual employer interview questions.",
    }
