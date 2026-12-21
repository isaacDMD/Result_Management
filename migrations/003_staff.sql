create table if not exists staff (
  id uuid primary key,
  name text not null,
  role text not null,
  code_hash text not null,
  created_at timestamptz not null default now(),
  constraint staff_role_check check (role in ('admin', 'proctor'))
);

create unique index if not exists staff_name_idx on staff (lower(name));

create table if not exists staff_sessions (
  id uuid primary key,
  staff_id uuid not null references staff(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
