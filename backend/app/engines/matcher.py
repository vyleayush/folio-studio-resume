import re
from typing import Any
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.engines.analyzer import build_plain_text_preview
from app.models.resume import StructuredResume

CANONICAL_SKILLS = [
    "python", "typescript", "javascript", "react", "next.js", "nextjs", "node.js", "fastapi",
    "django", "flask", "sql", "postgresql", "mongodb", "redis", "docker", "kubernetes",
    "aws", "gcp", "azure", "git", "ci/cd", "graphql", "rest api", "tailwind css",
    "machine learning", "nlp", "pytorch", "tensorflow", "scikit-learn", "pandas", "numpy",
    "java", "c++", "go", "rust", "figma", "premiere pro", "after effects", "davinci resolve",
    "seo", "technical seo", "google analytics", "project management", "agile", "scrum",
    "excel", "financial modeling", "linux", "microservices", "playwright", "pytest",
]


def extract_jd_keywords(jd_text: str) -> dict[str, Any]:
    low = jd_text.lower()
    found_skills = [sk for sk in CANONICAL_SKILLS if re.search(rf"\b{re.escape(sk)}\b", low)]

    # Extract additional multi-cap technical terms (e.g., Kubernetes, Supabase, WebRTC)
    cap_tokens = set(re.findall(r"\b[A-Z][A-Za-z0-9+.#\-]{2,20}\b", jd_text))
    extra = [
        t for t in sorted(cap_tokens)
        if t.lower() not in found_skills
        and t.lower() not in {"the", "and", "with", "for", "you", "will", "work", "team", "experience", "required", "preferred"}
    ][:18]

    years_match = re.findall(r"(\d+\+?\s*(?:to|-)?\s*\d*\s*years?)", jd_text, re.I)
    return {
        "canonicalSkills": sorted(set(found_skills)),
        "domainTerms": extra,
        "experienceMention": years_match[0] if years_match else None,
    }


def match_resume_to_jd(resume: StructuredResume, jd_text: str) -> dict[str, Any]:
    jd_info = extract_jd_keywords(jd_text)
    resume_text = build_plain_text_preview(resume)
    resume_low = resume_text.lower()

    resume_skill_set = {s.lower().strip() for s in (resume.technicalSkills + resume.softSkills)}
    required = jd_info["canonicalSkills"]

    matched_explicit: list[dict[str, str]] = []
    missing: list[str] = []

    for sk in required:
        in_skills = sk in resume_skill_set or any(sk in rs for rs in resume_skill_set)
        in_body = bool(re.search(rf"\b{re.escape(sk)}\b", resume_low))
        if in_skills or in_body:
            matched_explicit.append({
                "keyword": sk,
                "evidence": "Listed in Skills section" if in_skills else "Demonstrated in experience/project text",
            })
        else:
            missing.append(sk)

    # TF-IDF Semantic Similarity
    semantic_pct = 0.0
    if resume_text.strip() and jd_text.strip():
        vec = TfidfVectorizer(stop_words="english")
        mat = vec.fit_transform([resume_text, jd_text])
        semantic_pct = float(cosine_similarity(mat[0:1], mat[1:2])[0][0]) * 100.0

    skill_cov = (len(matched_explicit) / len(required) * 100.0) if required else semantic_pct
    overall = round(min(100.0, 0.65 * skill_cov + 0.35 * semantic_pct), 1)

    return {
        "overallMatchPct": overall,
        "requiredSkillCoveragePct": round(skill_cov, 1),
        "semanticSimilarityPct": round(semantic_pct, 1),
        "matchedKeywords": matched_explicit,
        "missingKeywords": missing,
        "experienceRequirementDetected": jd_info["experienceMention"],
        "domainTermsDetected": jd_info["domainTerms"],
        "guidance": "Only add missing keywords if you genuinely possess hands-on experience with them.",
    }
