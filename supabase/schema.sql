-- Billfold lead storage.
-- Run this once in the Supabase SQL editor, then set SUPABASE_URL and
-- SUPABASE_SERVICE_ROLE_KEY on the server. The service-role key bypasses RLS,
-- so it must never be exposed to the browser.

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null default 'save_report'
    check (intent in ('save_report', 'price_alert', 'call')),
  report_id text not null,
  report_path text not null,
  monthly_savings numeric(14, 2) not null default 0,
  current_cost numeric(14, 2) not null default 0,
  optimized_cost numeric(14, 2) not null default 0,
  user_agent text,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_intent_idx on public.leads (intent);

alter table public.leads enable row level security;

-- No anon/authenticated policies on purpose: only the server's service-role
-- key may read or write. The API never returns the lead list.
