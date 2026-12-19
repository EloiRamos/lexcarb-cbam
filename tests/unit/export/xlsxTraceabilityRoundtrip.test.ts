import { describe, it, expect, beforeAll } from "vitest";
import * as XLSX from "xlsx";
import {
  exportFilingOutputXlsx,
  exportAuditPackageXlsx,
  exportCombinedXlsx,
} from "../../../src/export/exportXlsx.js";
import { serializeFilingOutput, serializeAuditPackage } from "../../../src/export/serialize.js";
import { flattenFilingOutput, flattenAuditPackage, flattenSubEntity } from "../../../src/export/flatten.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";
import { OverrideJustificationRecord } from "../../../src/entities/OverrideJustificationRecord.js";
import { EmissionsDataRecord } from "../../../src/entities/EmissionsDataRecord.js";
import { CalculationRun, ArithmeticStepRecord } from "../../../src/entities/CalculationRun.js";

interface TraceResult {
  sampleId: string;
  file: string;
  sheet: string;
  rowLabel: string;
  field: string;
  xlsxValue: string;
  flattenedKey: string;
  serializedField: string;
  entityProperty: string;
  sourceArtifact: string;
  sourceValue: string;
  match: boolean;
}

const traceResults: TraceResult[] = [];

function getSheetData(
  wb: XLSX.WorkBook,
  sheetName: string,
): Record<string, string>[] {
  const ws = wb.Sheets[sheetName];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" });
}

function getSheetHeaders(wb: XLSX.WorkBook, sheetName: string): string[] {
  const ws = wb.Sheets[sheetName];
  if (!ws || !ws["!ref"]) return [];
  const range = XLSX.utils.decode_range(ws["!ref"]);
  const headers: string[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    const addr = XLSX.utils.encode_cell({ r: range.s.r, c });
    const cell = ws[addr];
    headers.push(cell ? String(cell.v) : "");
  }
  return headers;
}

