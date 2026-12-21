create table if not exists competitions (
  id uuid primary key,
  name text not null,
  venue text not null default '',
  starts_at timestamptz,
  status text not null default 'draft',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists problems (
  id uuid primary key,
  competition_id uuid not null references competitions(id),
  number integer not null,
  title text not null,
  points integer not null default 1,
  unique (competition_id, number)
);

create table if not exists participants (
  id uuid primary key,
  competition_id uuid not null references competitions(id),
  name text not null,
  email text not null,
  school text not null default '',
  token text not null unique,
  short_code text not null unique,
  created_at timestamptz not null default now(),
  unique (competition_id, email)
);

create table if not exists validations (
  id uuid primary key,
  competition_id uuid not null references competitions(id),
  participant_id uuid not null references participants(id),
  problem_id uuid not null references problems(id),
  proctor_name text not null default '',
  validated_at timestamptz not null default now(),
  unique (participant_id, problem_id)
);

create table if not exists emails (
  id uuid primary key,
  competition_id uuid references competitions(id),
  participant_id uuid references participants(id),
  kind text not null,
  to_email text not null,
  subject text not null,
  body_html text not null,
  status text not null,
  error text,
  created_at timestamptz not null default now()
);

create table if not exists activity (
  id uuid primary key,
  competition_id uuid not null references competitions(id),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists validations_competition_idx on validations (competition_id, validated_at desc);
create index if not exists activity_competition_idx on activity (competition_id, created_at desc);
create index if not exists emails_created_idx on emails (created_at desc);
