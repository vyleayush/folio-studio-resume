# Roadmap — FolioStudio

1. **Phase 1 — Architecture & Configs:** Next.js 16 + Python FastAPI layout, Supabase PostgreSQL RLS schema (`001_resume_schema.sql`).
2. **Phase 2 — Python FastAPI Document & Analysis Engine:** PyMuPDF PDF/layout extraction, python-docx parser/exporter, ReportLab selectable-text PDF generator, Tesseract OCR hook, deterministic rubric scorer, ATS structural checker, JD skill/semantic matcher, multi-provider AI abstraction (OpenAI / Gemini / Claude / Ollama + deterministic offline fallback), pytest verification.
3. **Phase 3 — Liquid Glass & Motion System:** `#F5F5F7` / `#08090B` themes, 5-variant glass tokens, unmodified WebGL2 `src/components/liquid-glass/`, Ctrl+K Spotlight command palette, Dynamic Island task indicator.
4. **Phase 4 — Resume Builder, 12 Distinct Templates & 3-Panel Workspace:** Apple Pages-style resizable workspace, clean pagination/A4-Letter preview, 12 genuinely distinct templates, inline editing, undo/redo, floating formatting bar.
5. **Phase 5 — Analyzer, Enhancer Diff, Job Match, Cover Letter & Career Tools:** Interactive before/after diff review, guided creation wizard, career profile & sync, version history comparison, LinkedIn/Bio/Interview tools.
6. **Phase 6 — Verification & Deployment:** `pytest`, `tsc --noEmit`, `eslint`, `next build`, Playwright E2E + responsive audit (`360px`..`3440px`), real PDF/DOCX export verification, GitHub repo push & Vercel production deployment.
