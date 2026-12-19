import { jsPDF } from "jspdf";
import type { FilingOutput } from "../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../entities/AuditEvidencePackage.js";
import {
  serializeFilingOutput,
  serializeAuditPackage,
} from "./serialize.js";

const MARGIN = 20;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const USABLE_WIDTH = PAGE_WIDTH - MARGIN * 2;
const FONT_SIZE_TITLE = 16;
const FONT_SIZE_SECTION = 11;
const FONT_SIZE_HEADER = 10;
const FONT_SIZE_BODY = 9;
const FONT_SIZE_TABLE = 7;
const LINE_HEIGHT_BODY = 5;
const LINE_HEIGHT_TABLE = 4;
const LABEL_COL_WIDTH = 55;
const TITLE_AFTER_GAP = 8;
const SECTION_GAP = 8;
const CELL_PAD = 2.5;
const ROW_PAD = 1;
const MIN_COL_WIDTH = 25;
const HEADER_BG_R = 220;
const HEADER_BG_G = 220;
const HEADER_BG_B = 230;
const ALT_ROW_R = 245;
const ALT_ROW_G = 245;
const ALT_ROW_B = 248;
const GRID_R = 210;
const GRID_G = 210;
const GRID_B = 215;

type ScalarField = {
  readonly key: string;
  readonly value: string;
};

import { normalizeScalarForDisplay } from "./format.js";

function createDoc(): jsPDF {
  const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
  doc.setCreationDate("D:20250101000000+00'00'");
  doc.setFileId("4C4558434152422D5044462D56303039");
  return doc;
}

function toDocOutput(doc: jsPDF): Uint8Array {
  const ab = doc.output("arraybuffer");
  return new Uint8Array(ab);
}

function needsNewPage(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE_HEIGHT - MARGIN) {
    doc.addPage();
    return MARGIN;
  }
  return y;
}

function setGridColor(doc: jsPDF): void {
  doc.setDrawColor(GRID_R, GRID_G, GRID_B);
  doc.setLineWidth(0.15);
}

function drawVerticalGrid(
  doc: jsPDF,
  colXPositions: number[],
  yTop: number,
  yBottom: number,
): void {
  setGridColor(doc);
  for (let i = 1; i < colXPositions.length; i++) {
    const x = colXPositions[i]!;
    doc.line(x, yTop, x, yBottom);
  }
}

function computeColXPositions(colWidths: number[]): number[] {
  const positions: number[] = [MARGIN];
  let x = MARGIN;
  for (const w of colWidths) {
    x += w;
    positions.push(x);
  }
  return positions;
}

function formatColHeader(name: string): string {
  return name.replace(/_/g, " ");
}

function wrapTextSafe(
  doc: jsPDF,
  text: string,
  maxWidth: number,
): string[] {
  if (!text || maxWidth <= 0) return [text || ""];
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? current + " " + word : word;
    const width = doc.getTextWidth(test);
    if (width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = "";
      }
      if (doc.getTextWidth(word) > maxWidth) {
        if (current) lines.push(current);
        lines.push(word);
        current = "";
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  if (lines.length === 0) lines.push("");
  return lines;
}

function longestTokenWidth(doc: jsPDF, text: string): number {
  if (!text) return 0;
  const tokens = text.split(/\s+/);
  let maxW = 0;
  for (const t of tokens) {
    const w = doc.getTextWidth(t);
    if (w > maxW) maxW = w;
  }
  return maxW;
}

function longestTokenWidthMany(doc: jsPDF, values: string[]): number {
  let max = 0;
  for (const v of values) {
    if (!v) continue;
    const tokens = v.split(/\s+/);
    for (const t of tokens) {
      const w = doc.getTextWidth(t);
      if (w > max) max = w;
    }
  }
  return max;
}

function writeSection(doc: jsPDF, title: string, y: number): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(FONT_SIZE_TITLE);
  doc.text(title, MARGIN, y);
  y += 2;
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += TITLE_AFTER_GAP;
  return y;
}

