'use client';

import { create } from 'zustand';
import { analyzeResumeTS } from '@/lib/resume/engines';
import { loadResumeWorkspace, saveResumeWorkspace } from '@/lib/storage/indexeddb';
import type {
  CoverLetterDoc,
  DynamicActivity,
  PersonalInfo,
  ResumeVersion,
  SavedJobDescription,
  StructuredResume,
  ThemeMode,
} from '@/types/resume';

export interface CareerProfile {
  personal: PersonalInfo;
  headline: string;
  experience: StructuredResume['experience'];
  education: StructuredResume['education'];
  projects: StructuredResume['projects'];
  technicalSkills: string[];
  certifications: string[];
}

interface PersistedWorkspace {
  theme: ThemeMode;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
  resumes: StructuredResume[];
  activeResumeId: string;
  versions: ResumeVersion[];
  savedJobs: SavedJobDescription[];
  coverLetters: CoverLetterDoc[];
  careerProfile: CareerProfile;
}

interface ResumeStore extends PersistedWorkspace {
  hydrated: boolean;
  commandOpen: boolean;
  autosaveLabel: string;
  undoStack: StructuredResume[];
  redoStack: StructuredResume[];
  activities: DynamicActivity[];

  hydrate: () => Promise<void>;
  setTheme: (t: ThemeMode) => void;
  setReducedMotion: (v: boolean) => void;
  setSidebarCollapsed: (v: boolean) => void;
  setCommandOpen: (v: boolean) => void;

  pushActivity: (act: DynamicActivity) => void;
  updateActivity: (id: string, patch: Partial<DynamicActivity>) => void;
  dismissActivity: (id: string) => void;

  setActiveResumeId: (id: string) => void;
  createResume: (partial?: Partial<StructuredResume>) => string;
  importParsedResume: (res: StructuredResume) => string;
  duplicateResume: (id: string) => string;
  deleteResume: (id: string) => void;
  updateActiveResume: (updater: (cur: StructuredResume) => StructuredResume, pushUndo?: boolean) => void;
  undoActiveResume: () => void;
  redoActiveResume: () => void;

  saveVersionSnapshot: (label: string, kind?: ResumeVersion['kind']) => void;
  restoreVersion: (versionId: string) => void;

  saveJobDescription: (jd: Omit<SavedJobDescription, 'id' | 'createdAt'>) => void;
  deleteJobDescription: (id: string) => void;

  addCoverLetter: (cl: Omit<CoverLetterDoc, 'id' | 'createdAt'>) => void;
  deleteCoverLetter: (id: string) => void;

  updateCareerProfile: (profile: CareerProfile) => void;
  syncProfileToActiveResume: () => void;
  syncActiveResumeToProfile: () => void;
  resetLocalWorkspace: () => void;
}

