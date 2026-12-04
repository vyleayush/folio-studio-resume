import { NextRequest, NextResponse } from 'next/server';
import { deterministicEnhanceTS, proxyPythonOrFallback } from '@/lib/resume/engines';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { text: string; mode?: string; targetRole?: string };
  if (!body.text || body.text.trim().length < 3) {
    return NextResponse.json({ error: 'Provide text to enhance.' }, { status: 400 });
  }
  const data = await proxyPythonOrFallback(
    '/api/enhance',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    async () => deterministicEnhanceTS(body.text, body.mode),
  );
  return NextResponse.json(data);
}
