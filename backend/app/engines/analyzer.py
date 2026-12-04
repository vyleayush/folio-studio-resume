import re
from typing import Any

from app.models.resume import StructuredResume

STRONG_ACTION_VERBS = {
    "architected", "built", "created", "reduced", "increased", "improved", "launched",
    "led", "designed", "implemented", "automated", "optimized", "scaled", "shipped",
    "delivered", "engineered", "migrated", "streamlined", "analyzed", "orchestrated",
    "refactored", "mentored", "edited", "produced", "directed", "audited", "resolved",
}

WEAK_OPENERS = (
    "responsible for", "worked on", "helped with", "assisted in", "duties included",
    "handled", "was tasked with", "participated in",
)

AI_BUZZWORDS = {
    "synergy", "leverage", "utilized", "cutting-edge", "revolutionized",
    "game-changer", "thought leader", "dynamic self-starter", "results-driven",
    "detail-oriented", "hardworking team player", "passionate guru", "ninja",
}

METRIC_RE = re.compile(r"(?:\d+%|\$\d+|\₹\d+|\d+x|\d+\s?(?:ms|s|hrs|hours|users|clients|repos|pages|videos|leads))", re.I)


def analyze_resume(resume: StructuredResume, weights: dict[str, float] | None = None) -> dict[str, Any]:
    """
    Transparent, deterministic resume scoring & issue detector.
    Weights default to: Content 25%, Experience 25%, ATS 20%, Structure 15%, Language 10%, Completeness 5%.
    Fairness: never penalizes students/freshers for absent prior full-time experience when projects/education are strong.
    """
    w = weights or {
        "content": 25.0,
        "experience": 25.0,
        "ats": 20.0,
        "structure": 15.0,
        "language": 10.0,
        "completeness": 5.0,
    }

    findings: list[dict[str, Any]] = []
    strengths: list[str] = []

    is_early_career = resume.careerStage in ("student", "fresher")

    # Gather all bullets across experience & projects
    exp_bullets: list[tuple[str, str]] = []
    for item in resume.experience:
        for b in item.bullets:
            exp_bullets.append((f"experience:{item.id}", b))
    proj_bullets: list[tuple[str, str]] = []
    for prj in resume.projects:
        for b in prj.bullets:
            proj_bullets.append((f"projects:{prj.id}", b))

    all_bullets = exp_bullets + proj_bullets

    # 1. Content quality (action verbs, quantified impact, non-empty summary)
    content_pts = 100.0
    if len(resume.summary.strip()) < 40:
        content_pts -= 22.0
        findings.append({
            "id": "sum-short",
            "section": "summary",
            "severity": "important",
            "kind": "objective",
            "title": "Professional summary is missing or too brief",
            "why": "Recruiters scan the top 5 lines in under 8 seconds to verify role fit.",
            "fix": "Write 2-3 specific sentences citing your domain, core tools, and verifiable focus.",
        })
    else:
        strengths.append("Concise professional summary present at top of resume.")

    bullets_with_metrics = sum(1 for _, b in all_bullets if METRIC_RE.search(b))
    strong_verb_count = sum(
        1 for _, b in all_bullets if b.strip().split(" ", 1)[0].lower().strip(",.") in STRONG_ACTION_VERBS
    )

    if all_bullets:
        metric_ratio = bullets_with_metrics / len(all_bullets)
        verb_ratio = strong_verb_count / len(all_bullets)
        if metric_ratio < 0.25:
            content_pts -= 25.0
            findings.append({
                "id": "few-metrics",
                "section": "experience" if exp_bullets else "projects",
                "severity": "important",
                "kind": "recommendation",
                "title": f"Only {bullets_with_metrics} of {len(all_bullets)} bullets include measurable outcomes",
                "why": "Concrete metrics (latency, turnaround time, views, revenue, test coverage) prove impact faster than adjectives.",
                "fix": "Add real numbers you personally observed where applicable — never guess metrics.",
            })
        else:
            strengths.append(f"{bullets_with_metrics}/{len(all_bullets)} bullets cite concrete metrics.")

        if verb_ratio < 0.45:
            content_pts -= 18.0
            findings.append({
                "id": "weak-verbs",
                "section": "experience" if exp_bullets else "projects",
                "severity": "recommended",
                "kind": "recommendation",
                "title": "Low action-verb density at start of bullet points",
                "why": "Starting bullets with specific engineering/craft verbs shows direct ownership.",
                "fix": "Replace 'Responsible for / Worked on' with verbs like Built, Reduced, Edited, Audited, Designed.",
            })
    else:
        content_pts -= 35.0
        findings.append({
            "id": "no-bullets",
            "section": "experience",
            "severity": "critical",
            "kind": "objective",
            "title": "No accomplishment bullets in experience or projects",
            "why": "Without descriptive bullets, readers cannot assess technical depth or execution.",
            "fix": "Add 2-4 concise bullets per role or project explaining problem, action, tools, and outcome.",
        })

    # 2. Experience & Achievement Quality (fair to freshers/students!)
    exp_pts = 100.0
    if is_early_career:
        if len(resume.projects) == 0 and len(resume.experience) == 0:
            exp_pts -= 40.0
            findings.append({
                "id": "fresher-evidence",
                "section": "projects",
                "severity": "critical",
                "kind": "objective",
                "title": "Add academic/personal projects or internships",
                "why": "For students and freshers, projects serve as primary proof of applied skill.",
                "fix": "Document 2-3 projects with tech stack, links, and your specific contributions.",
            })
        elif len(resume.projects) >= 2:
            strengths.append("Strong project evidence tailored cleanly for early-career review.")
    else:
        if len(resume.experience) == 0:
            exp_pts -= 45.0
            findings.append({
                "id": "missing-exp",
                "section": "experience",
                "severity": "critical",
                "kind": "objective",
                "title": "No work experience entries recorded",
                "why": "Mid/senior career stage expects chronological employment history.",
                "fix": "Add experience entries or switch Career Stage to Student/Fresher.",
            })
        for item in resume.experience:
            if not item.startDate:
                exp_pts -= 8.0
                findings.append({
                    "id": f"date-{item.id}",
                    "section": "experience",
                    "severity": "recommended",
                    "kind": "objective",
                    "title": f"Missing dates on '{item.role or 'Experience entry'}'",
                    "why": "Missing dates make career timeline unclear to human reviewers and ATS parsers.",
                    "fix": "Include Month YYYY – Month YYYY (or Present).",
                })

    # 3. ATS Compatibility & Parsing Readability
    ats_pts = 100.0
    ats_issues: list[str] = []
    meta = resume.layoutMeta or {}
    if meta.get("multiColumnSuspected"):
        ats_pts -= 18.0
        ats_issues.append("Multi-column PDF text coordinates detected — legacy ATS parsers may interleave columns.")
        findings.append({
            "id": "ats-multicolumn",
            "section": "structure",
            "severity": "important",
            "kind": "objective",
            "title": "Multi-column layout detected in uploaded document",
            "why": "Older ATS text extractors read left-to-right across columns, scrambling sentences.",
            "fix": "Try the Classic ATS or Modern Minimal single-column template for online portal submissions.",
        })
    if meta.get("tableCount", 0) > 0:
        ats_pts -= 12.0
        ats_issues.append(f"{meta['tableCount']} Word table(s) detected — nested tables risk skipped cells in ATS.")
    if meta.get("imageCount", 0) > 2:
        ats_pts -= 10.0
        ats_issues.append("Multiple embedded images detected — text inside graphics is invisible without OCR.")
    if not resume.personal.email or not resume.personal.fullName:
        ats_pts -= 22.0
        ats_issues.append("Missing full name or email address in structured contact header.")
        findings.append({
            "id": "ats-contact",
            "section": "personal",
            "severity": "critical",
            "kind": "objective",
            "title": "Incomplete contact metadata",
            "why": "Recruiters and ATS systems index candidates primarily by name and email.",
            "fix": "Fill Full Name and Email in Personal Information.",
        })
    if meta.get("warnings"):
        ats_pts -= 15.0
        ats_issues.extend(meta["warnings"])

    # 4. Structure & Formatting
    struct_pts = 100.0
    if len(resume.technicalSkills) < 4:
        struct_pts -= 18.0
        findings.append({
            "id": "few-skills",
            "section": "skills",
            "severity": "important",
            "kind": "objective",
            "title": "Skills section lists fewer than 4 verifiable skills",
            "why": "Grouped technical skills aid both 6-second skimming and keyword search.",
            "fix": "List core languages, frameworks, tools, and domain competencies cleanly.",
        })
    if len(resume.education) == 0:
        struct_pts -= 15.0
        findings.append({
            "id": "no-edu",
            "section": "education",
            "severity": "recommended",
            "kind": "objective",
            "title": "Education section is empty",
            "why": "Degrees or certifications complete standard recruiter screening.",
            "fix": "Add institution, degree/course, and completion year.",
        })

    # 5. Language Quality (Weak openers, AI buzzwords, bullet length bloat)
    lang_pts = 100.0
    weak_hits = []
    buzz_hits = []
    for sec, b in all_bullets:
        low = b.lower()
        if any(low.startswith(op) for op in WEAK_OPENERS):
            weak_hits.append(b[:50])
        for bw in AI_BUZZWORDS:
            if bw in low:
                buzz_hits.append(bw)
    for bw in AI_BUZZWORDS:
        if bw in resume.summary.lower():
            buzz_hits.append(bw)

    if weak_hits:
        lang_pts -= min(25.0, len(weak_hits) * 8.0)
        findings.append({
            "id": "weak-phrases",
            "section": "experience" if exp_bullets else "projects",
            "severity": "recommended",
            "kind": "recommendation",
            "title": f"{len(weak_hits)} bullet(s) begin with passive phrases ('Responsible for', 'Worked on')",
            "why": "Passive openers dilute individual contribution.",
            "fix": "Use direct active verbs describing what you built, changed, or resolved.",
        })
    if buzz_hits:
        unique_bw = sorted(set(buzz_hits))
        lang_pts -= min(25.0, len(unique_bw) * 8.0)
        findings.append({
            "id": "buzzwords",
            "section": "summary",
            "severity": "important",
            "kind": "recommendation",
            "title": f"Generic clichés detected: {', '.join(unique_bw[:5])}",
            "why": "Hollow buzzwords trigger skepticism from hiring managers and read like generic AI copy.",
            "fix": "Replace buzzwords with concrete tools, domain nouns, and actual outcomes.",
        })

    # 6. Completeness (Links, Portfolio/GitHub/LinkedIn)
    comp_pts = 60.0
    if resume.personal.linkedin or resume.personal.github or resume.personal.portfolio:
        comp_pts += 25.0
        strengths.append("Verifiable profile/portfolio links included.")
    else:
        findings.append({
            "id": "no-links",
            "section": "personal",
            "severity": "optional",
            "kind": "recommendation",
            "title": "No LinkedIn, GitHub, or Portfolio link provided",
            "why": "Direct links let reviewers inspect live work samples or repositories.",
            "fix": "Add at least one relevant link if applicable to your target role.",
        })
    if resume.personal.phone or resume.personal.location:
        comp_pts += 15.0

    # Clamp & Weighted Overall
    cat_scores = {
        "content": round(max(0.0, min(100.0, content_pts)), 1),
        "experience": round(max(0.0, min(100.0, exp_pts)), 1),
        "ats": round(max(0.0, min(100.0, ats_pts)), 1),
        "structure": round(max(0.0, min(100.0, struct_pts)), 1),
        "language": round(max(0.0, min(100.0, lang_pts)), 1),
        "completeness": round(max(0.0, min(100.0, comp_pts)), 1),
    }

    total_w = sum(w.values()) or 100.0
    overall = sum(cat_scores[k] * (w.get(k, 0.0) / total_w) for k in cat_scores)

    plain_preview = build_plain_text_preview(resume)

    return {
        "overallScore": round(overall, 1),
        "categoryScores": cat_scores,
        "weights": w,
        "careerStage": resume.careerStage,
        "strengths": strengths,
        "findings": findings,
        "atsReport": {
            "readabilityScore": cat_scores["ats"],
            "issues": ats_issues,
            "plainTextPreview": plain_preview,
            "disclaimer": "Deterministic structural & extraction audit. Individual employer ATS products use distinct proprietary parsers and ranking criteria; no score guarantees shortlisting.",
        },
        "disclaimer": "Score reflects documented rubric criteria adjusted for career stage — not a guarantee of hiring outcome.",
    }


def build_plain_text_preview(resume: StructuredResume) -> str:
    parts = [
        f"{resume.personal.fullName}",
        " | ".join(x for x in [resume.personal.email, resume.personal.phone, resume.personal.location, resume.personal.linkedin, resume.personal.github] if x),
    ]
    if resume.summary:
        parts.append(f"\nSUMMARY\n{resume.summary}")
    if resume.experience:
        parts.append("\nEXPERIENCE")
        for e in resume.experience:
            parts.append(f"{e.role} - {e.company} ({e.startDate} - {'Present' if e.current else e.endDate})")
            parts.extend(f"  * {b}" for b in e.bullets)
    if resume.projects:
        parts.append("\nPROJECTS")
        for p in resume.projects:
            parts.append(f"{p.name} ({p.techStack})")
            parts.extend(f"  * {b}" for b in p.bullets)
    if resume.education:
        parts.append("\nEDUCATION")
        for ed in resume.education:
            parts.append(f"{ed.degree} | {ed.institution} ({ed.graduationDate})")
    if resume.technicalSkills:
        parts.append(f"\nSKILLS\n{', '.join(resume.technicalSkills)}")
    return "\n".join(parts).strip()
