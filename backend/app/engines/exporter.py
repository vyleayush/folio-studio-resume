import io
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, HRFlowable
from docx import Document
from docx.shared import Pt, Inches

from app.models.resume import StructuredResume


def _esc(s: str) -> str:
    return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def export_pdf_bytes(resume: StructuredResume) -> bytes:
    """
    Generate genuine selectable-text, clickable-link ReportLab vector PDF
    matching configured margins, accent color, font sizing, and A4/Letter page dimensions.
    """
    buf = io.BytesIO()
    pagesize = LETTER if resume.style.pageSize.upper() == "LETTER" else A4
    margin = max(10.0, min(28.0, resume.style.marginMm)) * mm

    doc = SimpleDocTemplate(
        buf,
        pagesize=pagesize,
        leftMargin=margin,
        rightMargin=margin,
        topMargin=margin,
        bottomMargin=margin,
        title=resume.title or resume.personal.fullName or "Resume",
        author=resume.personal.fullName or "Candidate",
    )

    accent = HexColor(resume.style.accentColor if resume.style.accentColor.startswith("#") else "#007AFF")
    text_col = HexColor(resume.style.textColor if resume.style.textColor.startswith("#") else "#171717")
    muted_col = HexColor("#52525B")
    base_pt = max(8.5, min(12.0, resume.style.fontSizePt))

    font_family = "Times-Roman" if resume.style.fontFamily == "serif" else "Helvetica"
    font_bold = "Times-Bold" if resume.style.fontFamily == "serif" else "Helvetica-Bold"

    styles = getSampleStyleSheet()
    name_style = ParagraphStyle("Name", parent=styles["Normal"], fontName=font_bold, fontSize=base_pt * 1.9, leading=base_pt * 2.2, textColor=text_col)
    sub_style = ParagraphStyle("Sub", parent=styles["Normal"], fontName=font_family, fontSize=base_pt * 0.92, leading=base_pt * 1.3, textColor=muted_col)
    sec_style = ParagraphStyle("Sec", parent=styles["Normal"], fontName=font_bold, fontSize=base_pt * 1.08, leading=base_pt * 1.4, textColor=accent, spaceBefore=6, spaceAfter=2)
    item_head = ParagraphStyle("ItemHead", parent=styles["Normal"], fontName=font_bold, fontSize=base_pt, leading=base_pt * 1.35, textColor=text_col, spaceBefore=3)
    body_style = ParagraphStyle("Body", parent=styles["Normal"], fontName=font_family, fontSize=base_pt, leading=base_pt * 1.38, textColor=text_col)

    story = []
    p = resume.personal
    story.append(Paragraph(_esc(p.fullName or "Untitled Candidate"), name_style))
    if p.headline:
        story.append(Paragraph(_esc(p.headline), sub_style))

    contact_parts = []
    if p.email:
        contact_parts.append(f'<link href="mailto:{_esc(p.email)}">{_esc(p.email)}</link>')
    if p.phone:
        contact_parts.append(_esc(p.phone))
    if p.location:
        contact_parts.append(_esc(p.location))
    for url in (p.linkedin, p.github, p.portfolio):
        if url:
            href = url if url.startswith("http") else f"https://{url}"
            contact_parts.append(f'<link href="{_esc(href)}">{_esc(url)}</link>')
    if contact_parts:
        story.append(Paragraph("  |  ".join(contact_parts), sub_style))

    story.append(Spacer(1, 5))
    story.append(HRFlowable(width="100%", thickness=0.75, color=accent))

    hidden = set(resume.hiddenSections)
    for sec in resume.sectionOrder:
        if sec in hidden:
            continue
        if sec == "summary" and resume.summary.strip():
            story.append(Paragraph("PROFESSIONAL SUMMARY", sec_style))
            story.append(Paragraph(_esc(resume.summary), body_style))
        elif sec == "experience" and resume.experience:
            story.append(Paragraph("EXPERIENCE", sec_style))
            for exp in resume.experience:
                dates = f"{exp.startDate} – {'Present' if exp.current else exp.endDate}".strip(" –")
                head = f"{_esc(exp.role)} — {_esc(exp.company)}" + (f" ({_esc(dates)})" if dates else "")
                story.append(Paragraph(head, item_head))
                for b in exp.bullets:
                    story.append(Paragraph(f"•  {_esc(b)}", body_style))
        elif sec == "projects" and resume.projects:
            story.append(Paragraph("PROJECTS", sec_style))
            for prj in resume.projects:
                head = f"{_esc(prj.name)}" + (f" | {_esc(prj.techStack)}" if prj.techStack else "")
                story.append(Paragraph(head, item_head))
                for b in prj.bullets:
                    story.append(Paragraph(f"•  {_esc(b)}", body_style))
        elif sec == "education" and resume.education:
            story.append(Paragraph("EDUCATION", sec_style))
            for ed in resume.education:
                line = f"{_esc(ed.degree)} — {_esc(ed.institution)}"
                if ed.graduationDate:
                    line += f" ({_esc(ed.graduationDate)})"
                if ed.score:
                    line += f" | {_esc(ed.score)}"
                story.append(Paragraph(line, body_style))
        elif sec == "skills" and (resume.technicalSkills or resume.softSkills):
            story.append(Paragraph("SKILLS", sec_style))
            if resume.technicalSkills:
                story.append(Paragraph(f"<b>Technical:</b> {_esc(', '.join(resume.technicalSkills))}", body_style))
            if resume.softSkills:
                story.append(Paragraph(f"<b>Interpersonal:</b> {_esc(', '.join(resume.softSkills))}", body_style))
        elif sec == "certifications" and resume.certifications:
            story.append(Paragraph("CERTIFICATIONS", sec_style))
            for c in resume.certifications:
                story.append(Paragraph(f"•  {_esc(c)}", body_style))
        elif sec == "achievements" and resume.achievements:
            story.append(Paragraph("ACHIEVEMENTS", sec_style))
            for a in resume.achievements:
                story.append(Paragraph(f"•  {_esc(a)}", body_style))

    doc.build(story)
    return buf.getvalue()


