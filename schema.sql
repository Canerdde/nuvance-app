-- Helper Function to break RLS recursion
create or replace function get_auth_group_id()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select group_id from profiles where id = auth.uid();
$$;

-- Create Tables first so policies don't fail
create table if not exists groups (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  owner_id uuid references auth.users not null,
  created_at timestamptz default now()
);

create table if not exists profiles (
  id uuid references auth.users not null,
  full_name text,
  avatar_url text,
  group_id uuid references groups(id),
  role text default 'member',
  notifications_enabled boolean default true,
  primary key (id)
);

create table if not exists transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  group_id uuid references groups(id),
  amount numeric(12,2) not null,
  type text not null,
  category_id text not null,
  context text not null,
  date timestamptz default now(),
  description text,
  meta jsonb
);

create table if not exists group_invites (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  token text unique not null,
  is_used boolean default false,
  created_at timestamptz default now()
);

-- Clean up existing policies to avoid conflicts (Safe to run now as tables exist)
drop policy if exists "Users can view groups they belong to" on groups;
drop policy if exists "Users can create groups" on groups;
drop policy if exists "Admins can update their groups" on groups;
drop policy if exists "Users can view profiles in their group" on profiles;
drop policy if exists "Users can update their own profile" on profiles;
drop policy if exists "Users can insert their own profile" on profiles;
drop policy if exists "Users can view transactions they own or in their group" on transactions;
drop policy if exists "Users can insert transactions for themselves/group" on transactions;
drop policy if exists "Users can update their own transactions" on transactions;
drop policy if exists "Admins can manage invites" on group_invites;
drop policy if exists "Anyone can view an invite by token" on group_invites;

-- Enable RLS
alter table groups enable row level security;
alter table profiles enable row level security;
alter table transactions enable row level security;
alter table group_invites enable row level security;

-- Groups Policies
create policy "Users can view groups they belong to" on groups
  for select using (id = get_auth_group_id() OR owner_id = auth.uid());

create policy "Users can create groups" on groups
  for insert with check (auth.uid() = owner_id);

create policy "Admins can update their groups" on groups
  for update using (auth.uid() = owner_id);

-- Profiles Policies
create policy "Users can view profiles in their group" on profiles
  for select using (auth.uid() = id OR group_id = get_auth_group_id());

create policy "Users can update their own profile" on profiles
  for update using (auth.uid() = id);

create policy "Users can insert their own profile" on profiles
  for insert with check (auth.uid() = id);

-- Transactions Policies
create policy "Users can view transactions they own or in their group" on transactions
  for select using (auth.uid() = user_id OR (group_id is not null AND group_id = get_auth_group_id()));

create policy "Users can insert transactions for themselves/group" on transactions
  for insert with check (auth.uid() = user_id AND (group_id is null OR group_id = get_auth_group_id()));

create policy "Users can update their own transactions" on transactions
  for update using (auth.uid() = user_id);

-- Invites Policies
create policy "Admins can manage invites" on group_invites
  for all using (group_id in (select id from groups where owner_id = auth.uid()));

create policy "Anyone can view an invite by token" on group_invites
  for select using (true);

-- Trigger to create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role, notifications_enabled)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url', 'member', true)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Re-create trigger
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Subscriptions Table
create table if not exists subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  amount numeric(12,2) not null,
  currency text default 'TRY',
  billing_cycle text not null, -- 'monthly' | 'yearly'
  next_payment_date date not null,
  category text not null, -- 'Streaming', 'Yazılım', 'Oyun', 'Spor', 'Eğitim', 'Diğer'
  is_active boolean default true,
  is_trial boolean default false,
  trial_end_date date,
  auto_renew boolean default true,
  last_price_update_date date,
  old_amount numeric(12,2),
  created_at timestamptz default now()
);

-- RLS for Subscriptions
alter table subscriptions enable row level security;

create policy "Users can view their own subscriptions" on subscriptions
  for select using (auth.uid() = user_id);

create policy "Users can insert their own subscriptions" on subscriptions
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own subscriptions" on subscriptions
  for update using (auth.uid() = user_id);

create policy "Users can delete their own subscriptions" on subscriptions
  for delete using (auth.uid() = user_id);

-- 4. Goals (Özel Hedefler)
create table if not exists goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  type text not null, -- 'saving' | 'project'
  category text not null,
  target_amount numeric(12,2) not null,
  current_amount numeric(12,2) default 0,
  monthly_plan numeric(12,2),
  target_date date,
  is_completed boolean default false,
  image_url text,
  priority text default 'medium',
  created_at timestamptz default now()
);

alter table goals enable row level security;

create policy "Users can manage their own goals" on goals
  for all using (auth.uid() = user_id);

-- 5. Goal Contributions (Birikim Hareketleri)
create table if not exists goal_contributions (
  id uuid default gen_random_uuid() primary key,
  goal_id uuid references goals on delete cascade not null,
  amount numeric(12,2) not null,
  note text,
  date date default current_date
);

alter table goal_contributions enable row level security;

create policy "Users can manage their own goal contributions" on goal_contributions
  for all using (
    exists (
      select 1 from goals where id = goal_id and user_id = auth.uid()
    )
  );

-- 6. Goal Expenses (Planlı Harcama Kalemleri)
create table if not exists goal_expenses (
  id uuid default gen_random_uuid() primary key,
  goal_id uuid references goals on delete cascade not null,
  title text not null,
  planned_amount numeric(12,2) not null,
  actual_amount numeric(12,2) default 0
);

alter table goal_expenses enable row level security;

create policy "Users can manage their own goal expenses" on goal_expenses
  for all using (
    exists (
      select 1 from goals where id = goal_id and user_id = auth.uid()
    )
  );

-- Performance Indexes
create index if not exists idx_transactions_user_id on transactions(user_id);
create index if not exists idx_transactions_group_id on transactions(group_id);
create index if not exists idx_transactions_context on transactions(context);
create index if not exists idx_subscriptions_user_id on subscriptions(user_id);
create index if not exists idx_goals_user_id on goals(user_id);
create index if not exists idx_goal_contributions_goal_id on goal_contributions(goal_id);
create index if not exists idx_goal_expenses_goal_id on goal_expenses(goal_id);
create index if not exists idx_profiles_group_id on profiles(group_id);
create index if not exists idx_transactions_user_group on transactions(user_id, group_id);
