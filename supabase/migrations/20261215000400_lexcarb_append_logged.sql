create function public.lexcarb_append_logged(p_operations jsonb)
returns void
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  operation jsonb;
  stream text;
  mapping record;
  domain_row jsonb;
  log_row jsonb;
  domain_payload jsonb;
  log_payload jsonb;
  record_id text;
begin
  if jsonb_typeof(p_operations) is distinct from 'array' then
    raise exception 'Expected an array of paired records' using errcode = '22023';
  end if;
  if jsonb_array_length(p_operations) = 0 then
    raise exception 'Expected at least one pair' using errcode = '22023';
  end if;

  for operation in select value from jsonb_array_elements(p_operations) as value
  loop
    stream := operation->>'stream';
    select * into mapping
    from (values
      ('emissions_data_records', 'record_id', 'create_edr', 'edr', 'EmissionsDataRecord', 'declaration_timestamp'),
      ('calculation_runs', 'calculation_id', 'calculate', 'calc', 'CalculationRun', 'created_at'),
      ('declarations', 'declaration_id', 'generate_declaration', 'decl', 'CBAMProductDeclaration', 'created_at'),
      ('filing_outputs', 'filing_id', 'generate_filing', 'filing', 'FilingOutput', 'created_at'),
      ('audit_evidence_packages', 'package_id', 'generate_audit_package', 'audit', 'AuditEvidencePackage', 'created_at'),
      ('authorization_records', 'authorization_id', 'record_authorization', 'authorization', 'AuthorizationRecord', 'timestamp'),
      ('override_justification_records', 'override_id', 'record_override', 'override', 'OverrideJustificationRecord', 'timestamp')
    ) as config(stream_name, id_key, action, log_prefix, entity_type, source_time)
    where config.stream_name = stream;

    if not found or (jsonb_array_length(p_operations) > 1 and stream <> 'emissions_data_records') then
      raise exception 'Unsupported stream operation' using errcode = '22023';
    end if;

    domain_row := operation->'row';
    log_row := operation->'log';
    if jsonb_typeof(domain_row->'payload_json_text') is distinct from 'string'
      or jsonb_typeof(log_row->'payload_json_text') is distinct from 'string' then
      raise exception 'Expected serialized records' using errcode = '22023';
    end if;

    domain_payload := (domain_row->>'payload_json_text')::jsonb;
    log_payload := (log_row->>'payload_json_text')::jsonb;
    record_id := domain_row->>mapping.id_key;

    if jsonb_typeof(domain_payload) is distinct from 'object'
      or jsonb_typeof(log_payload) is distinct from 'object'
      or nullif(record_id, '') is null
      or domain_payload->>mapping.id_key is distinct from record_id
      or log_row->>'log_id' is distinct from ('DLE-' || mapping.log_prefix || '-' || record_id)
      or log_payload->>'log_id' is distinct from log_row->>'log_id'
      or log_payload->>'actor_role' is distinct from 'system'
      or log_payload->>'entity_reference_id' is distinct from record_id
      or log_payload->>'entity_reference_type' is distinct from mapping.entity_type
      or log_payload->>'action_type' is distinct from mapping.action
      or jsonb_typeof(domain_payload->mapping.source_time) is distinct from 'string'
      or log_payload->>'timestamp' is distinct from domain_payload->>mapping.source_time then
      raise exception 'Record and decision log do not correspond' using errcode = '22023';
    end if;

    case stream
    when 'emissions_data_records' then
      insert into public.emissions_data_records (record_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    when 'calculation_runs' then
      insert into public.calculation_runs (calculation_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    when 'declarations' then
      insert into public.declarations (declaration_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    when 'filing_outputs' then
      insert into public.filing_outputs (filing_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    when 'audit_evidence_packages' then
      insert into public.audit_evidence_packages (package_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    when 'authorization_records' then
      insert into public.authorization_records (authorization_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    when 'override_justification_records' then
      insert into public.override_justification_records (override_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
      values (record_id, domain_row->>'payload_json_text', domain_row->>'created_at_text', domain_row->>'supersedes_record_id', domain_row->>'superseded_at_text');
    end case;

    insert into public.decision_log_entries (log_id, payload_json_text, created_at_text, supersedes_record_id, superseded_at_text)
    values (log_row->>'log_id', log_row->>'payload_json_text', log_row->>'created_at_text', log_row->>'supersedes_record_id', log_row->>'superseded_at_text');
  end loop;
end;
$$;

revoke all on function public.lexcarb_append_logged(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.lexcarb_append_logged(jsonb) to service_role;