def export_docx_bytes(resume: StructuredResume) -> bytes:
    """Generate clean editable DOCX file using python-docx heading and bullet styles."""
    d = Document()
    for section in d.sections:
        m_in = max(0.4, min(1.1, resume.style.marginMm / 25.4))
        section.left_margin = Inches(m_in)
        section.right_margin = Inches(m_in)
        section.top_margin = Inches(m_in)
        section.bottom_margin = Inches(m_in)

    p = resume.personal
    title_p = d.add_paragraph()
    run = title_p.add_run(p.fullName or "Untitled Candidate")
    run.bold = True
    run.font.size = Pt(18)

    if p.headline:
        hp = d.add_paragraph(p.headline)
        hp.runs[0].italic = True

    contact = " | ".join(x for x in [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio] if x)
    if contact:
        d.add_paragraph(contact)

    hidden = set(resume.hiddenSections)
    for sec in resume.sectionOrder:
        if sec in hidden:
            continue
        if sec == "summary" and resume.summary.strip():
            d.add_heading("Professional Summary", level=2)
            d.add_paragraph(resume.summary)
        elif sec == "experience" and resume.experience:
            d.add_heading("Experience", level=2)
            for exp in resume.experience:
                dates = f"{exp.startDate} – {'Present' if exp.current else exp.endDate}".strip(" –")
                ep = d.add_paragraph()
                er = ep.add_run(f"{exp.role} — {exp.company}" + (f" ({dates})" if dates else ""))
                er.bold = True
                for b in exp.bullets:
                    d.add_paragraph(b, style="List Bullet")
        elif sec == "projects" and resume.projects:
            d.add_heading("Projects", level=2)
            for prj in resume.projects:
                pp = d.add_paragraph()
                pr = pp.add_run(f"{prj.name}" + (f" ({prj.techStack})" if prj.techStack else ""))
                pr.bold = True
                for b in prj.bullets:
                    d.add_paragraph(b, style="List Bullet")
        elif sec == "education" and resume.education:
            d.add_heading("Education", level=2)
            for ed in resume.education:
                line = f"{ed.degree} — {ed.institution}"
                if ed.graduationDate:
                    line += f" ({ed.graduationDate})"
                d.add_paragraph(line)
        elif sec == "skills" and (resume.technicalSkills or resume.softSkills):
            d.add_heading("Skills", level=2)
            if resume.technicalSkills:
                d.add_paragraph(f"Technical: {', '.join(resume.technicalSkills)}")
            if resume.softSkills:
                d.add_paragraph(f"Soft Skills: {', '.join(resume.softSkills)}")
        elif sec == "certifications" and resume.certifications:
            d.add_heading("Certifications", level=2)
            for c in resume.certifications:
                d.add_paragraph(c, style="List Bullet")
        elif sec == "achievements" and resume.achievements:
            d.add_heading("Achievements", level=2)
            for a in resume.achievements:
                d.add_paragraph(a, style="List Bullet")

    out = io.BytesIO()
    d.save(out)
    return out.getvalue()
