-- FolioStudio PostgreSQL / Supabase Schema with Row-Level Security

create extension if not exists "pgcrypto";

create table if not exists public.career_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  location text not null default '',
  headline text not null default '',
  linkedin_url text not null default '',
  github_url text not null default '',
  portfolio_url text not null default '',
  career_stage text not null default 'mid' check (career_stage in ('student', 'fresher', 'mid', 'senior', 'executive')),
  profile_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  template_id text not null default 'classic-ats',
  target_role text not null default '',
  career_stage text not null default 'mid',
  structured_data jsonb not null default '{}'::jsonb,
  style_settings jsonb not null default '{}'::jsonb,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  version_label text not null,
  kind text not null default 'manual' check (kind in ('original', 'enhanced', 'ats', 'job_tailored', 'manual', 'autosave')),
  snapshot jsonb not null,
  overall_score numeric(5,2),
  created_at timestamptz not null default now()
);

create table if not exists public.uploaded_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  original_filename text not null,
  mime_type text not null,
  byte_size integer not null,
  extracted_text text not null default '',
  extraction_confidence numeric(4,2),
  created_at timestamptz not null default now()
);

create table if not exists public.analysis_reports (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid references public.resumes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  overall_score numeric(5,2) not null,
  category_scores jsonb not null,
  findings jsonb not null default '[]'::jsonb,
  ats_report jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.job_descriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  company text not null default '',
  raw_text text not null,
  extracted_requirements jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.job_match_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  job_id uuid references public.job_descriptions(id) on delete cascade,
  overall_match_pct numeric(5,2) not null,
  matched_keywords jsonb not null default '[]'::jsonb,
  missing_keywords jsonb not null default '[]'::jsonb,
  evidence jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  company text not null,
  role_title text not null,
  tone text not null default 'professional',
  body_text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row-Level Security across every private table
alter table public.career_profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_versions enable row level security;
alter table public.uploaded_documents enable row level security;
alter table public.analysis_reports enable row level security;
alter table public.job_descriptions enable row level security;
alter table public.job_match_reports enable row level security;
alter table public.cover_letters enable row level security;

create policy "own_career_profiles" on public.career_profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own_resumes" on public.resumes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_resume_versions" on public.resume_versions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_uploaded_documents" on public.uploaded_documents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_analysis_reports" on public.analysis_reports for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_job_descriptions" on public.job_descriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_job_match_reports" on public.job_match_reports for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_cover_letters" on public.cover_letters for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Private storage bucket setup note: create private bucket 'resume-documents' in Supabase with storage.foldername(name)[1] = auth.uid()::text RLS policy
