import * as XLSX from "xlsx";
import type { ParsedCsv } from "./parseCsv.js";

function cellToString(
  cell: XLSX.CellObject | undefined,
  sheetName: string,
  ref: string,
  errors: string[],
): string {
  if (cell === undefined) return "";

  if (cell.t === "e") {
    errors.push(`${sheetName}!${ref}`);
    return "";
  }

  if (cell.t === "b") return cell.v ? "true" : "false";

  if (cell.t === "n") return String(cell.v);

  if (cell.t === "d") {
    return new Date(cell.v as string | number).toISOString();
  }

  if (cell.t === "s") return String(cell.v);

  if (cell.t === "z") return "";

  if (cell.f !== undefined) {
    if (cell.v !== undefined && cell.v !== null) {
      if (typeof cell.v === "boolean") return cell.v ? "true" : "false";
      if (typeof cell.v === "number") return String(cell.v);
      if (typeof cell.v === "string") return cell.v;
      if (cell.v instanceof Date) return cell.v.toISOString();
      return String(cell.v);
    }
    return "";
  }

  if (cell.v === undefined || cell.v === null) return "";

  return String(cell.v);
}

export function parseExcel(buffer: ArrayBuffer): ParsedCsv {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "array" });
  } catch (e) {
    throw new Error(
      `Excel parse error: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  const sheetNames = workbook.SheetNames;
  if (sheetNames.length === 0) {
    throw new Error("Excel file contains no sheets");
  }

  const sheetName = sheetNames[0]!;
  const sheet = workbook.Sheets[sheetName];

  if (!sheet || !sheet["!ref"]) {
    return { headers: [], rows: [] };
  }

  const range = XLSX.utils.decode_range(sheet["!ref"]);
  const maxCol = range.e.c;
  const maxRow = range.e.r;
  const colCount = maxCol + 1;

  const allRows: string[][] = [];
  const errors: string[] = [];

  for (let r = range.s.r; r <= maxRow; r++) {
    const row: string[] = [];
    for (let c = range.s.c; c <= maxCol; c++) {
      const ref = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[ref] as XLSX.CellObject | undefined;
      row.push(cellToString(cell, sheetName, ref, errors));
    }
    allRows.push(row);
  }

  if (errors.length > 0) {
    throw new Error(
      `Excel parse error: ${errors.length} cell error(s) found at [${errors.join(", ")}]`,
    );
  }

  if (allRows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = allRows[0]!;
  if (headers.every((h) => h === "")) {
    throw new Error("File has no headers");
  }

  const rows = allRows.slice(1).filter((row) => !row.every((c) => c === ""));

  return { headers, rows };
}
