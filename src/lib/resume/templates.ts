export interface TemplateSpec {
  id: string;
  name: string;
  category: 'ATS' | 'Modern' | 'Technical' | 'Creative' | 'Academic' | 'Global';
  layout: 'single' | 'sidebar-left' | 'split-header';
  atsRecommended: boolean;
  defaultFont: 'system-sans' | 'serif' | 'mono';
  defaultAccent: string;
  description: string;
}

export const RESUME_TEMPLATES: TemplateSpec[] = [
  {
    id: 'classic-ats',
    name: 'Classic ATS',
    category: 'ATS',
    layout: 'single',
    atsRecommended: true,
    defaultFont: 'serif',
    defaultAccent: '#171717',
    description: 'Strict single-column monochrome layout engineered for clean machine parsing.',
  },
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    category: 'ATS',
    layout: 'single',
    atsRecommended: true,
    defaultFont: 'system-sans',
    defaultAccent: '#007AFF',
    description: 'Swiss single-column rhythm with crisp divider rules and balanced hierarchy.',
  },
  {
    id: 'corporate-pro',
    name: 'Corporate Professional',
    category: 'ATS',
    layout: 'split-header',
    atsRecommended: true,
    defaultFont: 'system-sans',
    defaultAccent: '#1D4ED8',
    description: 'Structured header band with aligned dates for consulting, finance & operations.',
  },
  {
    id: 'executive',
    name: 'Executive',
    category: 'Modern',
    layout: 'split-header',
    atsRecommended: true,
    defaultFont: 'serif',
    defaultAccent: '#0F172A',
    description: 'Board-ready hierarchy leading with strategic mandate and measurable P&L impact.',
  },
  {
    id: 'software-dev',
    name: 'Software Developer',
    category: 'Technical',
    layout: 'single',
    atsRecommended: true,
    defaultFont: 'system-sans',
    defaultAccent: '#0A84FF',
    description: 'Highlights repositories, architecture ownership, and stack badges cleanly.',
  },
  {
    id: 'creative-pro',
    name: 'Creative Professional',
    category: 'Creative',
    layout: 'sidebar-left',
    atsRecommended: false,
    defaultFont: 'system-sans',
    defaultAccent: '#2563EB',
    description: 'Two-column studio canvas placing contact links and craft toolkit on left rail.',
  },
  {
    id: 'video-editor',
    name: 'Video Editor',
    category: 'Creative',
    layout: 'sidebar-left',
    atsRecommended: false,
    defaultFont: 'system-sans',
    defaultAccent: '#B45309',
    description: 'Portfolio & showreel header tailored for NLE software, color grading, and credits.',
  },
  {
    id: 'student-fresher',
    name: 'Student & Fresher',
    category: 'ATS',
    layout: 'single',
    atsRecommended: true,
    defaultFont: 'system-sans',
    defaultAccent: '#16803C',
    description: 'Elevates education, coursework, and shipped projects ahead of internships.',
  },
  {
    id: 'academic-cv',
    name: 'Academic CV',
    category: 'Academic',
    layout: 'single',
    atsRecommended: true,
    defaultFont: 'serif',
    defaultAccent: '#1E293B',
    description: 'Traditional multi-section scholarly layout highlighting publications & research.',
  },
  {
    id: 'freelancer',
    name: 'Freelancer & Consultant',
    category: 'Modern',
    layout: 'split-header',
    atsRecommended: true,
    defaultFont: 'system-sans',
    defaultAccent: '#0F766E',
    description: 'Client deliverables focus with direct portfolio links and project outcomes.',
  },
  {
    id: 'tech-specialist',
    name: 'Technical Specialist',
    category: 'Technical',
    layout: 'sidebar-left',
    atsRecommended: false,
    defaultFont: 'mono',
    defaultAccent: '#0284C7',
    description: 'Dense systems engineering grid featuring tools matrix and certifications sidebar.',
  },
  {
    id: 'international',
    name: 'International Standard',
    category: 'Global',
    layout: 'split-header',
    atsRecommended: true,
    defaultFont: 'system-sans',
    defaultAccent: '#334155',
    description: 'ISO A4 clean layout foregrounding languages, certifications, and mobility.',
  },
];

export function getTemplateSpec(id: string): TemplateSpec {
  return RESUME_TEMPLATES.find((t) => t.id === id) ?? RESUME_TEMPLATES[0];
}
