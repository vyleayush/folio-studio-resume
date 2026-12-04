import type {
  AnalysisFinding,
  AnalysisReport,
  EnhanceSuggestion,
  JobMatchReport,
  StructuredResume,
} from '@/types/resume';

const STRONG_VERBS = new Set([
  'architected', 'built', 'created', 'reduced', 'increased', 'improved', 'launched',
  'led', 'designed', 'implemented', 'automated', 'optimized', 'scaled', 'shipped',
  'delivered', 'engineered', 'migrated', 'streamlined', 'analyzed', 'orchestrated',
  'refactored', 'mentored', 'edited', 'produced', 'directed', 'audited', 'resolved',
]);

const WEAK_OPENERS = [
  'responsible for', 'worked on', 'helped with', 'assisted in', 'duties included',
  'handled', 'was tasked with', 'participated in',
];

const BUZZWORDS = [
  'synergy', 'leverage', 'utilized', 'cutting-edge', 'revolutionized',
  'game-changer', 'thought leader', 'dynamic self-starter', 'results-driven',
  'detail-oriented', 'hardworking team player', 'ninja',
];

const METRIC_RE = /(?:\d+%|\$\d+|₹\d+|\d+x|\d+\s?(?:ms|s|hrs|hours|users|clients|repos|pages|videos|leads))/i;

const CANONICAL_SKILLS = [
  'python', 'typescript', 'javascript', 'react', 'next.js', 'nextjs', 'node.js', 'fastapi',
  'django', 'flask', 'sql', 'postgresql', 'mongodb', 'redis', 'docker', 'kubernetes',
  'aws', 'gcp', 'azure', 'git', 'ci/cd', 'graphql', 'rest api', 'tailwind css',
  'machine learning', 'nlp', 'pytorch', 'tensorflow', 'scikit-learn', 'pandas', 'numpy',
  'java', 'c++', 'go', 'rust', 'figma', 'premiere pro', 'after effects', 'davinci resolve',
  'seo', 'technical seo', 'google analytics', 'project management', 'agile', 'scrum',
  'excel', 'financial modeling', 'linux', 'microservices', 'playwright', 'pytest',
];

export async function proxyPythonOrFallback<T>(
  path: string,
  init: RequestInit | undefined,
  fallback: () => Promise<T>,
): Promise<T & { engineSource?: string }> {
  const base = process.env.PYTHON_BACKEND_URL;
  if (base) {
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 6000);
      const res = await fetch(`${base}${path}`, {
        ...init,
        signal: ac.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        const json = (await res.json()) as T;
        return { ...json, engineSource: 'python-fastapi' };
      }
    } catch {
      // Fallback transparently on serverless / offline daemon
    }
  }
  const fb = await fallback();
  return { ...fb, engineSource: 'nextjs-server-ts' };
}

export function buildPlainTextPreview(resume: StructuredResume): string {
  const parts = [
    resume.personal.fullName,
    [resume.personal.email, resume.personal.phone, resume.personal.location, resume.personal.linkedin, resume.personal.github]
      .filter(Boolean)
      .join(' | '),
  ];
  if (resume.summary) parts.push(`\nSUMMARY\n${resume.summary}`);
  if (resume.experience.length) {
    parts.push('\nEXPERIENCE');
    for (const e of resume.experience) {
      parts.push(`${e.role} - ${e.company} (${e.startDate} - ${e.current ? 'Present' : e.endDate})`);
      for (const b of e.bullets) parts.push(`  * ${b}`);
    }
  }
  if (resume.projects.length) {
    parts.push('\nPROJECTS');
    for (const p of resume.projects) {
      parts.push(`${p.name} (${p.techStack})`);
      for (const b of p.bullets) parts.push(`  * ${b}`);
    }
  }
  if (resume.education.length) {
    parts.push('\nEDUCATION');
    for (const ed of resume.education) {
      parts.push(`${ed.degree} | ${ed.institution} (${ed.graduationDate})`);
    }
  }
  if (resume.technicalSkills.length) {
    parts.push(`\nSKILLS\n${resume.technicalSkills.join(', ')}`);
  }
  return parts.filter(Boolean).join('\n').trim();
}

