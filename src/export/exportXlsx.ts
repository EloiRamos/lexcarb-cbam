import * as XLSX from "xlsx";
import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import {
  serializeFilingOutput,
  serializeAuditPackage,
} from "./serialize.js";
import {
  flattenFilingOutput,
  flattenAuditPackage,
  flatRecordToRows,
  subEntitiesToRows,
  DECISION_LOG_ENTRY_HEADERS,
  AUTHORIZATION_RECORD_HEADERS,
} from "./flatten.js";

function buildSheet(headers: string[], rows: string[][]): XLSX.WorkSheet {
  const aoa: (string | XLSX.CellObject)[][] = [headers];
  for (const row of rows) {
    const cellRow: XLSX.CellObject[] = row.map((v) => ({
      t: "s" as const,
      v: v,
    }));
    aoa.push(cellRow);
  }
  const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(aoa);
  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (cell && cell.t === "n") {
        cell.t = "s";
        cell.v = String(cell.v);
        delete cell.w;
      }
    }
  }
  delete ws["!ref"];
  const lastCol = XLSX.utils.encode_col(headers.length - 1);
  const lastRow = rows.length;
  ws["!ref"] = `A1:${lastCol}${lastRow + 1}`;
  return ws;
}

function writeWorkbook(wb: XLSX.WorkBook): Uint8Array {
  wb.Props = {};
  (wb as any).WBProps = {};
  const raw = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Uint8Array(raw as ArrayBuffer);
}

function assertNoFormulas(ws: XLSX.WorkSheet): void {
  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (cell && "f" in cell) {
        throw new Error(`Formula found in cell ${addr}`);
      }
    }
  }
}

export function exportFilingOutputXlsx(fo: FilingOutput): Uint8Array {
  const serialized = serializeFilingOutput(fo);
  const flat = flattenFilingOutput(serialized);

  const mainRows = flatRecordToRows(flat, undefined, "computed_values.");
  const computedRows = flatRecordToRows(flat, "computed_values.");

  const wsFiling = buildSheet(mainRows.headers, mainRows.rows);
  const wsComputed = buildSheet(computedRows.headers, computedRows.rows);

  assertNoFormulas(wsFiling);
  assertNoFormulas(wsComputed);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsFiling, "Filing Output");
  XLSX.utils.book_append_sheet(wb, wsComputed, "Computed Values");

  return writeWorkbook(wb);
}

export function exportAuditPackageXlsx(
  aep: AuditEvidencePackage,
): Uint8Array {
  const serialized = serializeAuditPackage(aep);
  const mainFlat = flattenAuditPackage(serialized);
  const mainRows = flatRecordToRows(mainFlat);
  const wsMain = buildSheet(mainRows.headers, mainRows.rows);
  assertNoFormulas(wsMain);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsMain, "Audit Package");

  const decisionEntries = serialized["decision_log_entries"] as readonly Record<string, unknown>[];
  {
    const { headers, rows } = subEntitiesToRows(
      decisionEntries,
      serialized["package_id"],
    );
    const ws = buildSheet(
      headers.length > 0 ? headers : DECISION_LOG_ENTRY_HEADERS,
      rows,
    );
    assertNoFormulas(ws);
    XLSX.utils.book_append_sheet(wb, ws, "Decision Log Entries");
  }

  const authRecords = serialized["authorization_records"] as readonly Record<string, unknown>[];
  {
    const { headers, rows } = subEntitiesToRows(
      authRecords,
      serialized["package_id"],
    );
    const ws = buildSheet(
      headers.length > 0 ? headers : AUTHORIZATION_RECORD_HEADERS,
      rows,
    );
    assertNoFormulas(ws);
    XLSX.utils.book_append_sheet(wb, ws, "Authorization Records");
  }

  const overrideRecords = serialized["override_justifications"] as readonly Record<string, unknown>[];
  if (overrideRecords.length > 0) {
    const { headers, rows } = subEntitiesToRows(
      overrideRecords,
      serialized["package_id"],
    );
    const ws = buildSheet(headers, rows);
    assertNoFormulas(ws);
    XLSX.utils.book_append_sheet(wb, ws, "Override Justifications");
  }

  return writeWorkbook(wb);
}

export function exportCombinedXlsx(
  fo: FilingOutput,
  aep: AuditEvidencePackage,
): Uint8Array {
  const filingSerialized = serializeFilingOutput(fo);
  const filingFlat = flattenFilingOutput(filingSerialized);

  const mainRows = flatRecordToRows(filingFlat, undefined, "computed_values.");
  const computedRows = flatRecordToRows(filingFlat, "computed_values.");

  const wsFiling = buildSheet(mainRows.headers, mainRows.rows);
  const wsComputed = buildSheet(computedRows.headers, computedRows.rows);
  assertNoFormulas(wsFiling);
  assertNoFormulas(wsComputed);

  const auditSerialized = serializeAuditPackage(aep);
  const auditFlat = flattenAuditPackage(auditSerialized);
  const auditMainRows = flatRecordToRows(auditFlat);
  const wsAuditMain = buildSheet(auditMainRows.headers, auditMainRows.rows);
  assertNoFormulas(wsAuditMain);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsFiling, "Filing Output");
  XLSX.utils.book_append_sheet(wb, wsComputed, "Computed Values");
  XLSX.utils.book_append_sheet(wb, wsAuditMain, "Audit Package");

  const decisionEntries = auditSerialized["decision_log_entries"] as readonly Record<string, unknown>[];
  {
    const { headers, rows } = subEntitiesToRows(
      decisionEntries,
      auditSerialized["package_id"],
    );
    const ws = buildSheet(
      headers.length > 0 ? headers : DECISION_LOG_ENTRY_HEADERS,
      rows,
    );
    assertNoFormulas(ws);
    XLSX.utils.book_append_sheet(wb, ws, "Decision Log Entries");
  }

  const authRecords = auditSerialized["authorization_records"] as readonly Record<string, unknown>[];
  {
    const { headers, rows } = subEntitiesToRows(
      authRecords,
      auditSerialized["package_id"],
    );
    const ws = buildSheet(
      headers.length > 0 ? headers : AUTHORIZATION_RECORD_HEADERS,
      rows,
    );
    assertNoFormulas(ws);
    XLSX.utils.book_append_sheet(wb, ws, "Authorization Records");
  }

  const overrideRecords = auditSerialized["override_justifications"] as readonly Record<string, unknown>[];
  if (overrideRecords.length > 0) {
    const { headers, rows } = subEntitiesToRows(
      overrideRecords,
      auditSerialized["package_id"],
    );
    const ws = buildSheet(headers, rows);
    assertNoFormulas(ws);
    XLSX.utils.book_append_sheet(wb, ws, "Override Justifications");
  }

  return writeWorkbook(wb);
}
