-- FoodTrack database setup. Run this whole script in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.food_logs (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, log_date date not null, meal text not null check (meal in ('Breakfast','Lunch','Snacks','Dinner')), food_name text not null, quantity numeric(10,2) not null check (quantity > 0), unit text not null check (unit in ('g','ml','piece')), nutrition jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create index if not exists food_logs_user_date_idx on public.food_logs(user_id, log_date desc);
create table if not exists public.custom_foods (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, name text not null, unit text not null check (unit in ('g','ml','piece')), base numeric(10,2) not null check (base > 0), calories numeric(10,2) not null check (calories >= 0), protein numeric(10,2) not null check (protein >= 0), carbs numeric(10,2) not null check (carbs >= 0), fat numeric(10,2) not null check (fat >= 0), created_at timestamptz not null default now(), unique(user_id,name));
create index if not exists custom_foods_user_idx on public.custom_foods(user_id);
alter table public.food_logs enable row level security;
alter table public.custom_foods enable row level security;
drop policy if exists food_logs_select_own on public.food_logs;
create policy food_logs_select_own on public.food_logs for select to authenticated using (auth.uid() = user_id);
drop policy if exists food_logs_insert_own on public.food_logs;
create policy food_logs_insert_own on public.food_logs for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists food_logs_update_own on public.food_logs;
create policy food_logs_update_own on public.food_logs for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists food_logs_delete_own on public.food_logs;
create policy food_logs_delete_own on public.food_logs for delete to authenticated using (auth.uid() = user_id);
drop policy if exists custom_foods_select_own on public.custom_foods;
create policy custom_foods_select_own on public.custom_foods for select to authenticated using (auth.uid() = user_id);
drop policy if exists custom_foods_insert_own on public.custom_foods;
create policy custom_foods_insert_own on public.custom_foods for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists custom_foods_update_own on public.custom_foods;
create policy custom_foods_update_own on public.custom_foods for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists custom_foods_delete_own on public.custom_foods;
create policy custom_foods_delete_own on public.custom_foods for delete to authenticated using (auth.uid() = user_id);

-- Per-account profile and weight history.
create table if not exists public.profile_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  weight_log jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.profile_data enable row level security;
drop policy if exists profile_data_select_own on public.profile_data;
create policy profile_data_select_own on public.profile_data for select to authenticated using (auth.uid() = user_id);
drop policy if exists profile_data_insert_own on public.profile_data;
create policy profile_data_insert_own on public.profile_data for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists profile_data_update_own on public.profile_data;
create policy profile_data_update_own on public.profile_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
