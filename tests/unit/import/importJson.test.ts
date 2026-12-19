import { describe, it, expect } from "vitest";
import {
  importFilingOutputJson,
  importAuditEvidencePackageJson,
  importCombinedJson,
} from "../../../src/import/importJson.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";
import { OverrideJustificationRecord } from "../../../src/entities/OverrideJustificationRecord.js";
import {
  exportFilingOutputJson,
  exportAuditPackageJson,
  exportCombinedJson,
} from "../../../src/export/exportJson.js";

function makeFilingOutput(): FilingOutput {
  return new FilingOutput({
    filing_id: "FO-001" as `FO-${string}`,
    declaration_id: "PD-001",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    calculation_run_id: "CR-001",
    computed_values: { total_emissions: "1850.0000 kgCO2e" },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "a".repeat(64),
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeDecisionLogEntry(): DecisionLogEntry {
  return new DecisionLogEntry({
    log_id: "DLE-001" as `DLE-${string}`,
    actor_role: "Importer",
    action_type: "data_entry",
    action_description: "Entered supplier emissions data",
    justification_text: null,
    entity_reference_id: "EDR-001",
    entity_reference_type: "EmissionsDataRecord",
    timestamp: "2025-06-15T09:00:00Z",
  });
}

function makeAuthorizationRecord(): AuthorizationRecord {
  return new AuthorizationRecord({
    authorization_id: "AUTH-001" as `AUTH-${string}`,
    actor_role: "CFO",
    action_type: "sign_off",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:00:00Z",
  });
}

function makeOverrideJustificationRecord(): OverrideJustificationRecord {
  return new OverrideJustificationRecord({
    override_id: "OVR-001" as `OVR-${string}`,
    actor_role: "CFO",
    justification_text: "Proceeding with proxy data",
    target_entity_id: "FO-001",
    target_entity_type: "FilingOutput",
    timestamp: "2025-06-15T11:30:00Z",
  });
}

function makeAuditPackage(): AuditEvidencePackage {
  return new AuditEvidencePackage({
    package_id: "AEP-001" as `AEP-${string}`,
    filing_output_id: "FO-001",
    calculation_run_id: "CR-001",
    emissions_data_record_ids: ["EDR-001"],
    decision_log_entries: [makeDecisionLogEntry()],
    authorization_records: [makeAuthorizationRecord()],
    override_justifications: [makeOverrideJustificationRecord()],
    methodology_ids: ["METH-001"],
    assumption_ids: ["ASM-001"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "b".repeat(64),
  });
}

describe("importFilingOutputJson", () => {
  it("imports a valid FilingOutput JSON", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const result = importFilingOutputJson(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.filing_id).toBe("FO-001");
      expect(result.artifact.declaration_id).toBe("PD-001");
      expect(result.artifact.reporting_period_start).toBe("2025-01-01");
      expect(result.artifact.reporting_period_end).toBe("2025-12-31");
      expect(result.artifact.calculation_run_id).toBe("CR-001");
      expect(result.artifact.computed_values).toEqual({ total_emissions: "1850.0000 kgCO2e" });
      expect(result.artifact.eu_reference_dataset_id).toBe("EU-CBAM-Annex-I");
      expect(result.artifact.eu_reference_as_of_date).toBe("2025-01-01");
      expect(result.artifact.created_at).toBe("2025-06-15T12:00:00Z");
      expect(result.artifact.integrity_hash).toBe("a".repeat(64));
      expect(result.artifact.supersedes_record_id).toBeNull();
      expect(result.artifact.superseded_at).toBeNull();
    }
  });

  it("returns JSON_PARSE_ERROR for malformed JSON", () => {
    const result = importFilingOutputJson("not json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("JSON_PARSE_ERROR");
    }
  });

  it("returns INVALID_STRUCTURE for primitive JSON", () => {
    const result = importFilingOutputJson("42");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_STRUCTURE");
    }
  });

  it("returns INVALID_STRUCTURE for array JSON", () => {
    const result = importFilingOutputJson("[]");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_STRUCTURE");
    }
  });

  it("returns INVALID_STRUCTURE for null JSON", () => {
    const result = importFilingOutputJson("null");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_STRUCTURE");
    }
  });

  it("returns MISSING_REQUIRED_FIELD when filing_id is absent", () => {
    const obj = {
      declaration_id: "PD-001",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "CR-001",
      computed_values: {},
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "a".repeat(64),
      supersedes_record_id: null,
      superseded_at: null,
    };
    const result = importFilingOutputJson(JSON.stringify(obj));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("MISSING_REQUIRED_FIELD");
      expect(result.error.path).toBe("filing_id");
    }
  });

  it("ignores superfluous fields", () => {
    const fo = makeFilingOutput();
    const parsed = JSON.parse(exportFilingOutputJson(fo));
    parsed.extra_field = "should be ignored";
    parsed.another_unknown = 42;
    const result = importFilingOutputJson(JSON.stringify(parsed));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.filing_id).toBe("FO-001");
    }
  });

  it("accepts nonsensical computed_values", () => {
    const obj = {
      filing_id: "FO-001",
      declaration_id: "PD-001",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "CR-001",
      computed_values: { nonsense: "garbage", more_nonsense: "still garbage" },
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "deadbeef",
      supersedes_record_id: null,
      superseded_at: null,
    };
    const result = importFilingOutputJson(JSON.stringify(obj));
    expect(result.ok).toBe(true);
  });

  it("accepts stale integrity_hash", () => {
    const obj = {
      filing_id: "FO-001",
      declaration_id: "PD-001",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "CR-001",
      computed_values: { total_emissions: "1850.0000 kgCO2e" },
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "deadbeef",
      supersedes_record_id: null,
      superseded_at: null,
    };
    const result = importFilingOutputJson(JSON.stringify(obj));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.integrity_hash).toBe("deadbeef");
    }
  });

  it("accepts impossible dates", () => {
    const obj = {
      filing_id: "FO-001",
      declaration_id: "PD-001",
      reporting_period_start: "2099-01-01",
      reporting_period_end: "1900-01-01",
      calculation_run_id: "CR-001",
      computed_values: { total_emissions: "0" },
      eu_reference_dataset_id: "EU-CBAM-Annex-I",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "not-a-date",
      integrity_hash: "a".repeat(64),
      supersedes_record_id: null,
      superseded_at: null,
    };
    const result = importFilingOutputJson(JSON.stringify(obj));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.reporting_period_start).toBe("2099-01-01");
      expect(result.artifact.reporting_period_end).toBe("1900-01-01");
      expect(result.artifact.created_at).toBe("not-a-date");
    }
  });

  it("accepts non-standard IDs", () => {
    const obj = {
      filing_id: "not-an-fo-id",
      declaration_id: "not-a-declaration",
      reporting_period_start: "2025-01-01",
      reporting_period_end: "2025-12-31",
      calculation_run_id: "not-a-calc",
      computed_values: {},
      eu_reference_dataset_id: "not-a-dataset",
      eu_reference_as_of_date: "2025-01-01",
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "a".repeat(64),
      supersedes_record_id: null,
      superseded_at: null,
    };
    const result = importFilingOutputJson(JSON.stringify(obj));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.filing_id).toBe("not-an-fo-id");
    }
  });
});