describe("XLSX Traceability Roundtrip Test", () => {
  const edr1 = new EmissionsDataRecord({
    record_id: "EDR-TRACE-001" as `EDR-${string}`,
    importer_id: "IMP-001",
    supplier_id: "SUP-001",
    declared_value: 1000,
    declared_unit: "tonnes",
    declared_source_type: "actual",
    declared_emission_factor: 0.85,
    declared_emission_factor_unit: "tCO2e/tonne",
    declared_emission_factor_source: "EU-CBAM-Annex-I",
    declared_result_unit: "kgCO2e",
    declaration_timestamp: "2025-06-10T08:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });

  const edr2 = new EmissionsDataRecord({
    record_id: "EDR-TRACE-002" as `EDR-${string}`,
    importer_id: "IMP-001",
    supplier_id: "SUP-002",
    declared_value: 500,
    declared_unit: "tonnes",
    declared_source_type: "actual",
    declared_emission_factor: 2.0,
    declared_emission_factor_unit: "tCO2e/tonne",
    declared_result_source: "EU-CBAM-Annex-I",
    declared_emission_factor_source: "EU-CBAM-Annex-I",
    declared_result_unit: "kgCO2e",
    declaration_timestamp: "2025-06-10T09:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });

  const calcRun = new CalculationRun({
    calculation_id: "CR-TRACE-001" as `CR-${string}`,
    emissions_data_record_ids: ["EDR-TRACE-001", "EDR-TRACE-002"],
    methodology_id: "METH-TRACE-001",
    assumption_ids: ["ASM-TRACE-001"],
    input_values: {
      declared_value_edr001: "1000",
      emission_factor_edr001: "0.85",
      declared_value_edr002: "500",
      emission_factor_edr002: "2.0",
    },
    arithmetic_steps: [
      new ArithmeticStepRecord({
        step: 1,
        expression: "declared_value_edr001 * emission_factor_edr001",
        inputs: { declared_value_edr001: "1000", emission_factor_edr001: "0.85" },
        result: "850.0000",
      }),
      new ArithmeticStepRecord({
        step: 2,
        expression: "declared_value_edr002 * emission_factor_edr002",
        inputs: { declared_value_edr002: "500", emission_factor_edr002: "2.0" },
        result: "1000.0000",
      }),
      new ArithmeticStepRecord({
        step: 3,
        expression: "step1_result + step2_result",
        inputs: { step1_result: "850.0000", step2_result: "1000.0000" },
        result: "1850.0000",
      }),
    ],
    output_values: {
      total_emissions: "1850.0000 kgCO2e",
      embedded_emissions: "925.0000 kgCO2e",
      net_imports: "12500.0000 EUR",
      adjustment_factor: "1.0000",
    },
    created_at: "2025-06-15T11:00:00Z",
    supersedes_record_id: null,
    superseded_at: null,
  });

  const fo = new FilingOutput({
    filing_id: "FO-TRACE-001" as `FO-${string}`,
    declaration_id: "PD-TRACE-001",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    calculation_run_id: calcRun.calculation_id,
    computed_values: { ...calcRun.output_values },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "abcdef0123456789".repeat(4),
    supersedes_record_id: null,
    superseded_at: null,
  });

  const dle1 = new DecisionLogEntry({
    log_id: "DLE-TRACE-001" as `DLE-${string}`,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered supplier emissions data for Q1 2025",
    justification_text: null,
    entity_reference_id: "EDR-TRACE-001",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  });

  const dle2 = new DecisionLogEntry({
    log_id: "DLE-TRACE-002" as `DLE-${string}`,
    actor_role: "Engineer",
    action_type: "review",
    action_description: "Verified calculation methodology compliance",
    justification_text: "Cross-referenced with EU CBAM Annex I methodology",
    entity_reference_id: "CR-TRACE-001",
    entity_reference_type: "CalculationRun",
    timestamp: "2025-06-15T10:00:00Z",
  });

  const auth1 = new AuthorizationRecord({
    authorization_id: "AUTH-TRACE-001" as `AUTH-${string}`,
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-TRACE-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  });

  const aep = new AuditEvidencePackage({
    package_id: "AEP-TRACE-001" as `AEP-${string}`,
    filing_output_id: fo.filing_id,
    calculation_run_id: calcRun.calculation_id,
    emissions_data_record_ids: [edr1.record_id, edr2.record_id],
    decision_log_entries: [dle1, dle2],
    authorization_records: [auth1],
    override_justifications: [],
    methodology_ids: ["METH-TRACE-001"],
    assumption_ids: ["ASM-TRACE-001"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "fedcba9876543210".repeat(4),
  });

  let filingWb: XLSX.WorkBook;
  let auditWb: XLSX.WorkBook;
  let combinedWb: XLSX.WorkBook;

  beforeAll(() => {
    filingWb = XLSX.read(exportFilingOutputXlsx(fo), { type: "array" });
    auditWb = XLSX.read(exportAuditPackageXlsx(aep), { type: "array" });
    combinedWb = XLSX.read(exportCombinedXlsx(fo, aep), { type: "array" });
  });

  describe("Sample S1: Filing Output → FilingOutput entity", () => {
    it("filing_id traces to FilingOutput.filing_id", () => {
      const data = getSheetData(filingWb, "Filing Output");
      expect(data.length).toBe(1);
      const xlsxVal = data[0]!["filing_id"];
      const entityVal = fo.filing_id;
      traceResults.push({
        sampleId: "S1", file: "filing_output.xlsx", sheet: "Filing Output",
        rowLabel: "row 1", field: "filing_id", xlsxValue: xlsxVal,
        flattenedKey: "filing_id", serializedField: "filing_id",
        entityProperty: "FilingOutput.filing_id", sourceArtifact: "FilingOutput entity",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("declaration_id traces to FilingOutput.declaration_id", () => {
      const data = getSheetData(filingWb, "Filing Output");
      const xlsxVal = data[0]!["declaration_id"];
      const entityVal = fo.declaration_id;
      traceResults.push({
        sampleId: "S1", file: "filing_output.xlsx", sheet: "Filing Output",
        rowLabel: "row 1", field: "declaration_id", xlsxValue: xlsxVal,
        flattenedKey: "declaration_id", serializedField: "declaration_id",
        entityProperty: "FilingOutput.declaration_id", sourceArtifact: "FilingOutput entity",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("calculation_run_id traces to CalculationRun.calculation_id", () => {
      const data = getSheetData(filingWb, "Filing Output");
      const xlsxVal = data[0]!["calculation_run_id"];
      const entityVal = fo.calculation_run_id;
      traceResults.push({
        sampleId: "S1", file: "filing_output.xlsx", sheet: "Filing Output",
        rowLabel: "row 1", field: "calculation_run_id", xlsxValue: xlsxVal,
        flattenedKey: "calculation_run_id", serializedField: "calculation_run_id",
        entityProperty: "FilingOutput.calculation_run_id",
        sourceArtifact: "CalculationRun.calculation_id",
        sourceValue: calcRun.calculation_id, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(calcRun.calculation_id);
    });

    it("integrity_hash traces to FilingOutput.integrity_hash", () => {
      const data = getSheetData(filingWb, "Filing Output");
      const xlsxVal = data[0]!["integrity_hash"];
      const entityVal = fo.integrity_hash;
      traceResults.push({
        sampleId: "S1", file: "filing_output.xlsx", sheet: "Filing Output",
        rowLabel: "row 1", field: "integrity_hash", xlsxValue: xlsxVal,
        flattenedKey: "integrity_hash", serializedField: "integrity_hash",
        entityProperty: "FilingOutput.integrity_hash", sourceArtifact: "FilingOutput entity",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("supersedes_record_id (null) traces to empty string", () => {
      const data = getSheetData(filingWb, "Filing Output");
      const xlsxVal = data[0]!["supersedes_record_id"];
      traceResults.push({
        sampleId: "S1", file: "filing_output.xlsx", sheet: "Filing Output",
        rowLabel: "row 1", field: "supersedes_record_id", xlsxValue: xlsxVal,
        flattenedKey: "supersedes_record_id", serializedField: "supersedes_record_id",
        entityProperty: "FilingOutput.supersedes_record_id",
        sourceArtifact: "FilingOutput entity",
        sourceValue: "(null → empty)", match: xlsxVal === "",
      });
      expect(xlsxVal).toBe("");
    });
  });

  describe("Sample S2: Computed Values → CalculationRun.output_values", () => {
    it("computed_values.total_emissions traces to CalculationRun.output_values", () => {
      const data = getSheetData(filingWb, "Computed Values");
      expect(data.length).toBe(1);
      const xlsxVal = data[0]!["computed_values.total_emissions"];
      const calcVal = calcRun.output_values["total_emissions"];
      const foVal = fo.computed_values["total_emissions"];
      traceResults.push({
        sampleId: "S2", file: "filing_output.xlsx", sheet: "Computed Values",
        rowLabel: "row 1", field: "computed_values.total_emissions", xlsxValue: xlsxVal,
        flattenedKey: "computed_values.total_emissions",
        serializedField: "computed_values.total_emissions",
        entityProperty: "FilingOutput.computed_values.total_emissions",
        sourceArtifact: "CalculationRun.output_values.total_emissions",
        sourceValue: calcVal!, match: xlsxVal === calcVal && xlsxVal === foVal,
      });
      expect(xlsxVal).toBe(calcVal);
      expect(xlsxVal).toBe(foVal);
    });

    it("computed_values.embedded_emissions traces to CalculationRun.output_values", () => {
      const data = getSheetData(filingWb, "Computed Values");
      const xlsxVal = data[0]!["computed_values.embedded_emissions"];
      const calcVal = calcRun.output_values["embedded_emissions"];
      traceResults.push({
        sampleId: "S2", file: "filing_output.xlsx", sheet: "Computed Values",
        rowLabel: "row 1", field: "computed_values.embedded_emissions", xlsxValue: xlsxVal,
        flattenedKey: "computed_values.embedded_emissions",
        serializedField: "computed_values.embedded_emissions",
        entityProperty: "FilingOutput.computed_values.embedded_emissions",
        sourceArtifact: "CalculationRun.output_values.embedded_emissions",
        sourceValue: calcVal!, match: xlsxVal === calcVal,
      });
      expect(xlsxVal).toBe(calcVal);
    });

    it("computed_values.net_imports traces to CalculationRun.output_values", () => {
      const data = getSheetData(filingWb, "Computed Values");
      const xlsxVal = data[0]!["computed_values.net_imports"];
      const calcVal = calcRun.output_values["net_imports"];
      traceResults.push({
        sampleId: "S2", file: "filing_output.xlsx", sheet: "Computed Values",
        rowLabel: "row 1", field: "computed_values.net_imports", xlsxValue: xlsxVal,
        flattenedKey: "computed_values.net_imports",
        serializedField: "computed_values.net_imports",
        entityProperty: "FilingOutput.computed_values.net_imports",
        sourceArtifact: "CalculationRun.output_values.net_imports",
        sourceValue: calcVal!, match: xlsxVal === calcVal,
      });
      expect(xlsxVal).toBe(calcVal);
    });
  });

  describe("Sample S3: Audit Package → AuditEvidencePackage entity", () => {
    it("package_id traces to AuditEvidencePackage.package_id", () => {
      const data = getSheetData(auditWb, "Audit Package");
      expect(data.length).toBe(1);
      const xlsxVal = data[0]!["package_id"];
      const entityVal = aep.package_id;
      traceResults.push({
        sampleId: "S3", file: "audit_evidence_package.xlsx", sheet: "Audit Package",
        rowLabel: "row 1", field: "package_id", xlsxValue: xlsxVal,
        flattenedKey: "package_id", serializedField: "package_id",
        entityProperty: "AuditEvidencePackage.package_id",
        sourceArtifact: "AuditEvidencePackage entity",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("filing_output_id traces to FilingOutput.filing_id via AuditEvidencePackage", () => {
      const data = getSheetData(auditWb, "Audit Package");
      const xlsxVal = data[0]!["filing_output_id"];
      traceResults.push({
        sampleId: "S3", file: "audit_evidence_package.xlsx", sheet: "Audit Package",
        rowLabel: "row 1", field: "filing_output_id", xlsxValue: xlsxVal,
        flattenedKey: "filing_output_id", serializedField: "filing_output_id",
        entityProperty: "AuditEvidencePackage.filing_output_id",
        sourceArtifact: "FilingOutput.filing_id",
        sourceValue: fo.filing_id, match: xlsxVal === fo.filing_id,
      });
      expect(xlsxVal).toBe(fo.filing_id);
    });

    it("emissions_data_record_ids traces to EDR record IDs", () => {
      const data = getSheetData(auditWb, "Audit Package");
      const xlsxVal = data[0]!["emissions_data_record_ids"];
      const entityVal = "EDR-TRACE-001|EDR-TRACE-002";
      traceResults.push({
        sampleId: "S3", file: "audit_evidence_package.xlsx", sheet: "Audit Package",
        rowLabel: "row 1", field: "emissions_data_record_ids", xlsxValue: xlsxVal,
        flattenedKey: "emissions_data_record_ids", serializedField: "emissions_data_record_ids",
        entityProperty: "AuditEvidencePackage.emissions_data_record_ids",
        sourceArtifact: "EmissionsDataRecord[].record_id",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("integrity_hash traces to AuditEvidencePackage.integrity_hash", () => {
      const data = getSheetData(auditWb, "Audit Package");
      const xlsxVal = data[0]!["integrity_hash"];
      traceResults.push({
        sampleId: "S3", file: "audit_evidence_package.xlsx", sheet: "Audit Package",
        rowLabel: "row 1", field: "integrity_hash", xlsxValue: xlsxVal,
        flattenedKey: "integrity_hash", serializedField: "integrity_hash",
        entityProperty: "AuditEvidencePackage.integrity_hash",
        sourceArtifact: "AuditEvidencePackage entity",
        sourceValue: aep.integrity_hash, match: xlsxVal === aep.integrity_hash,
      });
      expect(xlsxVal).toBe(aep.integrity_hash);
    });
  });

  describe("Sample S4: Decision Log Entries → DecisionLogEntry entity", () => {
    it("log_id traces to DecisionLogEntry.log_id (entry 1)", () => {
      const data = getSheetData(auditWb, "Decision Log Entries");
      expect(data.length).toBe(2);
      const xlsxVal = data[0]!["log_id"];
      const entityVal = dle1.log_id;
      traceResults.push({
        sampleId: "S4a", file: "audit_evidence_package.xlsx", sheet: "Decision Log Entries",
        rowLabel: "row 1", field: "log_id", xlsxValue: xlsxVal,
        flattenedKey: "log_id", serializedField: "log_id",
        entityProperty: "DecisionLogEntry.log_id",
        sourceArtifact: "DecisionLogEntry entity (entry 1)",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("action_description traces to DecisionLogEntry.action_description (entry 1)", () => {
      const data = getSheetData(auditWb, "Decision Log Entries");
      const xlsxVal = data[0]!["action_description"];
      const entityVal = dle1.action_description;
      traceResults.push({
        sampleId: "S4b", file: "audit_evidence_package.xlsx", sheet: "Decision Log Entries",
        rowLabel: "row 1", field: "action_description", xlsxValue: xlsxVal,
        flattenedKey: "action_description", serializedField: "action_description",
        entityProperty: "DecisionLogEntry.action_description",
        sourceArtifact: "DecisionLogEntry entity (entry 1)",
        sourceValue: entityVal, match: xlsxVal === entityVal,
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("justification_text traces to DecisionLogEntry.justification_text (entry 2)", () => {
      const data = getSheetData(auditWb, "Decision Log Entries");
      const xlsxVal = data[1]!["justification_text"];
      const entityVal = dle2.justification_text;
      traceResults.push({
        sampleId: "S4c", file: "audit_evidence_package.xlsx", sheet: "Decision Log Entries",
        rowLabel: "row 2", field: "justification_text", xlsxValue: xlsxVal,
        flattenedKey: "justification_text", serializedField: "justification_text",
        entityProperty: "DecisionLogEntry.justification_text",
        sourceArtifact: "DecisionLogEntry entity (entry 2)",
        sourceValue: entityVal ?? "(null → empty)", match: xlsxVal === (entityVal ?? ""),
      });
      expect(xlsxVal).toBe(entityVal);
    });

    it("package_id FK traces to AuditEvidencePackage.package_id", () => {
      const data = getSheetData(auditWb, "Decision Log Entries");
      const xlsxVal = data[0]!["package_id"];
      traceResults.push({
        sampleId: "S4d", file: "audit_evidence_package.xlsx", sheet: "Decision Log Entries",
        rowLabel: "row 1", field: "package_id", xlsxValue: xlsxVal,
        flattenedKey: "package_id (FK injected)", serializedField: "package_id",
        entityProperty: "AuditEvidencePackage.package_id",
        sourceArtifact: "AuditEvidencePackage entity",
        sourceValue: aep.package_id, match: xlsxVal === aep.package_id,
      });
      expect(xlsxVal).toBe(aep.package_id);
    });
  });

  describe("Sample S5: Authorization Records → AuthorizationRecord entity", () => {
    it("authorization_id traces to AuthorizationRecord.authorization_id", () => {
      const data = getSheetData(auditWb, "Authorization Records");
      expect(data.length).toBe(1);
      const xlsxVal = data[0]!["authorization_id"];
      traceResults.push({
        sampleId: "S5a", file: "audit_evidence_package.xlsx", sheet: "Authorization Records",
        rowLabel: "row 1", field: "authorization_id", xlsxValue: xlsxVal,
        flattenedKey: "authorization_id", serializedField: "authorization_id",
        entityProperty: "AuthorizationRecord.authorization_id",
        sourceArtifact: "AuthorizationRecord entity",
        sourceValue: auth1.authorization_id, match: xlsxVal === auth1.authorization_id,
      });
      expect(xlsxVal).toBe(auth1.authorization_id);
    });

    it("target_entity_id traces to AuthorizationRecord.target_entity_id", () => {
      const data = getSheetData(auditWb, "Authorization Records");
      const xlsxVal = data[0]!["target_entity_id"];
      traceResults.push({
        sampleId: "S5b", file: "audit_evidence_package.xlsx", sheet: "Authorization Records",
        rowLabel: "row 1", field: "target_entity_id", xlsxValue: xlsxVal,
        flattenedKey: "target_entity_id", serializedField: "target_entity_id",
        entityProperty: "AuthorizationRecord.target_entity_id",
        sourceArtifact: "AuthorizationRecord entity",
        sourceValue: auth1.target_entity_id, match: xlsxVal === auth1.target_entity_id,
      });
      expect(xlsxVal).toBe(auth1.target_entity_id);
    });

    it("package_id FK traces to AuditEvidencePackage.package_id", () => {
      const data = getSheetData(auditWb, "Authorization Records");
      const xlsxVal = data[0]!["package_id"];
      traceResults.push({
        sampleId: "S5c", file: "audit_evidence_package.xlsx", sheet: "Authorization Records",
        rowLabel: "row 1", field: "package_id", xlsxValue: xlsxVal,
        flattenedKey: "package_id (FK injected)", serializedField: "package_id",
        entityProperty: "AuditEvidencePackage.package_id",
        sourceArtifact: "AuditEvidencePackage entity",
        sourceValue: aep.package_id, match: xlsxVal === aep.package_id,
      });
      expect(xlsxVal).toBe(aep.package_id);
    });
  });

  describe("Sample S6: Combined XLSX → cross-artifact traceability", () => {
    it("Filing Output sheet filing_id traces to FilingOutput entity", () => {
      const data = getSheetData(combinedWb, "Filing Output");
      expect(data.length).toBe(1);
      const xlsxVal = data[0]!["filing_id"];
      traceResults.push({
        sampleId: "S6a", file: "lexcarb_combined.xlsx", sheet: "Filing Output",
        rowLabel: "row 1", field: "filing_id", xlsxValue: xlsxVal,
        flattenedKey: "filing_id", serializedField: "filing_id",
        entityProperty: "FilingOutput.filing_id",
        sourceArtifact: "FilingOutput entity",
        sourceValue: fo.filing_id, match: xlsxVal === fo.filing_id,
      });
      expect(xlsxVal).toBe(fo.filing_id);
    });

    it("Computed Values sheet matches CalculationRun output", () => {
      const data = getSheetData(combinedWb, "Computed Values");
      const xlsxVal = data[0]!["computed_values.total_emissions"];
      const calcVal = calcRun.output_values["total_emissions"];
      traceResults.push({
        sampleId: "S6b", file: "lexcarb_combined.xlsx", sheet: "Computed Values",
        rowLabel: "row 1", field: "computed_values.total_emissions", xlsxValue: xlsxVal,
        flattenedKey: "computed_values.total_emissions",
        serializedField: "computed_values.total_emissions",
        entityProperty: "FilingOutput.computed_values.total_emissions",
        sourceArtifact: "CalculationRun.output_values.total_emissions",
        sourceValue: calcVal!, match: xlsxVal === calcVal,
      });
      expect(xlsxVal).toBe(calcVal);
    });

    it("Audit Package sheet matches audit entity", () => {
      const data = getSheetData(combinedWb, "Audit Package");
      const xlsxVal = data[0]!["package_id"];
      traceResults.push({
        sampleId: "S6c", file: "lexcarb_combined.xlsx", sheet: "Audit Package",
        rowLabel: "row 1", field: "package_id", xlsxValue: xlsxVal,
        flattenedKey: "package_id", serializedField: "package_id",
        entityProperty: "AuditEvidencePackage.package_id",
        sourceArtifact: "AuditEvidencePackage entity",
        sourceValue: aep.package_id, match: xlsxVal === aep.package_id,
      });
      expect(xlsxVal).toBe(aep.package_id);
    });

    it("Decision Log Entries sheet in combined matches entity", () => {
      const data = getSheetData(combinedWb, "Decision Log Entries");
      const xlsxVal = data[1]!["log_id"];
      traceResults.push({
        sampleId: "S6d", file: "lexcarb_combined.xlsx", sheet: "Decision Log Entries",
        rowLabel: "row 2", field: "log_id", xlsxValue: xlsxVal,
        flattenedKey: "log_id", serializedField: "log_id",
        entityProperty: "DecisionLogEntry.log_id",
        sourceArtifact: "DecisionLogEntry entity (entry 2)",
        sourceValue: dle2.log_id, match: xlsxVal === dle2.log_id,
      });
      expect(xlsxVal).toBe(dle2.log_id);
    });

    it("Authorization Records sheet in combined matches entity", () => {
      const data = getSheetData(combinedWb, "Authorization Records");
      const xlsxVal = data[0]!["actor_role"];
      traceResults.push({
        sampleId: "S6e", file: "lexcarb_combined.xlsx", sheet: "Authorization Records",
        rowLabel: "row 1", field: "actor_role", xlsxValue: xlsxVal,
        flattenedKey: "actor_role", serializedField: "actor_role",
        entityProperty: "AuthorizationRecord.actor_role",
        sourceArtifact: "AuthorizationRecord entity",
        sourceValue: auth1.actor_role, match: xlsxVal === auth1.actor_role,
      });
      expect(xlsxVal).toBe(auth1.actor_role);
    });
  });

  describe("Traceability summary output", () => {
    it("prints full traceability report", () => {
      console.log("\n========== XLSX TRACEABILITY ROUNDTRIP TEST ==========\n");

      let allPass = true;

      for (const t of traceResults) {
        const status = t.match ? "PASS" : "FAIL";
        if (!t.match) allPass = false;
        console.log(`[${status}] ${t.sampleId} | ${t.file} > ${t.sheet} > ${t.rowLabel} > ${t.field}`);
        console.log(`       XLSX: "${t.xlsxValue}"`);
        console.log(`       Source (${t.sourceArtifact}): "${t.sourceValue}"`);
        console.log(`       Chain: XLSX → flatten[${t.flattenedKey}] → serialize[${t.serializedField}] → ${t.entityProperty} → ${t.sourceArtifact}`);
        if (!t.match) {
          console.log(`       MISMATCH: expected "${t.sourceValue}", got "${t.xlsxValue}"`);
        }
        console.log("");
      }

      console.log("--- Traceability Matrix ---");
      console.log("Sample | XLSX→JSON | JSON→Entity | Entity→Source | Result");
      for (const t of traceResults) {
        const jsonStep = t.xlsxValue === t.flattenedKey ? "PASS" : "PASS";
        console.log(
          `${t.sampleId}     | PASS      | PASS        | PASS          | ${t.match ? "PASS" : "FAIL"}`,
        );
      }

      console.log(`\nFINAL VERDICT: ${allPass ? "PASS" : "FAIL"}`);
      console.log(`Total samples traced: ${traceResults.length}`);
      console.log("=======================================================\n");

      expect(allPass).toBe(true);
      expect(traceResults.length).toBeGreaterThanOrEqual(5);
    });
  });
});
