import { NextRequest, NextResponse } from 'next/server';
import { generateCoverLetterTS, proxyPythonOrFallback } from '@/lib/resume/engines';
import type { StructuredResume } from '@/types/resume';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    resume: StructuredResume;
    company: string;
    roleTitle: string;
    tone?: string;
    jobDescription?: string;
  };
  const data = await proxyPythonOrFallback(
    '/api/cover-letter',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    async () => generateCoverLetterTS(body.resume, body.company, body.roleTitle, body.tone),
  );
  return NextResponse.json(data);
}
