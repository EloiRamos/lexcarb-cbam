create table if not exists public.emissions_data_records (
  insert_seq bigint generated always as identity primary key,
  record_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.calculation_runs (
  insert_seq bigint generated always as identity primary key,
  calculation_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.declarations (
  insert_seq bigint generated always as identity primary key,
  declaration_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.filing_outputs (
  insert_seq bigint generated always as identity primary key,
  filing_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.audit_evidence_packages (
  insert_seq bigint generated always as identity primary key,
  package_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.decision_log_entries (
  insert_seq bigint generated always as identity primary key,
  log_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.authorization_records (
  insert_seq bigint generated always as identity primary key,
  authorization_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create table if not exists public.override_justification_records (
  insert_seq bigint generated always as identity primary key,
  override_id text not null unique,
  payload_json_text text not null,
  created_at_text text null,
  supersedes_record_id text null,
  superseded_at_text text null
);

create or replace function public.lexcarb_block_row_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'append-only table: % mutation not allowed', tg_table_name;
end;
$$;

CREATE TABLE IF NOT EXISTS public.auth_event_records (
  auth_event_id  TEXT        PRIMARY KEY,
  event_type     TEXT        NOT NULL,
  user_id        TEXT,
  email_hash     TEXT,
  route          TEXT,
  status_code    INTEGER,
  timestamp      TEXT        NOT NULL,
  source         TEXT        NOT NULL,
  request_id     TEXT        NOT NULL DEFAULT 'REQ-UNSPECIFIED',
  error_code     TEXT
);

create trigger reject_row_mutation before update or delete on public.emissions_data_records
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.calculation_runs
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.declarations
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.filing_outputs
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.audit_evidence_packages
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.decision_log_entries
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.authorization_records
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.override_justification_records
for each row execute function public.lexcarb_block_row_mutation();

create trigger reject_row_mutation before update or delete on public.auth_event_records
for each row execute function public.lexcarb_block_row_mutation();