function renderTableHeader(
  doc: jsPDF,
  displayHeaders: readonly string[],
  colWidths: number[],
  colXPositions: number[],
  y: number,
): { yAfter: number; headerHeight: number } {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(FONT_SIZE_HEADER);

  const headerLines: string[][] = [];
  let headerMaxLines = 1;
  for (let c = 0; c < displayHeaders.length; c++) {
    const textWidth = colWidths[c]! - CELL_PAD * 2;
    const display = displayHeaders[c]!;
    const lines = wrapTextSafe(doc, display, textWidth);
    headerLines.push(lines);
    if (lines.length > headerMaxLines) headerMaxLines = lines.length;
  }

  const headerHeight = headerMaxLines * LINE_HEIGHT_TABLE + ROW_PAD * 2;
  const yTop = y - LINE_HEIGHT_TABLE;

  doc.setFillColor(HEADER_BG_R, HEADER_BG_G, HEADER_BG_B);
  doc.rect(MARGIN, yTop, USABLE_WIDTH, headerHeight, "F");

  setGridColor(doc);
  doc.line(
    MARGIN,
    yTop + headerHeight,
    MARGIN + USABLE_WIDTH,
    yTop + headerHeight,
  );
  drawVerticalGrid(doc, colXPositions, yTop, yTop + headerHeight);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(FONT_SIZE_HEADER);
  for (let c = 0; c < displayHeaders.length; c++) {
    let lineY = y;
    for (const line of headerLines[c]!) {
      doc.text(line, colXPositions[c]! + CELL_PAD, lineY);
      lineY += LINE_HEIGHT_TABLE;
    }
  }

  return { yAfter: yTop + headerHeight + LINE_HEIGHT_TABLE, headerHeight };
}

function computeScalarTableColWidths(
  doc: jsPDF,
  keys: string[],
  values: string[],
  keyFont: string,
  valueFont: string,
): number[] {
  doc.setFontSize(FONT_SIZE_TABLE);

  let maxKeyWidth = 0;
  doc.setFont(keyFont, "normal");
  for (const k of keys) {
    const tokenW = longestTokenWidth(doc, k);
    const fullW = doc.getTextWidth(k) + CELL_PAD * 2;
    const w = Math.max(tokenW + CELL_PAD * 2, fullW);
    if (w > maxKeyWidth) maxKeyWidth = w;
  }
  doc.setFont(keyFont, "bold");
  const headerKeyW = doc.getTextWidth("Label") + CELL_PAD * 2 + 6;
  maxKeyWidth = Math.max(maxKeyWidth, headerKeyW);

  let maxValueWidth = 0;
  doc.setFont(valueFont, "normal");
  for (const v of values) {
    const tokenW = longestTokenWidth(doc, v);
    const fullW = doc.getTextWidth(v) + CELL_PAD * 2;
    const w = Math.max(tokenW + CELL_PAD * 2, fullW);
    if (w > maxValueWidth) maxValueWidth = w;
  }
  doc.setFont(valueFont, "bold");
  const headerValW = doc.getTextWidth("Value") + CELL_PAD * 2 + 6;
  maxValueWidth = Math.max(maxValueWidth, headerValW);

  maxKeyWidth = Math.max(maxKeyWidth, MIN_COL_WIDTH);
  maxValueWidth = Math.max(maxValueWidth, MIN_COL_WIDTH);

  const totalNatural = maxKeyWidth + maxValueWidth;
  if (totalNatural <= USABLE_WIDTH) {
    const extra = USABLE_WIDTH - totalNatural;
    return [maxKeyWidth + extra * 0.3, maxValueWidth + extra * 0.7];
  }

  const totalMin = maxKeyWidth + maxValueWidth;
  if (totalMin > USABLE_WIDTH) {
    return [
      (maxKeyWidth / totalMin) * USABLE_WIDTH,
      (maxValueWidth / totalMin) * USABLE_WIDTH,
    ];
  }
  return [maxKeyWidth, maxValueWidth];
}

const COL_GAP = 4;