export function analyzeResumeTS(
  resume: StructuredResume,
  customWeights?: Record<string, number>,
): AnalysisReport {
  const w = customWeights ?? { content: 25, experience: 25, ats: 20, structure: 15, language: 10, completeness: 5 };
  const findings: AnalysisFinding[] = [];
  const strengths: string[] = [];
  const earlyCareer = resume.careerStage === 'student' || resume.careerStage === 'fresher';

  const expBullets = resume.experience.flatMap((e) => e.bullets);
  const projBullets = resume.projects.flatMap((p) => p.bullets);
  const allBullets = [...expBullets, ...projBullets];

  let contentPts = 100;
  if (resume.summary.trim().length < 40) {
    contentPts -= 22;
    findings.push({
      id: 'sum-short',
      section: 'summary',
      severity: 'important',
      kind: 'objective',
      title: 'Professional summary is missing or too brief',
      why: 'Recruiters scan the top 5 lines in seconds to verify domain alignment.',
      fix: 'Write 2-3 specific sentences stating your role focus, tools, and domain.',
    });
  } else {
    strengths.push('Concise summary statement included at top.');
  }

  const metricCount = allBullets.filter((b) => METRIC_RE.test(b)).length;
  const verbCount = allBullets.filter((b) => STRONG_VERBS.has(b.trim().split(/\s+/)[0]?.toLowerCase().replace(/[,.]/g, '') ?? '')).length;

  if (allBullets.length) {
    if (metricCount / allBullets.length < 0.25) {
      contentPts -= 25;
      findings.push({
        id: 'few-metrics',
        section: expBullets.length ? 'experience' : 'projects',
        severity: 'important',
        kind: 'recommendation',
        title: `Only ${metricCount} of ${allBullets.length} bullets cite measurable impact`,
        why: 'Verified numbers (latency, hours saved, users, revenue) differentiate impact.',
        fix: 'Add actual observed outcomes where available without guessing numbers.',
      });
    } else {
      strengths.push(`${metricCount}/${allBullets.length} bullets quantify real outcomes.`);
    }

    if (verbCount / allBullets.length < 0.45) {
      contentPts -= 18;
      findings.push({
        id: 'weak-verbs',
        section: expBullets.length ? 'experience' : 'projects',
        severity: 'recommended',
        kind: 'recommendation',
        title: 'Low action-verb density on bullet openings',
        why: 'Direct verbs show clear individual ownership.',
        fix: 'Start bullets with specific verbs (Built, Reduced, Edited, Audited, Designed).',
      });
    }
  } else {
    contentPts -= 35;
    findings.push({
      id: 'no-bullets',
      section: 'experience',
      severity: 'critical',
      kind: 'objective',
      title: 'No experience or project bullets written',
      why: 'Readers need specific bullet evidence to evaluate skills.',
      fix: 'Add 2-4 concise accomplishment bullets per role or project.',
    });
  }

  let expPts = 100;
  if (earlyCareer) {
    if (!resume.projects.length && !resume.experience.length) {
      expPts -= 40;
      findings.push({
        id: 'fresher-evidence',
        section: 'projects',
        severity: 'critical',
        kind: 'objective',
        title: 'Add projects or internships',
        why: 'Early-career candidates prove execution primarily through shipped projects.',
        fix: 'Document 2-3 projects with tools used and outcomes.',
      });
    }
  } else if (!resume.experience.length) {
    expPts -= 45;
    findings.push({
      id: 'missing-exp',
      section: 'experience',
      severity: 'critical',
      kind: 'objective',
      title: 'Work experience section is empty',
      why: 'Mid/senior career stage expects chronological experience.',
      fix: 'Add roles or switch Career Stage to Student/Fresher.',
    });
  }

  let atsPts = 100;
  const atsIssues: string[] = [];
  if (!resume.personal.fullName || !resume.personal.email) {
    atsPts -= 22;
    atsIssues.push('Missing Full Name or Email in contact header.');
    findings.push({
      id: 'ats-contact',
      section: 'personal',
      severity: 'critical',
      kind: 'objective',
      title: 'Incomplete contact fields',
      why: 'ATS platforms index profiles by Full Name and Email.',
      fix: 'Enter both Full Name and Email in Personal Info.',
    });
  }
  const meta = resume.layoutMeta as { multiColumnSuspected?: boolean } | undefined;
  if (meta?.multiColumnSuspected) {
    atsPts -= 18;
    atsIssues.push('Multi-column layout detected in source PDF.');
  }

  let structPts = 100;
  if (resume.technicalSkills.length < 4) {
    structPts -= 18;
    findings.push({
      id: 'few-skills',
      section: 'skills',
      severity: 'important',
      kind: 'objective',
      title: 'Fewer than 4 technical skills listed',
      why: 'Structured skill groups improve both human scanning and keyword search.',
      fix: 'Add core languages, frameworks, and tools.',
    });
  }
  if (!resume.education.length) {
    structPts -= 15;
    findings.push({
      id: 'no-edu',
      section: 'education',
      severity: 'recommended',
      kind: 'objective',
      title: 'Education section is empty',
      why: 'Academic or training credentials complete baseline screening.',
      fix: 'Add your degree, institution, and graduation year.',
    });
  }

  let langPts = 100;
  const weakHits = allBullets.filter((b) => WEAK_OPENERS.some((op) => b.toLowerCase().startsWith(op)));
  if (weakHits.length) {
    langPts -= Math.min(25, weakHits.length * 8);
    findings.push({
      id: 'weak-phrases',
      section: expBullets.length ? 'experience' : 'projects',
      severity: 'recommended',
      kind: 'recommendation',
      title: `${weakHits.length} bullet(s) start with passive phrases`,
      why: "'Responsible for' / 'Worked on' weakens ownership clarity.",
      fix: 'Replace passive openers with specific action verbs.',
    });
  }
  const buzzHits = BUZZWORDS.filter(
    (bw) => resume.summary.toLowerCase().includes(bw) || allBullets.some((b) => b.toLowerCase().includes(bw)),
  );
  if (buzzHits.length) {
    langPts -= Math.min(25, buzzHits.length * 8);
    findings.push({
      id: 'buzzwords',
      section: 'summary',
      severity: 'important',
      kind: 'recommendation',
      title: `Cliché buzzwords found: ${buzzHits.join(', ')}`,
      why: 'Generic buzzwords reduce credibility without supporting facts.',
      fix: 'Replace with direct tools and measurable work outcomes.',
    });
  }

  let compPts = 60;
  if (resume.personal.linkedin || resume.personal.github || resume.personal.portfolio) {
    compPts += 25;
    strengths.push('Direct GitHub / LinkedIn / Portfolio links attached.');
  }
  if (resume.personal.phone || resume.personal.location) compPts += 15;

  const clamp = (n: number) => Number(Math.max(0, Math.min(100, n)).toFixed(1));
  const categoryScores = {
    content: clamp(contentPts),
    experience: clamp(expPts),
    ats: clamp(atsPts),
    structure: clamp(structPts),
    language: clamp(langPts),
    completeness: clamp(compPts),
  };

  const totalW = Object.values(w).reduce((a, b) => a + b, 0) || 100;
  const overall = (Object.keys(categoryScores) as (keyof typeof categoryScores)[]).reduce(
    (acc, k) => acc + categoryScores[k] * ((w[k] ?? 0) / totalW),
    0,
  );

  return {
    overallScore: Number(overall.toFixed(1)),
    categoryScores,
    weights: w,
    careerStage: resume.careerStage,
    strengths,
    findings,
    atsReport: {
      readabilityScore: categoryScores.ats,
      issues: atsIssues,
      plainTextPreview: buildPlainTextPreview(resume),
      disclaimer: 'Deterministic structural check. Employer ATS systems use different proprietary parsers.',
    },
    disclaimer: 'Reproducible rubric score adjusted for career stage — not a guarantee of hiring outcome.',
  };
}

