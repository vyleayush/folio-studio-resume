from typing import Any
from pydantic import BaseModel, Field


class PersonalInfo(BaseModel):
    fullName: str = ""
    headline: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    linkedin: str = ""
    github: str = ""
    portfolio: str = ""


class ExperienceItem(BaseModel):
    id: str
    role: str = ""
    company: str = ""
    location: str = ""
    startDate: str = ""
    endDate: str = ""
    current: bool = False
    bullets: list[str] = Field(default_factory=list)


class EducationItem(BaseModel):
    id: str
    degree: str = ""
    institution: str = ""
    location: str = ""
    graduationDate: str = ""
    score: str = ""
    coursework: str = ""


class ProjectItem(BaseModel):
    id: str
    name: str = ""
    role: str = ""
    techStack: str = ""
    link: str = ""
    bullets: list[str] = Field(default_factory=list)


class ResumeStyle(BaseModel):
    fontFamily: str = "system-sans"
    fontSizePt: float = 10.0
    headingScale: float = 1.25
    lineHeight: float = 1.38
    marginMm: float = 16.0
    accentColor: str = "#007AFF"
    textColor: str = "#171717"
    pageSize: str = "A4"  # A4 | LETTER


class StructuredResume(BaseModel):
    id: str = "res-1"
    title: str = "Untitled Resume"
    templateId: str = "classic-ats"
    careerStage: str = "mid"  # student | fresher | mid | senior | executive
    targetRole: str = ""
    personal: PersonalInfo = Field(default_factory=PersonalInfo)
    summary: str = ""
    experience: list[ExperienceItem] = Field(default_factory=list)
    education: list[EducationItem] = Field(default_factory=list)
    projects: list[ProjectItem] = Field(default_factory=list)
    technicalSkills: list[str] = Field(default_factory=list)
    softSkills: list[str] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=list)
    publications: list[str] = Field(default_factory=list)
    volunteer: list[str] = Field(default_factory=list)
    sectionOrder: list[str] = Field(
        default_factory=lambda: [
            "summary",
            "experience",
            "projects",
            "education",
            "skills",
            "certifications",
            "achievements",
        ]
    )
    hiddenSections: list[str] = Field(default_factory=list)
    style: ResumeStyle = Field(default_factory=ResumeStyle)
    rawExtractedText: str = ""
    layoutMeta: dict[str, Any] = Field(default_factory=dict)
