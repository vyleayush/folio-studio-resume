import { NextResponse } from 'next/server';
import { proxyPythonOrFallback } from '@/lib/resume/engines';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = await proxyPythonOrFallback(
    '/api/health',
    { method: 'GET' },
    async () => ({
      status: 'ok',
      service: 'FolioStudio TypeScript Serverless Engine',
      ai: { provider: 'deterministic-local', note: 'Python FastAPI offline or Vercel serverless mode' },
    }),
  );
  return NextResponse.json(data);
}
