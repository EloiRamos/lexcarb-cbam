import { describe, it, expect, beforeAll } from "vitest";
import * as XLSX from "xlsx";
import * as fs from "fs";
import * as path from "path";
import {
  exportFilingOutputXlsx,
  exportAuditPackageXlsx,
  exportCombinedXlsx,
} from "../../../src/export/exportXlsx.js";
import { FilingOutput } from "../../../src/entities/FilingOutput.js";
import { AuditEvidencePackage } from "../../../src/entities/AuditEvidencePackage.js";
import { DecisionLogEntry } from "../../../src/entities/DecisionLogEntry.js";
import { AuthorizationRecord } from "../../../src/entities/AuthorizationRecord.js";
import { OverrideJustificationRecord } from "../../../src/entities/OverrideJustificationRecord.js";

const RUN_COUNT = 3;
const OUT_DIR = "/tmp/xlsx_determinism_test";

function makeFixedFilingOutput(): FilingOutput {
  return new FilingOutput({
    filing_id: "FO-DET-001" as `FO-${string}`,
    declaration_id: "PD-DET-001",
    reporting_period_start: "2025-01-01",
    reporting_period_end: "2025-12-31",
    calculation_run_id: "CR-DET-001",
    computed_values: {
      total_emissions: "1850.0000 kgCO2e",
      net_imports: "12500.0000 EUR",
      embedded_emissions: "925.0000 kgCO2e",
      adjustment_factor: "1.0000",
    },
    eu_reference_dataset_id: "EU-CBAM-Annex-I",
    eu_reference_as_of_date: "2025-01-01",
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "a".repeat(64),
    supersedes_record_id: null,
    superseded_at: null,
  });
}

function makeFixedAuditPackage(): AuditEvidencePackage {
  return new AuditEvidencePackage({
    package_id: "AEP-DET-001" as `AEP-${string}`,
    filing_output_id: "FO-DET-001",
    calculation_run_id: "CR-DET-001",
    emissions_data_record_ids: ["EDR-DET-001", "EDR-DET-002"],
    decision_log_entries: [
      new DecisionLogEntry({
        log_id: "DLE-DET-001" as `DLE-${string}`,
        actor_role: "Importer",
        action_type: "data_entry",
        action_description: "Entered supplier emissions data for Q1",
        justification_text: null,
        entity_reference_id: "EDR-DET-001",
        entity_reference_type: "EmissionsDataRecord",
        timestamp: "2025-06-15T09:00:00Z",
      }),
      new DecisionLogEntry({
        log_id: "DLE-DET-002" as `DLE-${string}`,
        actor_role: "Engineer",
        action_type: "review",
        action_description: "Reviewed emissions calculation methodology",
        justification_text: "Verified against EU CBAM transitional methodology",
        entity_reference_id: "CR-DET-001",
        entity_reference_type: "CalculationRun",
        timestamp: "2025-06-15T10:00:00Z",
      }),
    ],
    authorization_records: [
      new AuthorizationRecord({
        authorization_id: "AUTH-DET-001" as `AUTH-${string}`,
        actor_role: "CFO",
        action_type: "sign_off",
        target_entity_id: "FO-DET-001",
        target_entity_type: "FilingOutput",
        timestamp: "2025-06-15T11:00:00Z",
      }),
    ],
    override_justifications: [
      new OverrideJustificationRecord({
        override_id: "OVR-DET-001" as `OVR-${string}`,
        actor_role: "Engineer",
        justification_text:
          "Data corrected per supplier revision notice REF-2025-042",
        target_entity_id: "EDR-DET-002",
        target_entity_type: "EmissionsDataRecord",
        timestamp: "2025-06-15T10:30:00Z",
      }),
    ],
    methodology_ids: ["METH-DET-001"],
    assumption_ids: ["ASM-DET-001", "ASM-DET-002"],
    created_at: "2025-06-15T12:00:00Z",
    integrity_hash: "b".repeat(64),
  });
}

