'use client';

import { Camera, GitCompare, History, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useResumeStore } from '@/store/resume-store';

export default function VersionsPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const versions = useResumeStore((s) => s.versions);
  const saveVersionSnapshot = useResumeStore((s) => s.saveVersionSnapshot);
  const restoreVersion = useResumeStore((s) => s.restoreVersion);

  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);
  const relevantVersions = useMemo(
    () => versions.filter((v) => v.resumeId === active?.id),
    [versions, active?.id],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [labelInput, setLabelInput] = useState('');
  const [restoredId, setRestoredId] = useState<string | null>(null);

  const selectedVersion = useMemo(
    () => relevantVersions.find((v) => v.id === selectedId) ?? relevantVersions[0] ?? null,
    [relevantVersions, selectedId],
  );

  if (!active) return null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Version History & Snapshots</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Compare saved revisions of <strong>{active.title}</strong> side-by-side and restore any point safely.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="Snapshot label (optional)"
            className="rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
          />
          <button
            type="button"
            onClick={() => {
              saveVersionSnapshot(labelInput.trim() || `Manual Checkpoint (${new Date().toLocaleTimeString()})`, 'manual');
              setLabelInput('');
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Camera className="size-3.5" />
            Save Snapshot
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold mb-1">
            <History className="size-4 text-[var(--fs-accent)]" />
            <span>Saved Checkpoints ({relevantVersions.length})</span>
          </div>
          {relevantVersions.length === 0 ? (
            <p className="text-xs text-[var(--fs-text-secondary)] py-6 text-center">
              No snapshots yet for this resume. Save a checkpoint above to start tracking changes.
            </p>
          ) : (
            relevantVersions.map((ver) => {
              const isSelected = selectedVersion?.id === ver.id;
              return (
                <div
                  key={ver.id}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10'
                      : 'border-[var(--fs-border)] bg-[var(--fs-canvas)]'
                  }`}
                >
                  <button type="button" onClick={() => setSelectedId(ver.id)} className="text-left min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{ver.label}</p>
                    <p className="text-[11px] text-[var(--fs-text-tertiary)]">
                      {ver.kind} · Score {ver.score}/100 · {new Date(ver.createdAt).toLocaleString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      restoreVersion(ver.id);
                      setRestoredId(ver.id);
                      setTimeout(() => setRestoredId(null), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-1.5 text-xs font-medium hover:border-[var(--fs-accent)]"
                  >
                    <RotateCcw className="size-3" />
                    {restoredId === ver.id ? 'Restored' : 'Restore'}
                  </button>
                </div>
              );
            })
          )}
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <GitCompare className="size-4 text-[var(--fs-accent)]" />
            <span>Diff Inspection: Snapshot vs Active Document</span>
          </div>

          {!selectedVersion ? (
            <p className="text-xs text-[var(--fs-text-secondary)] py-10 text-center">
              Select a checkpoint on the left to compare summary, template, and skill differences.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3 flex flex-col gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
                  Snapshot ({selectedVersion.label})
                </span>
                <p><strong>Template:</strong> {selectedVersion.snapshot.templateId}</p>
                <p><strong>Skills:</strong> {selectedVersion.snapshot.technicalSkills.length}</p>
                <p><strong>Summary:</strong> {selectedVersion.snapshot.summary || '(empty)'}</p>
                <p><strong>Experiences:</strong> {selectedVersion.snapshot.experience.length}</p>
              </div>
              <div className="rounded-xl border border-[var(--fs-accent)]/30 bg-[var(--fs-accent)]/5 p-3 flex flex-col gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-accent)]">
                  Current Active Document
                </span>
                <p><strong>Template:</strong> {active.templateId}</p>
                <p><strong>Skills:</strong> {active.technicalSkills.length}</p>
                <p><strong>Summary:</strong> {active.summary || '(empty)'}</p>
                <p><strong>Experiences:</strong> {active.experience.length}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
