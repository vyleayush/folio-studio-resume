export type ThemeMode = 'dark' | 'light' | 'system';
export type CareerStage = 'student' | 'fresher' | 'mid' | 'senior' | 'executive';

export interface PersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  graduationDate: string;
  score: string;
  coursework: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  techStack: string;
  link: string;
  bullets: string[];
}

export interface ResumeStyle {
  fontFamily: 'system-sans' | 'serif' | 'mono';
  fontSizePt: number;
  headingScale: number;
  lineHeight: number;
  marginMm: number;
  accentColor: string;
  textColor: string;
  pageSize: 'A4' | 'LETTER';
}

export interface StructuredResume {
  id: string;
  title: string;
  templateId: string;
  careerStage: CareerStage;
  targetRole: string;
  updatedAt: string;
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  technicalSkills: string[];
  softSkills: string[];
  certifications: string[];
  achievements: string[];
  languages: string[];
  publications: string[];
  volunteer: string[];
  sectionOrder: string[];
  hiddenSections: string[];
  style: ResumeStyle;
  rawExtractedText?: string;
  layoutMeta?: Record<string, unknown>;
}

export interface AnalysisFinding {
  id: string;
  section: string;
  severity: 'critical' | 'important' | 'recommended' | 'optional';
  kind: 'objective' | 'recommendation';
  title: string;
  why: string;
  fix: string;
}

export interface AnalysisReport {
  overallScore: number;
  categoryScores: {
    content: number;
    experience: number;
    ats: number;
    structure: number;
    language: number;
    completeness: number;
  };
  weights: Record<string, number>;
  careerStage: string;
  strengths: string[];
  findings: AnalysisFinding[];
  atsReport: {
    readabilityScore: number;
    issues: string[];
    plainTextPreview: string;
    disclaimer: string;
  };
  disclaimer: string;
}

export interface JobMatchReport {
  overallMatchPct: number;
  requiredSkillCoveragePct: number;
  semanticSimilarityPct: number;
  matchedKeywords: { keyword: string; evidence: string }[];
  missingKeywords: string[];
  experienceRequirementDetected: string | null;
  domainTermsDetected: string[];
  guidance: string;
}

export interface EnhanceSuggestion {
  original: string;
  suggested: string;
  explanation: string;
  needsMetricConfirmation: boolean;
  metricQuestion: string | null;
  provider: string;
}

export interface ResumeVersion {
  id: string;
  resumeId: string;
  label: string;
  kind: 'original' | 'enhanced' | 'ats' | 'job_tailored' | 'manual';
  snapshot: StructuredResume;
  score: number;
  createdAt: string;
}

export interface CoverLetterDoc {
  id: string;
  company: string;
  roleTitle: string;
  tone: string;
  body: string;
  createdAt: string;
}

export interface SavedJobDescription {
  id: string;
  title: string;
  company: string;
  rawText: string;
  createdAt: string;
}

export interface DynamicActivity {
  id: string;
  title: string;
  detail?: string;
  status: 'compact' | 'loading' | 'success' | 'error';
  progress?: number;
}