interface CanonicalSheet {
  sheet_name: string;
  headers: string[];
  rows: string[][];
}

interface CanonicalWorkbook {
  sheets: CanonicalSheet[];
}

function normalizeWorkbook(buf: Uint8Array): CanonicalWorkbook {
  const wb = XLSX.read(buf, { type: "array" });
  const sheets: CanonicalSheet[] = wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    if (!ws || !ws["!ref"]) {
      return { sheet_name: name, headers: [], rows: [] };
    }
    const range = XLSX.utils.decode_range(ws["!ref"]);
    const headers: string[] = [];
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r: range.s.r, c });
      const cell = ws[addr];
      headers.push(cell ? String(cell.v) : "");
    }
    const rows: string[][] = [];
    for (let r = range.s.r + 1; r <= range.e.r; r++) {
      const row: string[] = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr];
        row.push(cell ? String(cell.v) : "");
      }
      rows.push(row);
    }
    return { sheet_name: name, headers, rows };
  });
  return { sheets };
}

interface ComparisonResult {
  label: string;
  pass: boolean;
  diffs: string[];
}

function compareWorkbooks(
  a: CanonicalWorkbook,
  b: CanonicalWorkbook,
  label: string,
): ComparisonResult {
  const diffs: string[] = [];

  if (a.sheets.length !== b.sheets.length) {
    diffs.push(
      `Sheet count: RunA=${a.sheets.length}, RunB=${b.sheets.length}`,
    );
  }

  const sheetCount = Math.min(a.sheets.length, b.sheets.length);
  for (let i = 0; i < sheetCount; i++) {
    const sa = a.sheets[i];
    const sb = b.sheets[i];

    if (sa.sheet_name !== sb.sheet_name) {
      diffs.push(
        `Sheet[${i}] name: "${sa.sheet_name}" vs "${sb.sheet_name}"`,
      );
      continue;
    }

    if (JSON.stringify(sa.headers) !== JSON.stringify(sb.headers)) {
      diffs.push(
        `Sheet "${sa.sheet_name}" headers differ: ${JSON.stringify(sa.headers)} vs ${JSON.stringify(sb.headers)}`,
      );
    }

    if (sa.rows.length !== sb.rows.length) {
      diffs.push(
        `Sheet "${sa.sheet_name}" row count: ${sa.rows.length} vs ${sb.rows.length}`,
      );
    }

    const rowCount = Math.min(sa.rows.length, sb.rows.length);
    for (let r = 0; r < rowCount; r++) {
      const colCount = Math.min(sa.rows[r].length, sb.rows[r].length);
      for (let c = 0; c < colCount; c++) {
        if (sa.rows[r][c] !== sb.rows[r][c]) {
          const header = sa.headers[c] ?? `col${c}`;
          diffs.push(
            `Sheet "${sa.sheet_name}" Row ${r + 1} Column "${header}": "${sa.rows[r][c]}" vs "${sb.rows[r][c]}"`,
          );
        }
      }
    }
  }

  return { label, pass: diffs.length === 0, diffs };
}

type RunPair = [number, number];
const PAIRS: RunPair[] = [
  [0, 1],
  [1, 2],
  [0, 2],
];

function comparePairwise(
  runs: CanonicalWorkbook[],
  artifactName: string,
): ComparisonResult[] {
  return PAIRS.map(([i, j]) =>
    compareWorkbooks(runs[i], runs[j], `${artifactName} Run${i + 1} vs Run${j + 1}`),
  );
}

