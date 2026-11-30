-- Noor Al-Quran Support Tickets Schema
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('bug', 'feature', 'content', 'audio', 'general')),
  subject text not null check (char_length(trim(subject)) between 2 and 200),
  message text not null check (char_length(trim(message)) between 10 and 5000),
  reply_email text check (reply_email is null or char_length(reply_email) <= 320),
  app_version text not null,
  platform text not null,
  language text not null default 'en',
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.support_tickets enable row level security;

-- Allow anonymous & authenticated app users to submit new support tickets
drop policy if exists "Allow public support ticket inserts" on public.support_tickets;
create policy "Allow public support ticket inserts"
  on public.support_tickets
  for insert
  to anon, authenticated
  with check (
    char_length(trim(subject)) between 2 and 200
    and char_length(trim(message)) between 10 and 5000
    and status = 'open'
  );

-- Helpful index for triaging newest open tickets in the Supabase Dashboard
create index if not exists idx_support_tickets_status_created_at
  on public.support_tickets (status, created_at desc);