const SAMPLE_RESUME: StructuredResume = {
  id: 'res-starter-1',
  title: 'Full Stack Software Engineer',
  templateId: 'classic-ats',
  careerStage: 'mid',
  targetRole: 'Full Stack Software Engineer',
  updatedAt: '2026-12-04T12:00:00Z',
  personal: {
    fullName: 'Aarav Sharma',
    headline: 'Software Engineer · TypeScript, Python & Distributed Systems',
    email: 'aarav.sharma@example.com',
    phone: '+91-9876543210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/aaravsharma',
    github: 'github.com/aaravsharma',
    portfolio: '',
  },
  summary:
    'Software Engineer experienced in building full-stack Next.js TypeScript frontends and Python FastAPI services backed by PostgreSQL.',
  experience: [
    {
      id: 'exp-1',
      role: 'Software Engineer',
      company: 'NexaCloud Systems',
      location: 'Bengaluru',
      startDate: 'Jan 2024',
      endDate: 'Present',
      current: true,
      bullets: [
        'Architected FastAPI document pipeline reducing p95 API latency by 38% across 120k daily requests.',
        'Built accessible React data grid and PDF viewer workflow using TypeScript strict mode and Playwright E2E checks.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Software Engineering Intern',
      company: 'Veridian Analytics',
      location: 'Remote',
      startDate: 'May 2023',
      endDate: 'Dec 2023',
      current: false,
      bullets: [
        'Automated PostgreSQL migration verification scripts and cut release validation time by 45%.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'National Institute of Technology Karnataka',
      location: 'Surathkal',
      graduationDate: '2023',
      score: '8.7 / 10 CGPA',
      coursework: 'Operating Systems, DBMS, Distributed Computing',
    },
  ],
  projects: [
    {
      id: 'prj-1',
      name: 'OpenDoc ATS Parser',
      role: 'Author',
      techStack: 'Python, PyMuPDF, FastAPI, React',
      link: 'github.com/aaravsharma/opendoc',
      bullets: [
        'Implemented deterministic layout block inspection and selectable-text vector PDF export with pytest regression coverage.',
      ],
    },
  ],
  technicalSkills: ['TypeScript', 'Python', 'React', 'Next.js', 'FastAPI', 'PostgreSQL', 'Docker', 'Playwright', 'Git'],
  softSkills: ['Technical Writing', 'Code Review', 'Cross-team Collaboration'],
  certifications: ['AWS Certified Cloud Practitioner'],
  achievements: ['Selected speaker at local TypeScript Engineering Meetup (2025)'],
  languages: ['English', 'Hindi'],
  publications: [],
  volunteer: [],
  sectionOrder: ['summary', 'experience', 'projects', 'education', 'skills', 'certifications', 'achievements'],
  hiddenSections: [],
  style: {
    fontFamily: 'system-sans',
    fontSizePt: 10,
    headingScale: 1.25,
    lineHeight: 1.38,
    marginMm: 16,
    accentColor: '#007AFF',
    textColor: '#171717',
    pageSize: 'A4',
  },
};

const DEFAULT_PERSISTED: PersistedWorkspace = {
  theme: 'dark',
  reducedMotion: false,
  sidebarCollapsed: false,
  resumes: [SAMPLE_RESUME],
  activeResumeId: SAMPLE_RESUME.id,
  versions: [
    {
      id: 'ver-initial',
      resumeId: SAMPLE_RESUME.id,
      label: 'Initial Starter Baseline',
      kind: 'original',
      snapshot: SAMPLE_RESUME,
      score: analyzeResumeTS(SAMPLE_RESUME).overallScore,
      createdAt: '2026-12-04T12:00:00Z',
    },
  ],
  savedJobs: [
    {
      id: 'jd-1',
      title: 'Senior Product Engineer (Full Stack)',
      company: 'LinearLabs India',
      rawText:
        'Looking for a Full Stack Engineer with 2+ years experience in TypeScript, React, Next.js, Python, FastAPI, PostgreSQL, Docker, and Playwright testing to build high-craft SaaS workspaces.',
      createdAt: '2026-12-04T12:00:00Z',
    },
  ],
  coverLetters: [],
  careerProfile: {
    personal: SAMPLE_RESUME.personal,
    headline: SAMPLE_RESUME.personal.headline,
    experience: SAMPLE_RESUME.experience,
    education: SAMPLE_RESUME.education,
    projects: SAMPLE_RESUME.projects,
    technicalSkills: SAMPLE_RESUME.technicalSkills,
    certifications: SAMPLE_RESUME.certifications,
  },
};

function persistState(s: ResumeStore) {
  const payload: PersistedWorkspace = {
    theme: s.theme,
    reducedMotion: s.reducedMotion,
    sidebarCollapsed: s.sidebarCollapsed,
    resumes: s.resumes,
    activeResumeId: s.activeResumeId,
    versions: s.versions,
    savedJobs: s.savedJobs,
    coverLetters: s.coverLetters,
    careerProfile: s.careerProfile,
  };
  void saveResumeWorkspace(payload);
}

export const useResumeStore = create<ResumeStore>((set, get) => ({
  ...DEFAULT_PERSISTED,
  hydrated: false,
  commandOpen: false,
  autosaveLabel: 'Saved locally',
  undoStack: [],
  redoStack: [],
  activities: [],

  hydrate: async () => {
    const saved = await loadResumeWorkspace<Partial<PersistedWorkspace>>();
    if (saved && Array.isArray(saved.resumes) && saved.resumes.length > 0) {
      set({ ...DEFAULT_PERSISTED, ...saved, hydrated: true });
    } else {
      set({ hydrated: true });
    }
  },

  setTheme: (theme) => set((s) => { const n = { ...s, theme }; persistState(n); return { theme }; }),
  setReducedMotion: (reducedMotion) => set((s) => { const n = { ...s, reducedMotion }; persistState(n); return { reducedMotion }; }),
  setSidebarCollapsed: (sidebarCollapsed) => set((s) => { const n = { ...s, sidebarCollapsed }; persistState(n); return { sidebarCollapsed }; }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),

  pushActivity: (act) => set((s) => ({ activities: [act, ...s.activities.filter((a) => a.id !== act.id)].slice(0, 4) })),
  updateActivity: (id, patch) => set((s) => ({ activities: s.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
  dismissActivity: (id) => set((s) => ({ activities: s.activities.filter((a) => a.id !== id) })),

  setActiveResumeId: (activeResumeId) =>
    set((s) => {
      const next = { ...s, activeResumeId, undoStack: [], redoStack: [] };
      persistState(next);
      return { activeResumeId, undoStack: [], redoStack: [] };
    }),

  createResume: (partial) => {
    const s = get();
    const id = `res-${Date.now()}`;
    const blank: StructuredResume = {
      ...SAMPLE_RESUME,
      id,
      title: partial?.title || 'Untitled Resume',
      templateId: partial?.templateId || 'modern-minimal',
      careerStage: partial?.careerStage || 'mid',
      targetRole: partial?.targetRole || '',
      updatedAt: new Date().toISOString(),
      personal: partial?.personal ?? { ...s.careerProfile.personal },
      summary: partial?.summary ?? '',
      experience: partial?.experience ?? [],
      education: partial?.education ?? [],
      projects: partial?.projects ?? [],
      technicalSkills: partial?.technicalSkills ?? [],
      certifications: partial?.certifications ?? [],
      achievements: partial?.achievements ?? [],
    };
    const resumes = [blank, ...s.resumes];
    const next = { ...s, resumes, activeResumeId: id };
    persistState(next);
    set({ resumes, activeResumeId: id, undoStack: [], redoStack: [] });
    return id;
  },

  importParsedResume: (res) => {
    const s = get();
    const id = res.id || `res-${Date.now()}`;
    const stamped: StructuredResume = {
      ...SAMPLE_RESUME,
      ...res,
      id,
      updatedAt: new Date().toISOString(),
    };
    const ver: ResumeVersion = {
      id: `ver-${Date.now()}`,
      resumeId: id,
      label: 'Original Uploaded Document',
      kind: 'original',
      snapshot: stamped,
      score: analyzeResumeTS(stamped).overallScore,
      createdAt: new Date().toISOString(),
    };
    const resumes = [stamped, ...s.resumes];
    const versions = [ver, ...s.versions];
    persistState({ ...s, resumes, activeResumeId: id, versions });
    set({ resumes, activeResumeId: id, versions, undoStack: [], redoStack: [] });
    return id;
  },

  duplicateResume: (id) => {
    const s = get();
    const src = s.resumes.find((r) => r.id === id);
    if (!src) return s.activeResumeId;
    const copyId = `res-${Date.now()}`;
    const copy: StructuredResume = {
      ...src,
      id: copyId,
      title: `${src.title} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    const resumes = [copy, ...s.resumes];
    persistState({ ...s, resumes, activeResumeId: copyId });
    set({ resumes, activeResumeId: copyId });
    return copyId;
  },

  deleteResume: (id) =>
    set((s) => {
      if (s.resumes.length <= 1) return s;
      const resumes = s.resumes.filter((r) => r.id !== id);
      const activeResumeId = s.activeResumeId === id ? resumes[0].id : s.activeResumeId;
      const next = { ...s, resumes, activeResumeId };
      persistState(next);
      return { resumes, activeResumeId };
    }),

  updateActiveResume: (updater, pushUndo = true) =>
    set((s) => {
      const idx = s.resumes.findIndex((r) => r.id === s.activeResumeId);
      if (idx === -1) return s;
      const current = s.resumes[idx];
      const updated: StructuredResume = { ...updater(current), updatedAt: new Date().toISOString() };
      const resumes = s.resumes.map((r, i) => (i === idx ? updated : r));
      const undoStack = pushUndo ? [...s.undoStack.slice(-19), current] : s.undoStack;
      const next = { ...s, resumes, undoStack, redoStack: [], autosaveLabel: `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` };
      persistState(next);
      return { resumes, undoStack, redoStack: [], autosaveLabel: next.autosaveLabel };
    }),

  undoActiveResume: () =>
    set((s) => {
      if (!s.undoStack.length) return s;
      const prev = s.undoStack[s.undoStack.length - 1];
      const current = s.resumes.find((r) => r.id === s.activeResumeId);
      const resumes = s.resumes.map((r) => (r.id === s.activeResumeId ? prev : r));
      const undoStack = s.undoStack.slice(0, -1);
      const redoStack = current ? [...s.redoStack, current] : s.redoStack;
      persistState({ ...s, resumes });
      return { resumes, undoStack, redoStack };
    }),

  redoActiveResume: () =>
    set((s) => {
      if (!s.redoStack.length) return s;
      const nextSnap = s.redoStack[s.redoStack.length - 1];
      const current = s.resumes.find((r) => r.id === s.activeResumeId);
      const resumes = s.resumes.map((r) => (r.id === s.activeResumeId ? nextSnap : r));
      const redoStack = s.redoStack.slice(0, -1);
      const undoStack = current ? [...s.undoStack, current] : s.undoStack;
      persistState({ ...s, resumes });
      return { resumes, undoStack, redoStack };
    }),

  saveVersionSnapshot: (label, kind = 'manual') =>
    set((s) => {
      const cur = s.resumes.find((r) => r.id === s.activeResumeId);
      if (!cur) return s;
      const ver: ResumeVersion = {
        id: `ver-${Date.now()}`,
        resumeId: cur.id,
        label: label.trim() || 'Manual Snapshot',
        kind,
        snapshot: cur,
        score: analyzeResumeTS(cur).overallScore,
        createdAt: new Date().toISOString(),
      };
      const versions = [ver, ...s.versions];
      persistState({ ...s, versions });
      return { versions };
    }),

  restoreVersion: (versionId) =>
    set((s) => {
      const ver = s.versions.find((v) => v.id === versionId);
      if (!ver) return s;
      const restored = { ...ver.snapshot, id: s.activeResumeId, updatedAt: new Date().toISOString() };
      const resumes = s.resumes.map((r) => (r.id === s.activeResumeId ? restored : r));
      persistState({ ...s, resumes });
      return { resumes };
    }),

  saveJobDescription: (jd) =>
    set((s) => {
      const savedJobs = [{ ...jd, id: `jd-${Date.now()}`, createdAt: new Date().toISOString() }, ...s.savedJobs];
      persistState({ ...s, savedJobs });
      return { savedJobs };
    }),

  deleteJobDescription: (id) =>
    set((s) => {
      const savedJobs = s.savedJobs.filter((j) => j.id !== id);
      persistState({ ...s, savedJobs });
      return { savedJobs };
    }),

  addCoverLetter: (cl) =>
    set((s) => {
      const coverLetters = [{ ...cl, id: `cl-${Date.now()}`, createdAt: new Date().toISOString() }, ...s.coverLetters];
      persistState({ ...s, coverLetters });
      return { coverLetters };
    }),

  deleteCoverLetter: (id) =>
    set((s) => {
      const coverLetters = s.coverLetters.filter((c) => c.id !== id);
      persistState({ ...s, coverLetters });
      return { coverLetters };
    }),

  updateCareerProfile: (careerProfile) =>
    set((s) => {
      persistState({ ...s, careerProfile });
      return { careerProfile };
    }),

  syncProfileToActiveResume: () =>
    set((s) => {
      const cur = s.resumes.find((r) => r.id === s.activeResumeId);
      if (!cur) return s;
      const merged: StructuredResume = {
        ...cur,
        personal: { ...s.careerProfile.personal },
        experience: s.careerProfile.experience,
        education: s.careerProfile.education,
        projects: s.careerProfile.projects,
        technicalSkills: s.careerProfile.technicalSkills,
        certifications: s.careerProfile.certifications,
        updatedAt: new Date().toISOString(),
      };
      const resumes = s.resumes.map((r) => (r.id === s.activeResumeId ? merged : r));
      persistState({ ...s, resumes });
      return { resumes };
    }),

  syncActiveResumeToProfile: () =>
    set((s) => {
      const cur = s.resumes.find((r) => r.id === s.activeResumeId);
      if (!cur) return s;
      const careerProfile: CareerProfile = {
        personal: cur.personal,
        headline: cur.personal.headline,
        experience: cur.experience,
        education: cur.education,
        projects: cur.projects,
        technicalSkills: cur.technicalSkills,
        certifications: cur.certifications,
      };
      persistState({ ...s, careerProfile });
      return { careerProfile };
    }),

  resetLocalWorkspace: () =>
    set(() => {
      persistState({ ...DEFAULT_PERSISTED, hydrated: true } as ResumeStore);
      return { ...DEFAULT_PERSISTED, hydrated: true, undoStack: [], redoStack: [] };
    }),
}));
