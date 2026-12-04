import { NextRequest, NextResponse } from 'next/server';
import { matchResumeToJdTS, proxyPythonOrFallback } from '@/lib/resume/engines';
import type { StructuredResume } from '@/types/resume';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { resume: StructuredResume; jobDescription: string };
  if (!body.jobDescription || body.jobDescription.trim().length < 15) {
    return NextResponse.json({ error: 'Paste at least 15 characters of job description.' }, { status: 400 });
  }
  const data = await proxyPythonOrFallback(
    '/api/match',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    async () => matchResumeToJdTS(body.resume, body.jobDescription),
  );
  return NextResponse.json(data);
}
