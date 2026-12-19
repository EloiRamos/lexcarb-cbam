import Papa from "papaparse";
import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import {
  serializeFilingOutput,
  serializeAuditPackage,
} from "./serialize.js";
import {
  flattenFilingOutput,
  flattenAuditPackage,
  flattenSubEntity,
} from "./flatten.js";
import { buildDeterministicZip } from "./exportZip.js";

export function exportFilingOutputCsv(fo: FilingOutput): string {
  const serialized = serializeFilingOutput(fo);
  const flat = flattenFilingOutput(serialized);
  const sortedKeys = Object.keys(flat).sort();
  const row: Record<string, string> = {};
  for (const key of sortedKeys) {
    row[key] = flat[key] ?? "";
  }
  return Papa.unparse([row], {
    columns: sortedKeys,
    header: true,
  });
}

export function exportAuditPackageCsv(
  aep: AuditEvidencePackage,
): Map<string, string> {
  const serialized = serializeAuditPackage(aep);
  const mainFlat = flattenAuditPackage(serialized);
  const mainKeys = Object.keys(mainFlat).sort();
  const mainRow: Record<string, string> = {};
  for (const key of mainKeys) {
    mainRow[key] = mainFlat[key] ?? "";
  }

  const files = new Map<string, string>();
  files.set("audit_evidence_package.csv", Papa.unparse([mainRow], {
    columns: mainKeys,
    header: true,
  }));

  const decisionEntries = serialized["decision_log_entries"] as readonly Record<string, unknown>[];
  if (decisionEntries.length > 0) {
    const rows = decisionEntries.map((entry) => {
      const flat = flattenSubEntity({ ...entry, package_id: serialized["package_id"] });
      const sorted = Object.keys(flat).sort();
      const row: Record<string, string> = {};
      for (const key of sorted) {
        row[key] = flat[key] ?? "";
      }
      return row;
    });
    const columns = Object.keys(rows[0]!).sort();
    files.set("decision_log_entries.csv", Papa.unparse(rows, {
      columns,
      header: true,
    }));
  }

  const authRecords = serialized["authorization_records"] as readonly Record<string, unknown>[];
  if (authRecords.length > 0) {
    const rows = authRecords.map((entry) => {
      const flat = flattenSubEntity({ ...entry, package_id: serialized["package_id"] });
      const sorted = Object.keys(flat).sort();
      const row: Record<string, string> = {};
      for (const key of sorted) {
        row[key] = flat[key] ?? "";
      }
      return row;
    });
    const columns = Object.keys(rows[0]!).sort();
    files.set("authorization_records.csv", Papa.unparse(rows, {
      columns,
      header: true,
    }));
  }

  const overrideRecords = serialized["override_justifications"] as readonly Record<string, unknown>[];
  if (overrideRecords.length > 0) {
    const rows = overrideRecords.map((entry) => {
      const flat = flattenSubEntity({ ...entry, package_id: serialized["package_id"] });
      const sorted = Object.keys(flat).sort();
      const row: Record<string, string> = {};
      for (const key of sorted) {
        row[key] = flat[key] ?? "";
      }
      return row;
    });
    const columns = Object.keys(rows[0]!).sort();
    files.set("override_justifications.csv", Papa.unparse(rows, {
      columns,
      header: true,
    }));
  }

  return files;
}

export function exportCombinedCsvZip(
  fo: FilingOutput,
  aep: AuditEvidencePackage,
): Uint8Array {
  const allFiles = new Map<string, string>();

  allFiles.set("filing_output.csv", exportFilingOutputCsv(fo));

  const auditFiles = exportAuditPackageCsv(aep);
  const sortedAuditKeys = Array.from(auditFiles.keys()).sort();
  for (const key of sortedAuditKeys) {
    allFiles.set(key, auditFiles.get(key)!);
  }

  return buildDeterministicZip(allFiles);
}
