import type {
  EDR_Id,
  CR_Id,
  PD_Id,
  FO_Id,
  AEP_Id,
  DLE_Id,
  AUTH_Id,
  OVR_Id,
  METH_Id,
  ASM_Id,
} from "../core/types.js";
import type {
  EDR_IdInput,
  CR_IdInput,
  PD_IdInput,
  FO_IdInput,
  AEP_IdInput,
  DLE_IdInput,
  AUTH_IdInput,
  OVR_IdInput,
  METH_IdInput,
  ASM_IdInput,
} from "./types.js";
import { generateId } from "./generateId.js";

export function generateEDR_Id(input: EDR_IdInput): EDR_Id {
  return generateId("EDR", {
    importer_id: input.importer_id,
    supplier_id: input.supplier_id,
    declared_value: input.declared_value,
    declared_unit: input.declared_unit,
    declared_emission_factor: input.declared_emission_factor,
    declaration_timestamp: input.declaration_timestamp,
  }) as EDR_Id;
}

export function generateCR_Id(input: CR_IdInput): CR_Id {
  return generateId("CR", {
    emissions_data_record_ids: [...input.emissions_data_record_ids].sort(),
    methodology_id: input.methodology_id,
    assumption_ids: [...input.assumption_ids].sort(),
    input_values: input.input_values,
  }) as CR_Id;
}

export function generatePD_Id(input: PD_IdInput): PD_Id {
  return generateId("PD", {
    calculation_run_id: input.calculation_run_id,
    importer_id: input.importer_id,
    product_category: input.product_category,
    created_at: input.created_at,
  }) as PD_Id;
}

export function generateFO_Id(input: FO_IdInput): FO_Id {
  return generateId("FO", {
    declaration_id: input.declaration_id,
    reporting_period_start: input.reporting_period_start,
    reporting_period_end: input.reporting_period_end,
    created_at: input.created_at,
  }) as FO_Id;
}

export function generateAEP_Id(input: AEP_IdInput): AEP_Id {
  return generateId("AEP", {
    filing_output_id: input.filing_output_id,
    calculation_run_id: input.calculation_run_id,
    emissions_data_record_ids: [...input.emissions_data_record_ids].sort(),
    created_at: input.created_at,
  }) as AEP_Id;
}

export function generateDLE_Id(input: DLE_IdInput): DLE_Id {
  return generateId("DLE", {
    actor_role: input.actor_role,
    action_type: input.action_type,
    entity_reference_id: input.entity_reference_id,
    timestamp: input.timestamp,
  }) as DLE_Id;
}

export function generateAUTH_Id(input: AUTH_IdInput): AUTH_Id {
  return generateId("AUTH", {
    actor_role: input.actor_role,
    action_type: input.action_type,
    target_entity_id: input.target_entity_id,
    timestamp: input.timestamp,
  }) as AUTH_Id;
}

export function generateOVR_Id(input: OVR_IdInput): OVR_Id {
  return generateId("OVR", {
    actor_role: input.actor_role,
    target_entity_id: input.target_entity_id,
    timestamp: input.timestamp,
  }) as OVR_Id;
}

export function generateMETH_Id(input: METH_IdInput): METH_Id {
  return generateId("METH", {
    importer_id: input.importer_id,
    created_at: input.created_at,
  }) as METH_Id;
}

export function generateASM_Id(input: ASM_IdInput): ASM_Id {
  return generateId("ASM", {
    importer_id: input.importer_id,
    created_at: input.created_at,
  }) as ASM_Id;
}