function writeScalarTable(
  doc: jsPDF,
  fields: ScalarField[],
  y: number,
): number {
  if (fields.length === 0) return y;

  const keys = fields.map((f) => f.key);
  const values = fields.map((f) => f.value);
  const colWidths = computeScalarTableColWidths(
    doc,
    keys,
    values,
    "helvetica",
    "courier",
  );
  const gapAdjustedX: number[] = [
    MARGIN,
    MARGIN + colWidths[0]! + COL_GAP,
    MARGIN + colWidths[0]! + COL_GAP + colWidths[1]!,
  ];
  const tableTotalWidth = colWidths[0]! + COL_GAP + colWidths[1]!;
  const headers = ["Label", "Value"];

  y = needsNewPage(doc, y, LINE_HEIGHT_TABLE * 4);
  const hdr = renderTableHeader(doc, headers, colWidths, gapAdjustedX, y);
  y = hdr.yAfter;

  for (let r = 0; r < fields.length; r++) {
    const field = fields[r]!;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(FONT_SIZE_TABLE);
    const labelWidth = colWidths[0]! - CELL_PAD * 2;
    const keyLines = wrapTextSafe(doc, field.key, labelWidth);

    doc.setFont("courier", "normal");
    doc.setFontSize(FONT_SIZE_TABLE);
    const valueWidth = colWidths[1]! - CELL_PAD * 2;
    const valLines = wrapTextSafe(doc, field.value, valueWidth);

    const maxLines = Math.max(keyLines.length, valLines.length);
    const rowHeight = maxLines * LINE_HEIGHT_TABLE + ROW_PAD * 2;

    y = needsNewPage(doc, y, rowHeight + hdr.headerHeight);

    if (y <= MARGIN + hdr.headerHeight + LINE_HEIGHT_TABLE) {
      const hdr2 = renderTableHeader(
        doc,
        headers,
        colWidths,
        gapAdjustedX,
        y,
      );
      y = hdr2.yAfter;
    }

    const yTop = y - LINE_HEIGHT_TABLE;

    if (r % 2 === 1) {
      doc.setFillColor(ALT_ROW_R, ALT_ROW_G, ALT_ROW_B);
      doc.rect(MARGIN, yTop, tableTotalWidth, rowHeight, "F");
    }

    setGridColor(doc);
    doc.line(
      MARGIN,
      yTop + rowHeight,
      MARGIN + tableTotalWidth,
      yTop + rowHeight,
    );
    drawVerticalGrid(doc, gapAdjustedX, yTop, yTop + rowHeight);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(FONT_SIZE_TABLE);
    let keyLineY = y;
    for (const line of keyLines) {
      doc.text(line, gapAdjustedX[0]! + CELL_PAD, keyLineY);
      keyLineY += LINE_HEIGHT_TABLE;
    }

    doc.setFont("courier", "normal");
    doc.setFontSize(FONT_SIZE_TABLE);
    let valLineY = y;
    for (const line of valLines) {
      doc.text(line, gapAdjustedX[1]! + CELL_PAD, valLineY);
      valLineY += LINE_HEIGHT_TABLE;
    }

    y = yTop + rowHeight + LINE_HEIGHT_TABLE;
  }

  return y + SECTION_GAP;
}

function writeComputedValuesTable(
  doc: jsPDF,
  fields: ScalarField[],
  y: number,
): number {
  if (fields.length === 0) return y;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(FONT_SIZE_SECTION);
  y = needsNewPage(doc, y, LINE_HEIGHT_BODY * 2 + LINE_HEIGHT_TABLE * 3);
  doc.text("computed_values", MARGIN, y);
  y += LINE_HEIGHT_BODY + ROW_PAD;

  const keys = fields.map((f) => f.key);
  const values = fields.map((f) => f.value);
  const colWidths = computeScalarTableColWidths(
    doc,
    keys,
    values,
    "courier",
    "courier",
  );
  const colXPositions = computeColXPositions(colWidths);
  const headers = ["Metric", "Value"];

  y = needsNewPage(doc, y, LINE_HEIGHT_TABLE * 4);
  const hdr = renderTableHeader(doc, headers, colWidths, colXPositions, y);
  y = hdr.yAfter;

  for (let r = 0; r < fields.length; r++) {
    const field = fields[r]!;

    doc.setFont("courier", "normal");
    doc.setFontSize(FONT_SIZE_TABLE);
    const metricWidth = colWidths[0]! - CELL_PAD * 2;
    const valueWidth = colWidths[1]! - CELL_PAD * 2;
    const keyLines = wrapTextSafe(doc, field.key, metricWidth);
    const valLines = wrapTextSafe(doc, field.value, valueWidth);

    const maxLines = Math.max(keyLines.length, valLines.length);
    const rowHeight = maxLines * LINE_HEIGHT_TABLE + ROW_PAD * 2;

    y = needsNewPage(doc, y, rowHeight + hdr.headerHeight);

    if (y <= MARGIN + hdr.headerHeight + LINE_HEIGHT_TABLE) {
      const hdr2 = renderTableHeader(
        doc,
        headers,
        colWidths,
        colXPositions,
        y,
      );
      y = hdr2.yAfter;
    }

    const yTop = y - LINE_HEIGHT_TABLE;

    if (r % 2 === 1) {
      doc.setFillColor(ALT_ROW_R, ALT_ROW_G, ALT_ROW_B);
      doc.rect(MARGIN, yTop, USABLE_WIDTH, rowHeight, "F");
    }

    setGridColor(doc);
    doc.line(
      MARGIN,
      yTop + rowHeight,
      MARGIN + USABLE_WIDTH,
      yTop + rowHeight,
    );
    drawVerticalGrid(doc, colXPositions, yTop, yTop + rowHeight);

    doc.setFont("courier", "normal");
    doc.setFontSize(FONT_SIZE_TABLE);
    let keyLineY = y;
    for (const line of keyLines) {
      doc.text(line, colXPositions[0]! + CELL_PAD, keyLineY);
      keyLineY += LINE_HEIGHT_TABLE;
    }
    let valLineY = y;
    for (const line of valLines) {
      doc.text(line, colXPositions[1]! + CELL_PAD, valLineY);
      valLineY += LINE_HEIGHT_TABLE;
    }

    y = yTop + rowHeight + LINE_HEIGHT_TABLE;
  }

  return y + SECTION_GAP;
}

