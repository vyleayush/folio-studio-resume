import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import { buildPlainTextPreview } from '@/lib/resume/engines';
import type { StructuredResume } from '@/types/resume';

export async function downloadPdfClient(resume: StructuredResume) {
  // Prefer Python ReportLab vector PDF if backend is reachable; fallback cleanly to jsPDF vector text
  try {
    const res = await fetch('/api/export/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(resume),
    });
    if (res.ok && res.headers.get('content-type')?.includes('application/pdf')) {
      const blob = await res.blob();
      triggerDownload(blob, `${safeFilename(resume.title)}.pdf`);
      return 'python-reportlab';
    }
  } catch {
    // fallback to jsPDF vector text
  }

  const format = resume.style.pageSize === 'LETTER' ? 'letter' : 'a4';
  const doc = new jsPDF({ unit: 'mm', format });
  const margin = Math.max(10, Math.min(26, resume.style.marginMm));
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const maxW = pageW - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFont(resume.style.fontFamily === 'serif' ? 'times' : 'helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(resume.personal.fullName || 'Untitled Candidate', margin, y);
  y += 6.5;

  if (resume.personal.headline) {
    doc.setFont(resume.style.fontFamily === 'serif' ? 'times' : 'helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(resume.personal.headline, margin, y);
    y += 5;
  }

  const contact = [
    resume.personal.email,
    resume.personal.phone,
    resume.personal.location,
    resume.personal.linkedin,
    resume.personal.github,
  ]
    .filter(Boolean)
    .join('  |  ');
  if (contact) {
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(contact, maxW);
    doc.text(lines, margin, y);
    y += lines.length * 4.2 + 2;
  }

  doc.setDrawColor(resume.style.accentColor || '#007AFF');
  doc.line(margin, y, pageW - margin, y);
  y += 5;

  const writeSection = (heading: string, rows: { title?: string; bullets?: string[]; body?: string }[]) => {
    ensureSpace(14);
    doc.setFont(resume.style.fontFamily === 'serif' ? 'times' : 'helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(heading, margin, y);
    y += 5;
    doc.setFont(resume.style.fontFamily === 'serif' ? 'times' : 'helvetica', 'normal');
    doc.setFontSize(9.5);

    for (const r of rows) {
      if (r.title) {
        ensureSpace(7);
        doc.setFont(resume.style.fontFamily === 'serif' ? 'times' : 'helvetica', 'bold');
        const tl = doc.splitTextToSize(r.title, maxW);
        doc.text(tl, margin, y);
        y += tl.length * 4.2;
        doc.setFont(resume.style.fontFamily === 'serif' ? 'times' : 'helvetica', 'normal');
      }
      if (r.body) {
        const bl = doc.splitTextToSize(r.body, maxW);
        ensureSpace(bl.length * 4.2);
        doc.text(bl, margin, y);
        y += bl.length * 4.2 + 1.5;
      }
      for (const b of r.bullets ?? []) {
        const bl = doc.splitTextToSize(`•  ${b}`, maxW - 3);
        ensureSpace(bl.length * 4.2);
        doc.text(bl, margin + 2, y);
        y += bl.length * 4.1 + 1;
      }
      y += 1.5;
    }
    y += 2;
  };

  const hidden = new Set(resume.hiddenSections);
  for (const sec of resume.sectionOrder) {
    if (hidden.has(sec)) continue;
    if (sec === 'summary' && resume.summary.trim()) {
      writeSection('PROFESSIONAL SUMMARY', [{ body: resume.summary }]);
    } else if (sec === 'experience' && resume.experience.length) {
      writeSection(
        'EXPERIENCE',
        resume.experience.map((e) => ({
          title: `${e.role} — ${e.company} (${e.startDate} – ${e.current ? 'Present' : e.endDate})`,
          bullets: e.bullets,
        })),
      );
    } else if (sec === 'projects' && resume.projects.length) {
      writeSection(
        'PROJECTS',
        resume.projects.map((p) => ({
          title: p.techStack ? `${p.name} | ${p.techStack}` : p.name,
          bullets: p.bullets,
        })),
      );
    } else if (sec === 'education' && resume.education.length) {
      writeSection(
        'EDUCATION',
        resume.education.map((ed) => ({
          body: `${ed.degree} — ${ed.institution}${ed.graduationDate ? ` (${ed.graduationDate})` : ''}${ed.score ? ` · ${ed.score}` : ''}`,
        })),
      );
    } else if (sec === 'skills' && (resume.technicalSkills.length || resume.softSkills.length)) {
      writeSection('SKILLS', [
        ...(resume.technicalSkills.length ? [{ body: `Technical: ${resume.technicalSkills.join(', ')}` }] : []),
        ...(resume.softSkills.length ? [{ body: `Interpersonal: ${resume.softSkills.join(', ')}` }] : []),
      ]);
    } else if (sec === 'certifications' && resume.certifications.length) {
      writeSection('CERTIFICATIONS', [{ bullets: resume.certifications }]);
    } else if (sec === 'achievements' && resume.achievements.length) {
      writeSection('ACHIEVEMENTS', [{ bullets: resume.achievements }]);
    }
  }

  doc.save(`${safeFilename(resume.title)}.pdf`);
  return 'jspdf-vector';
}

export async function downloadDocxClient(resume: StructuredResume) {
  const children: Paragraph[] = [
    new Paragraph({
      children: [new TextRun({ text: resume.personal.fullName || 'Untitled Candidate', bold: true, size: 32 })],
    }),
  ];
  if (resume.personal.headline) {
    children.push(new Paragraph({ children: [new TextRun({ text: resume.personal.headline, italics: true, size: 20 })] }));
  }
  const contact = [resume.personal.email, resume.personal.phone, resume.personal.location, resume.personal.linkedin, resume.personal.github]
    .filter(Boolean)
    .join(' | ');
  if (contact) children.push(new Paragraph({ text: contact }));

  const hidden = new Set(resume.hiddenSections);
  for (const sec of resume.sectionOrder) {
    if (hidden.has(sec)) continue;
    if (sec === 'summary' && resume.summary.trim()) {
      children.push(new Paragraph({ text: 'Professional Summary', heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: resume.summary }));
    } else if (sec === 'experience' && resume.experience.length) {
      children.push(new Paragraph({ text: 'Experience', heading: HeadingLevel.HEADING_2 }));
      for (const e of resume.experience) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${e.role} — ${e.company} (${e.startDate} – ${e.current ? 'Present' : e.endDate})`,
                bold: true,
              }),
            ],
          }),
        );
        for (const b of e.bullets) children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
      }
    } else if (sec === 'projects' && resume.projects.length) {
      children.push(new Paragraph({ text: 'Projects', heading: HeadingLevel.HEADING_2 }));
      for (const p of resume.projects) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: p.techStack ? `${p.name} (${p.techStack})` : p.name, bold: true })],
          }),
        );
        for (const b of p.bullets) children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
      }
    } else if (sec === 'education' && resume.education.length) {
      children.push(new Paragraph({ text: 'Education', heading: HeadingLevel.HEADING_2 }));
      for (const ed of resume.education) {
        children.push(new Paragraph({ text: `${ed.degree} — ${ed.institution} (${ed.graduationDate})` }));
      }
    } else if (sec === 'skills' && resume.technicalSkills.length) {
      children.push(new Paragraph({ text: 'Skills', heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: `Technical: ${resume.technicalSkills.join(', ')}` }));
    } else if (sec === 'certifications' && resume.certifications.length) {
      children.push(new Paragraph({ text: 'Certifications', heading: HeadingLevel.HEADING_2 }));
      for (const c of resume.certifications) children.push(new Paragraph({ text: c, bullet: { level: 0 } }));
    } else if (sec === 'achievements' && resume.achievements.length) {
      children.push(new Paragraph({ text: 'Achievements', heading: HeadingLevel.HEADING_2 }));
      for (const a of resume.achievements) children.push(new Paragraph({ text: a, bullet: { level: 0 } }));
    }
  }

  const d = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(d);
  triggerDownload(blob, `${safeFilename(resume.title)}.docx`);
}

export function downloadTextFormat(resume: StructuredResume, format: 'txt' | 'md' | 'json') {
  if (format === 'json') {
    const blob = new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `${safeFilename(resume.title)}.json`);
    return;
  }
  if (format === 'txt') {
    const blob = new Blob([buildPlainTextPreview(resume)], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, `${safeFilename(resume.title)}.txt`);
    return;
  }
  const md = [
    `# ${resume.personal.fullName}`,
    resume.personal.headline ? `*${resume.personal.headline}*` : '',
    [resume.personal.email, resume.personal.phone, resume.personal.linkedin, resume.personal.github].filter(Boolean).join(' · '),
    resume.summary ? `\n## Summary\n${resume.summary}` : '',
    resume.experience.length
      ? `\n## Experience\n${resume.experience
          .map((e) => `### ${e.role} — ${e.company} (${e.startDate} – ${e.current ? 'Present' : e.endDate})\n${e.bullets.map((b) => `- ${b}`).join('\n')}`)
          .join('\n\n')}`
      : '',
    resume.projects.length
      ? `\n## Projects\n${resume.projects
          .map((p) => `### ${p.name}${p.techStack ? ` (${p.techStack})` : ''}\n${p.bullets.map((b) => `- ${b}`).join('\n')}`)
          .join('\n\n')}`
      : '',
    resume.education.length
      ? `\n## Education\n${resume.education.map((ed) => `- **${ed.degree}** — ${ed.institution} (${ed.graduationDate})`).join('\n')}`
      : '',
    resume.technicalSkills.length ? `\n## Skills\n${resume.technicalSkills.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeFilename(resume.title)}.md`);
}

function safeFilename(name: string): string {
  return (name || 'resume').replace(/[^a-z0-9_\- ]/gi, '').trim().replace(/\s+/g, '_') || 'resume';
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
