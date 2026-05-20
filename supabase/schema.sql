-- Habit tracking app schema
-- Paste this into your Supabase project: Dashboard → SQL Editor → New query

create table habits (
  id text primary key,
  device_id text not null,
  name text not null,
  emoji text not null,
  habit_type text not null check (habit_type in ('daily', 'volume')),
  volume_target int not null default 1,
  streak int not null default 0,
  longest_streak int not null default 0,
  created_at text not null,
  updated_at timestamptz not null default now()
);

create table habit_logs (
  id text primary key, -- "{habit_id}:{date}"
  device_id text not null,
  habit_id text not null references habits(id) on delete cascade,
  log_date text not null,
  count int not null default 0,
  updated_at timestamptz not null default now()
);

create table challenges (
  id text primary key,
  device_id text not null,
  name text not null,
  habit_id text not null,
  duration_days int not null,
  start_date text not null,
  status text not null default 'active' check (status in ('active', 'completed', 'failed')),
  updated_at timestamptz not null default now()
);

create table user_config (
  device_id text primary key,
  user_name text not null default '',
  notification_time text not null default '08:00',
  onboarding_done boolean not null default false,
  updated_at timestamptz not null default now()
);

-- RLS: allow anon key full access (no auth yet)
alter table habits enable row level security;
alter table habit_logs enable row level security;
alter table challenges enable row level security;
alter table user_config enable row level security;

create policy "anon_all" on habits for all to anon using (true) with check (true);
create policy "anon_all" on habit_logs for all to anon using (true) with check (true);
create policy "anon_all" on challenges for all to anon using (true) with check (true);
create policy "anon_all" on user_config for all to anon using (true) with check (true);