function computeRecordBlockColWidths(
  doc: jsPDF,
  rows: readonly Record<string, string>[],
): number[] {
  let maxKeyWidth = 0;
  let maxValueWidth = 0;

  doc.setFontSize(FONT_SIZE_TABLE);
  doc.setFont("courier", "normal");

  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      const tokenKW = longestTokenWidth(doc, key);
      const fullKW = doc.getTextWidth(key) + CELL_PAD * 2;
      const kw = Math.max(tokenKW + CELL_PAD * 2, fullKW);
      if (kw > maxKeyWidth) maxKeyWidth = kw;

      if (value) {
        const tokenVW = longestTokenWidth(doc, value);
        const fullVW = doc.getTextWidth(value) + CELL_PAD * 2;
        const vw = Math.max(tokenVW + CELL_PAD * 2, fullVW);
        if (vw > maxValueWidth) maxValueWidth = vw;
      }
    }
  }

  maxKeyWidth = Math.max(maxKeyWidth, MIN_COL_WIDTH);
  maxValueWidth = Math.max(maxValueWidth, MIN_COL_WIDTH);

  const totalNatural = maxKeyWidth + maxValueWidth;
  if (totalNatural <= USABLE_WIDTH) {
    const extra = USABLE_WIDTH - totalNatural;
    return [maxKeyWidth + extra * 0.35, maxValueWidth + extra * 0.65];
  }

  return [
    (maxKeyWidth / totalNatural) * USABLE_WIDTH,
    (maxValueWidth / totalNatural) * USABLE_WIDTH,
  ];
}

function writeVerticalRecordBlocks(
  doc: jsPDF,
  title: string,
  rows: readonly Record<string, string>[],
  y: number,
): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(FONT_SIZE_SECTION);
  y = needsNewPage(doc, y, LINE_HEIGHT_BODY * 3);
  doc.text(title, MARGIN, y);
  y += LINE_HEIGHT_BODY + ROW_PAD;

  const colWidths = computeRecordBlockColWidths(doc, rows);
  const colXPositions = computeColXPositions(colWidths);
  const ENTRY_GAP = 4;

  for (let e = 0; e < rows.length; e++) {
    const row = rows[e]!;
    const fields: ScalarField[] = Object.keys(row)
      .sort()
      .map((k) => ({
        key: k,
        value: row[k] ?? "",
      }));

    y = needsNewPage(doc, y, LINE_HEIGHT_TABLE * 3);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(FONT_SIZE_BODY);
    doc.text(`Entry ${e + 1}`, MARGIN, y);
    y += LINE_HEIGHT_TABLE + ROW_PAD;

    for (let r = 0; r < fields.length; r++) {
      const field = fields[r]!;

      doc.setFont("courier", "normal");
      doc.setFontSize(FONT_SIZE_TABLE);
      const keyWidth = colWidths[0]! - CELL_PAD * 2;
      const valWidth = colWidths[1]! - CELL_PAD * 2;
      const keyLines = wrapTextSafe(doc, field.key, keyWidth);
      const valLines = wrapTextSafe(doc, field.value, valWidth);

      const maxLines = Math.max(keyLines.length, valLines.length);
      const rowHeight = maxLines * LINE_HEIGHT_TABLE + ROW_PAD * 2;

      y = needsNewPage(doc, y, rowHeight + LINE_HEIGHT_TABLE);

      const yTop = y - LINE_HEIGHT_TABLE;

      if (r % 2 === 1) {
        doc.setFillColor(ALT_ROW_R, ALT_ROW_G, ALT_ROW_B);
        doc.rect(MARGIN, yTop, USABLE_WIDTH, rowHeight, "F");
      }

      setGridColor(doc);
      doc.line(
        MARGIN,
        yTop + rowHeight,
        MARGIN + USABLE_WIDTH,
        yTop + rowHeight,
      );
      drawVerticalGrid(doc, colXPositions, yTop, yTop + rowHeight);

      doc.setFont("courier", "normal");
      doc.setFontSize(FONT_SIZE_TABLE);
      let keyLineY = y;
      for (const line of keyLines) {
        doc.text(line, colXPositions[0]! + CELL_PAD, keyLineY);
        keyLineY += LINE_HEIGHT_TABLE;
      }
      let valLineY = y;
      for (const line of valLines) {
        doc.text(line, colXPositions[1]! + CELL_PAD, valLineY);
        valLineY += LINE_HEIGHT_TABLE;
      }

      y = yTop + rowHeight + LINE_HEIGHT_TABLE;
    }

    y += ENTRY_GAP;
  }

  return y + SECTION_GAP;
}