describe("importAuditEvidencePackageJson", () => {
  it("imports a valid AuditEvidencePackage JSON with nested sub-entities", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const result = importAuditEvidencePackageJson(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.package_id).toBe("AEP-001");
      expect(result.artifact.filing_output_id).toBe("FO-001");
      expect(result.artifact.calculation_run_id).toBe("CR-001");
      expect(result.artifact.emissions_data_record_ids).toEqual(["EDR-001"]);
      expect(result.artifact.methodology_ids).toEqual(["METH-001"]);
      expect(result.artifact.assumption_ids).toEqual(["ASM-001"]);
      expect(result.artifact.created_at).toBe("2025-06-15T12:00:00Z");
      expect(result.artifact.integrity_hash).toBe("b".repeat(64));
      expect(result.artifact.decision_log_entries).toHaveLength(1);
      expect(result.artifact.decision_log_entries[0]!.log_id).toBe("DLE-001");
      expect(result.artifact.authorization_records).toHaveLength(1);
      expect(result.artifact.authorization_records[0]!.authorization_id).toBe("AUTH-001");
      expect(result.artifact.override_justifications).toHaveLength(1);
      expect(result.artifact.override_justifications[0]!.override_id).toBe("OVR-001");
    }
  });

  it("imports AuditEvidencePackage with empty sub-entity arrays", () => {
    const aep = new AuditEvidencePackage({
      package_id: "AEP-002" as `AEP-${string}`,
      filing_output_id: "FO-002",
      calculation_run_id: "CR-002",
      emissions_data_record_ids: [],
      decision_log_entries: [],
      authorization_records: [],
      override_justifications: [],
      methodology_ids: [],
      assumption_ids: [],
      created_at: "2025-06-15T12:00:00Z",
      integrity_hash: "c".repeat(64),
    });
    const json = exportAuditPackageJson(aep);
    const result = importAuditEvidencePackageJson(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.decision_log_entries).toEqual([]);
      expect(result.artifact.authorization_records).toEqual([]);
      expect(result.artifact.override_justifications).toEqual([]);
    }
  });

  it("returns MISSING_REQUIRED_FIELD when package_id is absent", () => {
    const aep = makeAuditPackage();
    const parsed = JSON.parse(exportAuditPackageJson(aep));
    delete parsed.package_id;
    const result = importAuditEvidencePackageJson(JSON.stringify(parsed));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("MISSING_REQUIRED_FIELD");
      expect(result.error.path).toBe("package_id");
    }
  });

  it("returns MISSING_REQUIRED_FIELD when nested decision_log_entries[0].log_id is absent", () => {
    const aep = makeAuditPackage();
    const parsed = JSON.parse(exportAuditPackageJson(aep));
    delete parsed.decision_log_entries[0].log_id;
    const result = importAuditEvidencePackageJson(JSON.stringify(parsed));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("MISSING_REQUIRED_FIELD");
      expect(result.error.path).toBe("decision_log_entries[0].log_id");
    }
  });

  it("returns INVALID_STRUCTURE when decision_log_entries is not an array", () => {
    const aep = makeAuditPackage();
    const parsed = JSON.parse(exportAuditPackageJson(aep));
    parsed.decision_log_entries = "not an array";
    const result = importAuditEvidencePackageJson(JSON.stringify(parsed));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_STRUCTURE");
    }
  });
});

