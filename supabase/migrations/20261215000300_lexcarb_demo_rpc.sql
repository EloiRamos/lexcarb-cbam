CREATE OR REPLACE FUNCTION public.lexcarb_demo_load_atomic(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO public.emissions_data_records (
    record_id,
    payload_json_text,
    created_at_text,
    supersedes_record_id,
    superseded_at_text
  )
  SELECT
    value->>'id_field_value',
    value->>'payload_json_text',
    value->>'created_at_text',
    value->>'supersedes_record_id',
    value->>'superseded_at_text'
  FROM jsonb_array_elements(COALESCE(p_payload->'emissions_data_records', '[]'::jsonb)) AS value;

  INSERT INTO public.calculation_runs (
    calculation_id,
    payload_json_text,
    created_at_text,
    supersedes_record_id,
    superseded_at_text
  )
  SELECT
    value->>'id_field_value',
    value->>'payload_json_text',
    value->>'created_at_text',
    value->>'supersedes_record_id',
    value->>'superseded_at_text'
  FROM jsonb_array_elements(COALESCE(p_payload->'calculation_runs', '[]'::jsonb)) AS value;

  INSERT INTO public.declarations (
    declaration_id,
    payload_json_text,
    created_at_text,
    supersedes_record_id,
    superseded_at_text
  )
  SELECT
    value->>'id_field_value',
    value->>'payload_json_text',
    value->>'created_at_text',
    value->>'supersedes_record_id',
    value->>'superseded_at_text'
  FROM jsonb_array_elements(COALESCE(p_payload->'declarations', '[]'::jsonb)) AS value;

  INSERT INTO public.filing_outputs (
    filing_id,
    payload_json_text,
    created_at_text,
    supersedes_record_id,
    superseded_at_text
  )
  SELECT
    value->>'id_field_value',
    value->>'payload_json_text',
    value->>'created_at_text',
    value->>'supersedes_record_id',
    value->>'superseded_at_text'
  FROM jsonb_array_elements(COALESCE(p_payload->'filing_outputs', '[]'::jsonb)) AS value;

  INSERT INTO public.audit_evidence_packages (
    package_id,
    payload_json_text,
    created_at_text,
    supersedes_record_id,
    superseded_at_text
  )
  SELECT
    value->>'id_field_value',
    value->>'payload_json_text',
    value->>'created_at_text',
    value->>'supersedes_record_id',
    value->>'superseded_at_text'
  FROM jsonb_array_elements(COALESCE(p_payload->'audit_evidence_packages', '[]'::jsonb)) AS value;

  INSERT INTO public.decision_log_entries (
    log_id,
    payload_json_text,
    created_at_text,
    supersedes_record_id,
    superseded_at_text
  )
  SELECT
    value->>'id_field_value',
    value->>'payload_json_text',
    value->>'created_at_text',
    value->>'supersedes_record_id',
    value->>'superseded_at_text'
  FROM jsonb_array_elements(COALESCE(p_payload->'decision_log_entries', '[]'::jsonb)) AS value;

  RETURN jsonb_build_object('ok', true);
END;
$$;

revoke all on function public.lexcarb_demo_load_atomic(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.lexcarb_demo_load_atomic(jsonb) to service_role;