function writeNoEntries(doc: jsPDF, title: string, y: number): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(FONT_SIZE_SECTION);
  y = needsNewPage(doc, y, LINE_HEIGHT_BODY * 2 + ROW_PAD);
  doc.text(title, MARGIN, y);
  y += LINE_HEIGHT_BODY + ROW_PAD;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(FONT_SIZE_BODY);
  doc.text("No entries.", MARGIN + CELL_PAD, y);
  y += LINE_HEIGHT_BODY;
  return y + SECTION_GAP;
}

function getFilingScalarFields(
  record: Record<string, unknown>,
): ScalarField[] {
  const fields: ScalarField[] = [];
  const keys = Object.keys(record).sort();
  for (const key of keys) {
    const value = record[key];
    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      continue;
    }
    fields.push({
      key,
      value: value === null || value === undefined ? "" : String(value),
    });
  }
  return fields;
}

function getFilingComputedValues(
  record: Record<string, unknown>,
): ScalarField[] {
  const cv = record["computed_values"];
  if (
    cv === null ||
    cv === undefined ||
    typeof cv !== "object" ||
    Array.isArray(cv)
  ) {
    return [];
  }
  const fields: ScalarField[] = [];
  const keys = Object.keys(cv as Record<string, unknown>).sort();
  for (const key of keys) {
    const value = (cv as Record<string, unknown>)[key];
    fields.push({
      key: `computed_values.${key}`,
      value: value === null || value === undefined
        ? ""
        : normalizeScalarForDisplay(String(value)),
    });
  }
  return fields;
}

const SCALAR_KEYS_AUDIT = new Set([
  "calculation_run_id",
  "created_at",
  "filing_output_id",
  "integrity_hash",
  "package_id",
]);

const ARRAY_SCALAR_KEYS = new Set([
  "emissions_data_record_ids",
  "methodology_ids",
  "assumption_ids",
]);

function getAuditMainFields(
  record: Record<string, unknown>,
): ScalarField[] {
  const fields: ScalarField[] = [];
  const keys = Object.keys(record)
    .filter((k) => SCALAR_KEYS_AUDIT.has(k))
    .sort();
  for (const key of keys) {
    const value = record[key];
    fields.push({
      key,
      value: value === null || value === undefined ? "" : String(value),
    });
  }
  return fields;
}

function getAuditArrayFields(
  record: Record<string, unknown>,
): { readonly key: string; readonly items: readonly string[] }[] {
  const fields: { readonly key: string; readonly items: readonly string[] }[] = [];
  const keys = Object.keys(record)
    .filter((k) => ARRAY_SCALAR_KEYS.has(k))
    .sort();
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) {
      fields.push({ key, items: value as string[] });
    }
  }
  return fields;
}

function flattenSubEntity(
  record: Record<string, unknown>,
): Record<string, string> {
  const flat: Record<string, string> = {};
  const keys = Object.keys(record).sort();
  for (const key of keys) {
    const value = record[key];
    flat[key] = value === null || value === undefined ? "" : String(value);
  }
  return flat;
}

