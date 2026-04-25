-- AbstractAI Database Schema
-- Run this in Supabase SQL Editor

-- Enable RLS
alter table if exists abstractions enable row level security;

-- Abstractions table
create table if not exists abstractions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  file_name text not null,
  file_url text,
  raw_text text,
  extracted_json jsonb,
  status text default 'pending' check (status in ('pending', 'processing', 'complete', 'error')),
  error_message text
);

-- Row Level Security policies
create policy "Users can view their own abstractions"
  on abstractions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own abstractions"
  on abstractions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own abstractions"
  on abstractions for update
  using (auth.uid() = user_id);

create policy "Users can delete their own abstractions"
  on abstractions for delete
  using (auth.uid() = user_id);

-- Index for performance
create index if not exists abstractions_user_id_idx on abstractions(user_id);
create index if not exists abstractions_created_at_idx on abstractions(created_at desc);

-- Storage bucket (run this too, or create via Supabase dashboard)
-- insert into storage.buckets (id, name, public) values ('leases', 'leases', false);

-- Storage RLS policies for leases bucket
create policy "Users can upload their own leases"
  on storage.objects for insert
  with check (bucket_id = 'leases' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can view their own leases"
  on storage.objects for select
  using (bucket_id = 'leases' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can delete their own leases"
  on storage.objects for delete
  using (bucket_id = 'leases' and auth.uid()::text = (storage.foldername(name))[1]);
