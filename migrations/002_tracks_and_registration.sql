alter table participants add column if not exists last_name text not null default '';
alter table participants add column if not exists first_name text not null default '';
alter table participants add column if not exists phone text not null default '';
alter table participants add column if not exists registered_at timestamptz;
alter table participants add column if not exists rules_accepted boolean not null default false;
alter table participants add column if not exists track text not null default '';

alter table problems add column if not exists track text not null default 'facile';
alter table problems add column if not exists level text not null default '';
alter table problems add column if not exists statement text not null default '';

alter table problems drop constraint if exists problems_competition_id_number_key;
create unique index if not exists problems_competition_track_number_idx
  on problems (competition_id, track, number);