describe("importCombinedJson", () => {
  it("imports a valid Combined JSON", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const json = exportCombinedJson(fo, aep);
    const result = importCombinedJson(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.artifact.filing_output.filing_id).toBe("FO-001");
      expect(result.artifact.audit_evidence_package.package_id).toBe("AEP-001");
    }
  });

  it("returns MISSING_REQUIRED_FIELD when filing_output is absent", () => {
    const obj = { audit_evidence_package: {} };
    const result = importCombinedJson(JSON.stringify(obj));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("MISSING_REQUIRED_FIELD");
      expect(result.error.path).toBe("filing_output");
    }
  });

  it("returns MISSING_REQUIRED_FIELD when audit_evidence_package is absent", () => {
    const obj = { filing_output: {} };
    const result = importCombinedJson(JSON.stringify(obj));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("MISSING_REQUIRED_FIELD");
      expect(result.error.path).toBe("audit_evidence_package");
    }
  });
});

describe("determinism", () => {
  it("produces identical artifacts from identical JSON", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const result1 = importFilingOutputJson(json);
    const result2 = importFilingOutputJson(json);
    expect(result1).toEqual(result2);
  });

  it("produces identical AEP artifacts from identical JSON", () => {
    const aep = makeAuditPackage();
    const json = exportAuditPackageJson(aep);
    const result1 = importAuditEvidencePackageJson(json);
    const result2 = importAuditEvidencePackageJson(json);
    expect(result1).toEqual(result2);
  });

  it("does not generate new timestamps on repeated import", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const r1 = importFilingOutputJson(json);
    const r2 = importFilingOutputJson(json);
    if (r1.ok && r2.ok) {
      expect(r1.artifact.created_at).toBe(r2.artifact.created_at);
      expect(r1.artifact.created_at).toBe("2025-06-15T12:00:00Z");
    }
  });

  it("does not generate new IDs on repeated import", () => {
    const fo = makeFilingOutput();
    const json = exportFilingOutputJson(fo);
    const r1 = importFilingOutputJson(json);
    const r2 = importFilingOutputJson(json);
    if (r1.ok && r2.ok) {
      expect(r1.artifact.filing_id).toBe(r2.artifact.filing_id);
      expect(r1.artifact.filing_id).toBe("FO-001");
    }
  });
});

describe("roundtrip", () => {
  it("FilingOutput roundtrip is byte-identical", () => {
    const fo = makeFilingOutput();
    const exported = exportFilingOutputJson(fo);
    const imported = importFilingOutputJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const reExported = exportFilingOutputJson(imported.artifact);
      expect(reExported).toBe(exported);
    }
  });

  it("AuditEvidencePackage roundtrip is byte-identical", () => {
    const aep = makeAuditPackage();
    const exported = exportAuditPackageJson(aep);
    const imported = importAuditEvidencePackageJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const reExported = exportAuditPackageJson(imported.artifact);
      expect(reExported).toBe(exported);
    }
  });

  it("Combined roundtrip is byte-identical", () => {
    const fo = makeFilingOutput();
    const aep = makeAuditPackage();
    const exported = exportCombinedJson(fo, aep);
    const imported = importCombinedJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const reExported = exportCombinedJson(imported.artifact.filing_output, imported.artifact.audit_evidence_package);
      expect(reExported).toBe(exported);
    }
  });
});

describe("prohibited language in error messages", () => {
  const prohibitedWords = [
    "compliance",
    "regulatory",
    "verified",
    "validated",
    "incorrect",
    "unreasonable",
    "inconsistent",
    "risk",
    "warning",
    "recommend",
    "should",
  ];

  it("error messages do not contain prohibited language", () => {
    const errorCases: string[] = [];

    const r1 = importFilingOutputJson("not json");
    if (!r1.ok) errorCases.push(r1.error.message);

    const r2 = importFilingOutputJson("42");
    if (!r2.ok) errorCases.push(r2.error.message);

    const r3 = importFilingOutputJson("null");
    if (!r3.ok) errorCases.push(r3.error.message);

    const r4 = importFilingOutputJson("[]");
    if (!r4.ok) errorCases.push(r4.error.message);

    const r5 = importFilingOutputJson("{}");
    if (!r5.ok) errorCases.push(r5.error.message);

    const r6 = importCombinedJson("{}");
    if (!r6.ok) errorCases.push(r6.error.message);

    for (const msg of errorCases) {
      const lower = msg.toLowerCase();
      for (const word of prohibitedWords) {
        expect(lower, `Error message "${msg}" contains prohibited word "${word}"`).not.toContain(word);
      }
    }
  });
});
