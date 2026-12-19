ALTER TABLE public.emissions_data_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.emissions_data_records;
CREATE POLICY "deny_all"
ON public.emissions_data_records
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.calculation_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.calculation_runs;
CREATE POLICY "deny_all"
ON public.calculation_runs
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.declarations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.declarations;
CREATE POLICY "deny_all"
ON public.declarations
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.filing_outputs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.filing_outputs;
CREATE POLICY "deny_all"
ON public.filing_outputs
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.audit_evidence_packages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.audit_evidence_packages;
CREATE POLICY "deny_all"
ON public.audit_evidence_packages
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.decision_log_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.decision_log_entries;
CREATE POLICY "deny_all"
ON public.decision_log_entries
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.authorization_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.authorization_records;
CREATE POLICY "deny_all"
ON public.authorization_records
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.override_justification_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON public.override_justification_records;
CREATE POLICY "deny_all"
ON public.override_justification_records
FOR ALL
USING (false)
WITH CHECK (false);

ALTER TABLE public.auth_event_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "deny_all"
  ON public.auth_event_records
  FOR ALL
  USING (false)
  WITH CHECK (false);

revoke all on function public.lexcarb_block_row_mutation() from public, anon, authenticated, service_role;

revoke all on public.emissions_data_records from public, anon, authenticated, service_role;
grant select, insert on public.emissions_data_records to service_role;

revoke all on public.calculation_runs from public, anon, authenticated, service_role;
grant select, insert on public.calculation_runs to service_role;

revoke all on public.declarations from public, anon, authenticated, service_role;
grant select, insert on public.declarations to service_role;

revoke all on public.filing_outputs from public, anon, authenticated, service_role;
grant select, insert on public.filing_outputs to service_role;

revoke all on public.audit_evidence_packages from public, anon, authenticated, service_role;
grant select, insert on public.audit_evidence_packages to service_role;

revoke all on public.decision_log_entries from public, anon, authenticated, service_role;
grant select, insert on public.decision_log_entries to service_role;

revoke all on public.authorization_records from public, anon, authenticated, service_role;
grant select, insert on public.authorization_records to service_role;

revoke all on public.override_justification_records from public, anon, authenticated, service_role;
grant select, insert on public.override_justification_records to service_role;

revoke all on public.auth_event_records from public, anon, authenticated, service_role;
grant select, insert on public.auth_event_records to service_role;

revoke all on sequence public.emissions_data_records_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.emissions_data_records_insert_seq_seq to service_role;

revoke all on sequence public.calculation_runs_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.calculation_runs_insert_seq_seq to service_role;

revoke all on sequence public.declarations_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.declarations_insert_seq_seq to service_role;

revoke all on sequence public.filing_outputs_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.filing_outputs_insert_seq_seq to service_role;

revoke all on sequence public.audit_evidence_packages_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.audit_evidence_packages_insert_seq_seq to service_role;

revoke all on sequence public.decision_log_entries_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.decision_log_entries_insert_seq_seq to service_role;

revoke all on sequence public.authorization_records_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.authorization_records_insert_seq_seq to service_role;

revoke all on sequence public.override_justification_records_insert_seq_seq from public, anon, authenticated, service_role;
grant usage on sequence public.override_justification_records_insert_seq_seq to service_role;
