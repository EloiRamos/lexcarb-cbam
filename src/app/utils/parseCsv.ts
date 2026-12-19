import Papa from "papaparse";

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export function parseCsv(text: string): ParsedCsv {
  const result = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0) {
    const messages = result.errors.map(e => e.message).join("; ");
    throw new Error(`CSV parse error: ${messages}`);
  }

  const allRows = result.data;
  if (allRows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = allRows[0]!;
  const rows = allRows.slice(1);

  return { headers, rows };
}
