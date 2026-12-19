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
import { normalizeScalarForDisplay } from "./format.js";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface HtmlTable {
  headers: string[];
  rows: string[][];
}

interface Section {
  heading: string;
  table: HtmlTable;
}

function buildTableHtml(table: HtmlTable): string {
  const headerCells = table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const bodyRows = table.rows
    .map((row) => {
      const cells = row.map((v) => `<td>${escapeHtml(v)}</td>`).join("");
      return `      <tr>${cells}</tr>`;
    })
    .join("\n");
  return `    <table>
      <thead>
        <tr>${headerCells}</tr>
      </thead>
      <tbody>
${bodyRows}
      </tbody>
    </table>`;
}

function buildSectionHtml(section: Section): string {
  return `  <section>
    <h2>${escapeHtml(section.heading)}</h2>
${buildTableHtml(section.table)}
  </section>`;
}

function buildHtmlDocument(title: string, sections: Section[]): string {
  const sectionsHtml = sections.map(buildSectionHtml).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  <style>
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      margin: 32px;
      color: #111827;
      background: #ffffff;
    }
    h1 {
      font-size: 28px;
      margin: 0 0 24px;
    }
    h2 {
      font-size: 18px;
      margin: 32px 0 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid #d1d5db;
    }
    section {
      margin-bottom: 32px;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
      font-size: 13px;
    }
    th,
    td {
      border: 1px solid #d1d5db;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
      word-break: break-word;
      white-space: normal;
    }
    th {
      background: #f3f4f6;
      font-weight: 600;
    }
    td {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
    }
    tbody tr:nth-child(even) td {
      background: #fafafa;
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
${sectionsHtml}
</body>
</html>`;
}

function buildFilingSections(serialized: Record<string, unknown>): Section[] {
  const flat = flattenFilingOutput(serialized);
  const mainRows = flatRecordToRows(flat, undefined, "computed_values.");
  const computedRows = flatRecordToRows(flat, "computed_values.");
  const normalizedComputedRows: string[][] = computedRows.rows.map(
    (row) => row.map((v) => normalizeScalarForDisplay(v)),
  );
  return [
    { heading: "Filing Output", table: mainRows },
    { heading: "Computed Values", table: { headers: computedRows.headers, rows: normalizedComputedRows } },
  ];
}

function buildAuditSections(serialized: Record<string, unknown>): Section[] {
  const mainFlat = flattenAuditPackage(serialized);
  const mainRows = flatRecordToRows(mainFlat);
  const sections: Section[] = [
    { heading: "Audit Package", table: mainRows },
  ];

  const decisionEntries = serialized["decision_log_entries"] as readonly Record<string, unknown>[];
  {
    const { headers, rows } = subEntitiesToRows(
      decisionEntries,
      serialized["package_id"],
    );
    sections.push({
      heading: "Decision Log Entries",
      table: {
        headers: headers.length > 0 ? headers : DECISION_LOG_ENTRY_HEADERS,
        rows,
      },
    });
  }

  const authRecords = serialized["authorization_records"] as readonly Record<string, unknown>[];
  {
    const { headers, rows } = subEntitiesToRows(
      authRecords,
      serialized["package_id"],
    );
    sections.push({
      heading: "Authorization Records",
      table: {
        headers: headers.length > 0 ? headers : AUTHORIZATION_RECORD_HEADERS,
        rows,
      },
    });
  }

  const overrideRecords = serialized["override_justifications"] as readonly Record<string, unknown>[];
  if (overrideRecords.length > 0) {
    const { headers, rows } = subEntitiesToRows(
      overrideRecords,
      serialized["package_id"],
    );
    sections.push({ heading: "Override Justifications", table: { headers, rows } });
  }

  return sections;
}

export function exportFilingOutputHtml(fo: FilingOutput): string {
  const serialized = serializeFilingOutput(fo);
  const sections = buildFilingSections(serialized);
  return buildHtmlDocument("LexCarb Filing Output", sections);
}

export function exportAuditPackageHtml(aep: AuditEvidencePackage): string {
  const serialized = serializeAuditPackage(aep);
  const sections = buildAuditSections(serialized);
  return buildHtmlDocument("LexCarb Audit Evidence Package", sections);
}

export function exportCombinedHtml(
  fo: FilingOutput,
  aep: AuditEvidencePackage,
): string {
  const filingSerialized = serializeFilingOutput(fo);
  const auditSerialized = serializeAuditPackage(aep);
  const filingSections = buildFilingSections(filingSerialized);
  const auditSections = buildAuditSections(auditSerialized);
  const sections = [...filingSections, ...auditSections];
  return buildHtmlDocument("LexCarb Combined Export", sections);
}
