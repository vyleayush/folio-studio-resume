import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const pyUrl = process.env.PYTHON_BACKEND_URL;
  if (!pyUrl) {
    return NextResponse.json({ error: 'ReportLab server unavailable' }, { status: 503 });
  }
  try {
    const body = await req.text();
    const res = await fetch(`${pyUrl}/api/export/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (!res.ok) return NextResponse.json({ error: 'PDF render failed' }, { status: 500 });
    const buf = await res.arrayBuffer();
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': res.headers.get('content-disposition') || 'attachment; filename="resume.pdf"',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Python PDF backend unreachable' }, { status: 503 });
  }
}