describe("XLSX Determinism Stress Test", () => {
  const fo = makeFixedFilingOutput();
  const aep = makeFixedAuditPackage();

  let filingRuns: CanonicalWorkbook[];
  let auditRuns: CanonicalWorkbook[];
  let combinedRuns: CanonicalWorkbook[];

  beforeAll(() => {
    filingRuns = [];
    auditRuns = [];
    combinedRuns = [];

    for (let i = 0; i < RUN_COUNT; i++) {
      const filingBuf = exportFilingOutputXlsx(fo);
      const auditBuf = exportAuditPackageXlsx(aep);
      const combinedBuf = exportCombinedXlsx(fo, aep);

      filingRuns.push(normalizeWorkbook(filingBuf));
      auditRuns.push(normalizeWorkbook(auditBuf));
      combinedRuns.push(normalizeWorkbook(combinedBuf));

      const runDir = path.join(OUT_DIR, `run${i + 1}`);
      fs.mkdirSync(runDir, { recursive: true });
      fs.writeFileSync(path.join(runDir, "filing_output.xlsx"), filingBuf);
      fs.writeFileSync(
        path.join(runDir, "audit_evidence_package.xlsx"),
        auditBuf,
      );
      fs.writeFileSync(path.join(runDir, "lexcarb_combined.xlsx"), combinedBuf);
    }
  });

  describe("Filing XLSX determinism", () => {
    it("Run1 vs Run2: PASS", () => {
      const r = compareWorkbooks(filingRuns[0], filingRuns[1], "Filing Run1 vs Run2");
      expect(r.pass).toBe(true);
    });
    it("Run2 vs Run3: PASS", () => {
      const r = compareWorkbooks(filingRuns[1], filingRuns[2], "Filing Run2 vs Run3");
      expect(r.pass).toBe(true);
    });
    it("Run1 vs Run3: PASS", () => {
      const r = compareWorkbooks(filingRuns[0], filingRuns[2], "Filing Run1 vs Run3");
      expect(r.pass).toBe(true);
    });
  });

  describe("Audit XLSX determinism", () => {
    it("Run1 vs Run2: PASS", () => {
      const r = compareWorkbooks(auditRuns[0], auditRuns[1], "Audit Run1 vs Run2");
      expect(r.pass).toBe(true);
    });
    it("Run2 vs Run3: PASS", () => {
      const r = compareWorkbooks(auditRuns[1], auditRuns[2], "Audit Run2 vs Run3");
      expect(r.pass).toBe(true);
    });
    it("Run1 vs Run3: PASS", () => {
      const r = compareWorkbooks(auditRuns[0], auditRuns[2], "Audit Run1 vs Run3");
      expect(r.pass).toBe(true);
    });
  });

  describe("Combined XLSX determinism", () => {
    it("Run1 vs Run2: PASS", () => {
      const r = compareWorkbooks(combinedRuns[0], combinedRuns[1], "Combined Run1 vs Run2");
      expect(r.pass).toBe(true);
    });
    it("Run2 vs Run3: PASS", () => {
      const r = compareWorkbooks(combinedRuns[1], combinedRuns[2], "Combined Run2 vs Run3");
      expect(r.pass).toBe(true);
    });
    it("Run1 vs Run3: PASS", () => {
      const r = compareWorkbooks(combinedRuns[0], combinedRuns[2], "Combined Run1 vs Run3");
      expect(r.pass).toBe(true);
    });
  });

  describe("Determinism summary output", () => {
    it("prints full comparison report", () => {
      const artifacts: [string, CanonicalWorkbook[]][] = [
        ["Filing XLSX", filingRuns],
        ["Audit XLSX", auditRuns],
        ["Combined XLSX", combinedRuns],
      ];

      console.log("\n========== XLSX DETERMINISM STRESS TEST ==========\n");

      let allPass = true;

      for (const [name, runs] of artifacts) {
        console.log(`--- ${name} ---`);
        const results = comparePairwise(runs, name);
        for (const r of results) {
          console.log(`  ${r.label}: ${r.pass ? "PASS" : "FAIL"}`);
          if (!r.pass) {
            allPass = false;
            for (const d of r.diffs) {
              console.log(`    DIFF: ${d}`);
            }
          }
        }
        console.log("");
      }

      console.log(`FINAL VERDICT: ${allPass ? "PASS" : "FAIL"}`);
      console.log("===================================================\n");

      expect(allPass).toBe(true);
    });
  });
});