export function matchResumeToJdTS(resume: StructuredResume, jdText: string): JobMatchReport {
  const lowJd = jdText.toLowerCase();
  const required = CANONICAL_SKILLS.filter((sk) => new RegExp(`\\b${sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowJd));
  const plain = buildPlainTextPreview(resume);
  const lowRes = plain.toLowerCase();
  const skillSet = new Set([...resume.technicalSkills, ...resume.softSkills].map((s) => s.toLowerCase().trim()));

  const matchedKeywords: { keyword: string; evidence: string }[] = [];
  const missingKeywords: string[] = [];

  for (const sk of required) {
    const inSkills = skillSet.has(sk);
    const inBody = new RegExp(`\\b${sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowRes);
    if (inSkills || inBody) {
      matchedKeywords.push({
        keyword: sk,
        evidence: inSkills ? 'Listed in Skills section' : 'Referenced in resume body',
      });
    } else {
      missingKeywords.push(sk);
    }
  }

  // Token overlap cosine proxy in pure TS
  const tok = (s: string) => s.toLowerCase().split(/[^a-z0-9+.#]+/).filter((w) => w.length > 2);
  const resSet = new Set(tok(plain));
  const jdToks = Array.from(new Set(tok(jdText)));
  const shared = jdToks.filter((w) => resSet.has(w));
  const semPct = jdToks.length ? (shared.length / Math.sqrt(resSet.size * jdToks.length)) * 100 : 0;
  const skillCov = required.length ? (matchedKeywords.length / required.length) * 100 : semPct;
  const overall = Math.min(100, 0.65 * skillCov + 0.35 * semPct);

  const expMatch = jdText.match(/(\d+\+?\s*(?:to|-)?\s*\d*\s*years?)/i);

  return {
    overallMatchPct: Number(overall.toFixed(1)),
    requiredSkillCoveragePct: Number(skillCov.toFixed(1)),
    semanticSimilarityPct: Number(Math.min(100, semPct).toFixed(1)),
    matchedKeywords,
    missingKeywords,
    experienceRequirementDetected: expMatch?.[0] ?? null,
    domainTermsDetected: [],
    guidance: 'Only include missing keywords where you have genuine experience.',
  };
}

export function deterministicEnhanceTS(text: string, mode = 'professional'): EnhanceSuggestion {
  let out = text.trim();
  const reasons: string[] = [];
  const rules: [RegExp, string, string][] = [
    [/^responsible for\s+/i, 'Led ', "Replaced passive 'Responsible for' opener."],
    [/^worked on\s+/i, 'Developed ', "Replaced vague 'Worked on' with action verb."],
    [/^helped with\s+/i, 'Supported ', 'Strengthened opener clarity.'],
    [/\butilizing\b/gi, 'using', "Removed buzzword 'utilizing'."],
    [/\butilize[ds]?\b/gi, 'used', "Removed buzzword 'utilize'."],
    [/\bleverag(?:e|ed|ing)\b/gi, 'applied', "Replaced cliché 'leverage'."],
    [/\bcutting[- ]edge\b/gi, 'modern', 'Removed inflated adjective.'],
  ];
  for (const [re, rep, why] of rules) {
    const nxt = out.replace(re, rep);
    if (nxt !== out) {
      out = nxt;
      reasons.push(why);
    }
  }
  if (out) out = out[0].toUpperCase() + out.slice(1);
  if (mode === 'concise' && out.split(/\s+/).length > 24) {
    out = `${out.split(/\s+/).slice(0, 24).join(' ').replace(/[,;]$/, '')}.`;
    reasons.push('Shortened sentence for faster scanning.');
  }
  if (out && !/[.!?]$/.test(out)) out += '.';
  const hasMetric = METRIC_RE.test(out);
  return {
    original: text,
    suggested: out,
    explanation: reasons.join(' ') || 'Standardized capitalization, punctuation, and clarity.',
    needsMetricConfirmation: !hasMetric,
    metricQuestion: !hasMetric ? 'Provide an actual observed number (latency, hours saved, users) if applicable — do not guess.' : null,
    provider: 'offline_deterministic',
  };
}

export function generateCoverLetterTS(
  resume: StructuredResume,
  company: string,
  roleTitle: string,
  tone = 'professional',
) {
  const name = resume.personal.fullName || 'Candidate';
  const skills = resume.technicalSkills.slice(0, 7).join(', ') || 'core technical skills';
  const e0 = resume.experience[0];
  const p0 = resume.projects[0];
  const evidence = e0
    ? `In my role as ${e0.role} at ${e0.company}, I ${e0.bullets[0]?.replace(/\.$/, '').toLowerCase() ?? 'delivered production features'}.`
    : p0
      ? `Through building ${p0.name} (${p0.techStack}), I delivered end-to-end technical execution.`
      : 'My background emphasizes reliable execution and clear engineering habits.';

  return {
    body: `Dear Hiring Team at ${company},\n\nI am writing to apply for the ${roleTitle} role at ${company}. My core toolkit spans ${skills}, aligned directly with shipping structured, maintainable outcomes.\n\n${evidence} I would appreciate the opportunity to discuss how this experience supports your team.\n\nSincerely,\n${name}`,
    provider: 'offline_deterministic',
    tone,
  };
}

export function parsePlainTextToResumeTS(rawText: string, filename: string): StructuredResume {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const email = rawText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0] ?? '';
  const phone = rawText.match(/(?:\+?\d{1,3}[\s-]?)?\d{5}[\s-]?\d{5}/)?.[0] ?? '';
  const linkedin = rawText.match(/linkedin\.com\/in\/[A-Za-z0-9_\-/]+/i)?.[0] ?? '';
  const github = rawText.match(/github\.com\/[A-Za-z0-9_\-]+/i)?.[0] ?? '';
  const name = lines[0]?.replace(email, '').trim() ?? '';

  return {
    id: `res-${Date.now()}`,
    title: filename.replace(/\.[^.]+$/, '') || 'Imported Resume',
    templateId: 'classic-ats',
    careerStage: 'mid',
    targetRole: '',
    updatedAt: new Date().toISOString(),
    personal: { fullName: name, headline: '', email, phone, location: '', linkedin, github, portfolio: '' },
    summary: lines.slice(1, 5).join(' '),
    experience: [],
    education: [],
    projects: [],
    technicalSkills: CANONICAL_SKILLS.filter((s) => rawText.toLowerCase().includes(s)).slice(0, 14),
    softSkills: [],
    certifications: [],
    achievements: [],
    languages: [],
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
    rawExtractedText: rawText,
  };
}
