import { NextRequest, NextResponse } from 'next/server';
import { analyzeResumeTS, proxyPythonOrFallback } from '@/lib/resume/engines';
import type { StructuredResume } from '@/types/resume';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { resume: StructuredResume; weights?: Record<string, number> };
  const data = await proxyPythonOrFallback(
    '/api/analyze',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    async () => analyzeResumeTS(body.resume, body.weights),
  );
  return NextResponse.json(data);
}
