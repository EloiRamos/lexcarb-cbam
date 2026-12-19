import * as XLSX from "xlsx";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseExcel } from "../../../src/app/utils/parseExcel.js";

const readMock = vi.hoisted(() => vi.fn());

vi.mock("xlsx", async () => {
  const actual = await vi.importActual<typeof import("xlsx")>("xlsx");
  return {
    ...actual,
    __actualRead: actual.read,
    read: readMock,
  };
});

function makeWorkbookWithSingleValue(cell: XLSX.CellObject): XLSX.WorkBook {
  return {
    SheetNames: ["Sheet1"],
    Sheets: {
      Sheet1: {
        "!ref": "A1:A2",
        A1: { t: "s", v: "value" },
        A2: cell,
      },
    },
  } as unknown as XLSX.WorkBook;
}

function toArrayBuffer(data: ArrayBuffer | Uint8Array): ArrayBuffer {
  if (data instanceof ArrayBuffer) return data;
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
}

afterEach(() => {
  readMock.mockReset();
  vi.restoreAllMocks();
});

describe("parseExcel date normalization boundary", () => {
  it("normalizes Date cell input to deterministic ISO string across repeated runs", () => {
    const isoInput = "2026-02-14T10:30:00.000Z";
    readMock.mockImplementation(() => makeWorkbookWithSingleValue({
      t: "d",
      v: new Date(isoInput),
    }));

    const first = parseExcel(new ArrayBuffer(0));
    const second = parseExcel(new ArrayBuffer(0));

    expect(first.rows[0]?.[0]).toBe(isoInput);
    expect(second.rows[0]?.[0]).toBe(isoInput);
    expect(first.rows[0]?.[0]).toBe(second.rows[0]?.[0]);
  });

  it("normalizes timezone-sensitive date-time value deterministically", () => {
    const timezoneSensitive = "2026-03-01T00:30:00-05:00";
    const expectedIso = "2026-03-01T05:30:00.000Z";
    readMock.mockImplementation(() => makeWorkbookWithSingleValue({
      t: "d",
      v: timezoneSensitive,
    }));

    const parsed = parseExcel(new ArrayBuffer(0));

    expect(parsed.rows[0]?.[0]).toBe(expectedIso);
  });

  it("preserves representative Excel numeric date serial values as deterministic scalar strings", () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ["value"],
      [46037.5],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const actualRead = (XLSX as unknown as { __actualRead: typeof XLSX.read }).__actualRead;
    readMock.mockImplementation((data, options) => actualRead(data, options));

    const first = parseExcel(toArrayBuffer(excelBuffer));
    const second = parseExcel(toArrayBuffer(excelBuffer));

    expect(first.rows[0]?.[0]).toBe("46037.5");
    expect(second.rows[0]?.[0]).toBe("46037.5");
    expect(first.rows[0]?.[0]).toBe(second.rows[0]?.[0]);
  });

  it("preserves non-date scalar and string values", () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ["text", "number", "boolean", "blank"],
      ["alpha", 42, true, null],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const actualRead = (XLSX as unknown as { __actualRead: typeof XLSX.read }).__actualRead;
    readMock.mockImplementation((data, options) => actualRead(data, options));

    const parsed = parseExcel(toArrayBuffer(excelBuffer));

    expect(parsed.rows[0]).toEqual(["alpha", "42", "true", ""]);
  });

  it("does not use runtime current clock during date normalization", () => {
    const nowSpy = vi.spyOn(Date, "now");
    readMock.mockImplementation(() => makeWorkbookWithSingleValue({
      t: "d",
      v: "2026-01-01T00:00:00.000Z",
    }));

    const parsed = parseExcel(new ArrayBuffer(0));

    expect(parsed.rows[0]?.[0]).toBe("2026-01-01T00:00:00.000Z");
    expect(nowSpy).not.toHaveBeenCalled();
  });
});
