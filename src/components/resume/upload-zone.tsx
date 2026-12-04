'use client';

import { FileUp, LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useResumeStore } from '@/store/resume-store';
import type { StructuredResume } from '@/types/resume';

export function UploadZone({ onUploaded }: { onUploaded?: (id: string) => void }) {
  const router = useRouter();
  const importParsedResume = useResumeStore((s) => s.importParsedResume);
  const pushActivity = useResumeStore((s) => s.pushActivity);
  const updateActivity = useResumeStore((s) => s.updateActivity);
  const dismissActivity = useResumeStore((s) => s.dismissActivity);

  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(`Uploading ${file.name}...`);
    const actId = `up-${Date.now()}`;
    pushActivity({ id: actId, title: `Parsing ${file.name}...`, status: 'loading' });

    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/parse', { method: 'POST', body: form });
      const data = (await res.json()) as {
        error?: string;
        resume?: StructuredResume;
        extractionConfidence?: number;
        engineSource?: string;
      };
      if (!res.ok || !data.resume) {
        throw new Error(data.error || 'Could not parse uploaded file.');
      }
      const newId = importParsedResume(data.resume);
      const confPct = Math.round((data.extractionConfidence ?? 0.75) * 100);
      setStatusMsg(`Imported "${data.resume.title}" (${confPct}% extraction confidence). Opening review...`);
      updateActivity(actId, { status: 'success', title: 'Resume parsed', detail: `${confPct}% confidence` });
      setTimeout(() => dismissActivity(actId), 2600);
      if (onUploaded) {
        onUploaded(newId);
      } else {
        router.push('/editor');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setErrorMsg(msg);
      updateActivity(actId, { status: 'error', title: 'Upload failed', detail: msg });
      setTimeout(() => dismissActivity(actId), 3200);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files[0];
        if (f) void processFile(f);
      }}
      className={`glass-frosted rounded-2xl p-5 border-2 border-dashed transition-colors text-center flex flex-col items-center gap-2.5 ${
        dragging ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/8' : 'border-[var(--fs-border)]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void processFile(f);
          e.target.value = '';
        }}
        className="hidden"
      />
      {busy ? <LoaderCircle className="size-6 animate-spin text-[var(--fs-accent)]" /> : <FileUp className="size-6 text-[var(--fs-accent)]" />}
      <div className="rounded-2xl bg-[var(--fs-surface)] p-6 border-2 border-dashed transition-colors text-center flex flex-col items-center gap-3">
        {busy ? <LoaderCircle className="size-6 animate-spin text-[var(--fs-accent)]" /> : <FileUp className="size-6 text-[var(--fs-accent)]" />}
        <div>
          <div className="text-sm font-medium">Drag and drop your resume here</div>
          <div className="text-xs text-[var(--fs-text-secondary)] mt-1">
            Supports PDF, DOCX, TXT, PNG, JPG up to 8 MB
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="pressable rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
        >
          Upload Resume
        </button>
        {statusMsg && <p className="text-xs text-[var(--fs-success)]">{statusMsg}</p>}
        {errorMsg && <p className="text-xs text-[var(--fs-error)]">{errorMsg}</p>}
      </div>
    </div>
  );
}