function writeArrayFieldList(
  doc: jsPDF,
  fields: readonly { readonly key: string; readonly items: readonly string[] }[],
  y: number,
): number {
  for (const field of fields) {
    y = needsNewPage(doc, y, LINE_HEIGHT_TABLE * 3);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(FONT_SIZE_BODY);
    doc.text(field.key, MARGIN, y);
    y += LINE_HEIGHT_TABLE + ROW_PAD;

    if (field.items.length === 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(FONT_SIZE_TABLE);
      doc.text("(none)", MARGIN + CELL_PAD, y);
      y += LINE_HEIGHT_TABLE + ROW_PAD + 2;
      continue;
    }

    const sortedItems = [...field.items].sort();
    for (let i = 0; i < sortedItems.length; i++) {
      y = needsNewPage(doc, y, LINE_HEIGHT_TABLE * 2);
      const yTop = y - LINE_HEIGHT_TABLE;
      const rowHeight = LINE_HEIGHT_TABLE + ROW_PAD * 2;

      if (i % 2 === 1) {
        doc.setFillColor(ALT_ROW_R, ALT_ROW_G, ALT_ROW_B);
        doc.rect(MARGIN, yTop, USABLE_WIDTH, rowHeight, "F");
      }

      setGridColor(doc);
      doc.line(MARGIN, yTop + rowHeight, MARGIN + USABLE_WIDTH, yTop + rowHeight);

      doc.setFont("courier", "normal");
      doc.setFontSize(FONT_SIZE_TABLE);
      doc.text(sortedItems[i]!, MARGIN + CELL_PAD, y);

      y = yTop + rowHeight + LINE_HEIGHT_TABLE;
    }

    y += ROW_PAD + 2;
  }

  return y;
}

function renderFilingSection(
  doc: jsPDF,
  serialized: Record<string, unknown>,
): void {
  let y = writeSection(doc, "FILING OUTPUT", MARGIN);

  const scalarFields = getFilingScalarFields(serialized);
  y = writeScalarTable(doc, scalarFields, y);

  const computedFields = getFilingComputedValues(serialized);
  if (computedFields.length > 0) {
    y = writeComputedValuesTable(doc, computedFields, y);
  }
}

function renderAuditSection(
  doc: jsPDF,
  serialized: Record<string, unknown>,
): void {
  let y = writeSection(doc, "AUDIT EVIDENCE PACKAGE", MARGIN);

  const mainFields = getAuditMainFields(serialized);
  y = writeScalarTable(doc, mainFields, y);

  const arrayFields = getAuditArrayFields(serialized);
  y = writeArrayFieldList(doc, arrayFields, y);

  const subEntitySections: readonly {
    readonly key: string;
    readonly title: string;
  }[] = [
    {
      key: "decision_log_entries",
      title: "Decision Log Entries",
    },
    {
      key: "authorization_records",
      title: "Authorization Records",
    },
    {
      key: "override_justifications",
      title: "Override Justifications",
    },
  ];

  for (const section of subEntitySections) {
    const entries = serialized[section.key];
    if (!Array.isArray(entries) || entries.length === 0) {
      y = writeNoEntries(doc, section.title, y);
      continue;
    }

    const rows = (entries as Record<string, unknown>[]).map((entry) =>
      flattenSubEntity(entry),
    );
    y = writeVerticalRecordBlocks(doc, section.title, rows, y);
  }
}

export function exportFilingOutputPdf(fo: FilingOutput): Uint8Array {
  const serialized = serializeFilingOutput(fo);
  const doc = createDoc();
  renderFilingSection(doc, serialized);
  return toDocOutput(doc);
}

export function exportAuditPackagePdf(aep: AuditEvidencePackage): Uint8Array {
  const serialized = serializeAuditPackage(aep);
  const doc = createDoc();
  renderAuditSection(doc, serialized);
  return toDocOutput(doc);
}

export function exportCombinedPdf(
  fo: FilingOutput,
  aep: AuditEvidencePackage,
): Uint8Array {
  const filingSerialized = serializeFilingOutput(fo);
  const auditSerialized = serializeAuditPackage(aep);
  const doc = createDoc();
  renderFilingSection(doc, filingSerialized);
  doc.addPage();
  renderAuditSection(doc, auditSerialized);
  return toDocOutput(doc);
}
