import { NextRequest, NextResponse } from 'next/server';
import { parsePlainTextToResumeTS } from '@/lib/resume/engines';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File upload required.' }, { status: 400 });
  }
  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json({ error: 'File exceeds 8 MB safety limit.' }, { status: 413 });
  }

  const pyUrl = process.env.PYTHON_BACKEND_URL;
  if (pyUrl) {
    try {
      const pyForm = new FormData();
      pyForm.append('file', file);
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 8000);
      const res = await fetch(`${pyUrl}/api/parse`, { method: 'POST', body: pyForm, signal: ac.signal });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        return NextResponse.json({ ...json, engineSource: 'python-fastapi' });
      }
    } catch {
      // Fallback below
    }
  }

  // Fallback for TXT / MD on serverless when Python PyMuPDF daemon isn't configured
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'txt' || ext === 'md') {
    const text = await file.text();
    return NextResponse.json({
      rawText: text,
      layoutMeta: { fileType: ext, warnings: [] },
      extractionConfidence: 0.72,
      resume: parsePlainTextToResumeTS(text, file.name),
      engineSource: 'nextjs-server-ts',
    });
  }

  return NextResponse.json(
    {
      error: 'Binary PDF/DOCX extraction requires PYTHON_BACKEND_URL pointing to the FastAPI PyMuPDF/python-docx service (or upload a .txt/.md resume in serverless-only mode).',
    },
    { status: 503 },
  );
}
