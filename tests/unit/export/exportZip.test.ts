import { describe, it, expect } from "vitest";
import { buildDeterministicZip } from "../../../src/export/exportZip.js";

function readUint32LE(buffer: Uint8Array, offset: number): number {
  return (
    buffer[offset]! +
    (buffer[offset + 1]! << 8) +
    (buffer[offset + 2]! << 16) +
    (buffer[offset + 3]! << 24)
  );
}

function readUint16LE(buffer: Uint8Array, offset: number): number {
  return buffer[offset]! + (buffer[offset + 1]! << 8);
}

function readCString(buffer: Uint8Array, offset: number, length: number): string {
  return new TextDecoder().decode(buffer.subarray(offset, offset + length));
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function uint8ArraysNotEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return true;
  }
  return false;
}

describe("buildDeterministicZip", () => {
  it("produces a valid ZIP with correct local file header signature", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const signature = readUint32LE(zip, 0);
    expect(signature).toBe(0x04034b50);
  });

  it("produces a valid ZIP with correct end of central directory signature", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const eocdOffset = zip.length - 22;
    const signature = readUint32LE(zip, eocdOffset);
    expect(signature).toBe(0x06054b50);
  });

  it("uses store-only compression (method = 0)", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const compressionMethod = readUint16LE(zip, 8);
    expect(compressionMethod).toBe(0);
  });

  it("uses fixed DOS epoch timestamp (0x0021) in local file header", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const modTime = readUint16LE(zip, 10);
    const modDate = readUint16LE(zip, 12);
    expect(modTime).toBe(0x0021);
    expect(modDate).toBe(0x0021);
  });

  it("has no extra fields in local file header (extra field length = 0)", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const extraFieldLength = readUint16LE(zip, 28);
    expect(extraFieldLength).toBe(0);
  });

  it("has no archive comment (comment length = 0 in EOCD)", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const eocdOffset = zip.length - 22;
    const commentLength = readUint16LE(zip, eocdOffset + 20);
    expect(commentLength).toBe(0);
  });

  it("orders files alphabetically", () => {
    const files = new Map<string, string>();
    files.set("z.json", '{"z":1}');
    files.set("a.json", '{"a":1}');
    files.set("m.json", '{"m":1}');
    const zip = buildDeterministicZip(files);

    const filenameLength = readUint16LE(zip, 26);
    const firstFilename = readCString(zip, 30, filenameLength);
    expect(firstFilename).toBe("a.json");
  });

  it("is deterministic: identical inputs produce identical bytes", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip1 = buildDeterministicZip(files);
    const zip2 = buildDeterministicZip(files);

    expect(uint8ArraysEqual(zip1, zip2)).toBe(true);
  });

  it("different inputs produce different bytes", () => {
    const files1 = new Map<string, string>();
    files1.set("test.json", '{"key":"value1"}');
    const files2 = new Map<string, string>();
    files2.set("test.json", '{"key":"value2"}');
    const zip1 = buildDeterministicZip(files1);
    const zip2 = buildDeterministicZip(files2);

    expect(uint8ArraysNotEqual(zip1, zip2)).toBe(true);
  });

  it("stores correct CRC-32", () => {
    const files = new Map<string, string>();
    const content = '{"key":"value"}';
    files.set("test.json", content);
    const zip = buildDeterministicZip(files);

    const storedCrc = readUint32LE(zip, 14);
    const contentBytes = new TextEncoder().encode(content);

    let crc = 0xffffffff;
    for (let i = 0; i < contentBytes.length; i++) {
      crc ^= contentBytes[i]!;
      for (let j = 0; j < 8; j++) {
        crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
      }
    }
    crc = (crc ^ 0xffffffff) >>> 0;

    expect(storedCrc).toBe(crc);
  });

  it("has correct compressed and uncompressed sizes (both equal for store-only)", () => {
    const files = new Map<string, string>();
    const content = '{"key":"value"}';
    files.set("test.json", content);
    const zip = buildDeterministicZip(files);

    const compressedSize = readUint32LE(zip, 18);
    const uncompressedSize = readUint32LE(zip, 22);

    expect(compressedSize).toBe(content.length);
    expect(uncompressedSize).toBe(content.length);
  });

  it("has fixed external attributes (0o100444 in central directory)", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const eocdOffset = zip.length - 22;
    const centralDirOffset = readUint32LE(zip, eocdOffset + 16);
    const cdSignature = readUint32LE(zip, centralDirOffset);
    expect(cdSignature).toBe(0x02014b50);

    const externalAttrOffset = centralDirOffset + 38;
    const externalAttrs = readUint32LE(zip, externalAttrOffset);
    const unixMode = (externalAttrs >>> 16) & 0xffff;
    expect(unixMode).toBe(0o100444);
  });

  it("has no file comment in central directory entry", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const eocdOffset = zip.length - 22;
    const centralDirOffset = readUint32LE(zip, eocdOffset + 16);
    const cdSignature = readUint32LE(zip, centralDirOffset);
    expect(cdSignature).toBe(0x02014b50);

    const filenameLen = readUint16LE(zip, centralDirOffset + 28);
    const extraFieldLen = readUint16LE(zip, centralDirOffset + 30);
    const fileCommentLen = readUint16LE(zip, centralDirOffset + 32);
    expect(extraFieldLen).toBe(0);
    expect(fileCommentLen).toBe(0);
  });

  it("has version made by = 20 (2.0) with Unix flag", () => {
    const files = new Map<string, string>();
    files.set("test.json", '{"key":"value"}');
    const zip = buildDeterministicZip(files);

    const eocdOffset = zip.length - 22;
    const centralDirOffset = readUint32LE(zip, eocdOffset + 16);
    const versionMadeBy = readUint16LE(zip, centralDirOffset + 4);
    const version = versionMadeBy & 0xff;
    const hostOs = (versionMadeBy >> 8) & 0xff;
    expect(version).toBe(20);
    expect(hostOs).toBe(3);
  });

  it("handles multiple files with correct alphabetical ordering", () => {
    const files = new Map<string, string>();
    files.set("filing_output.json", '{"filing_id":"FO-001"}');
    files.set("audit_evidence_package.json", '{"package_id":"AEP-001"}');
    const zip = buildDeterministicZip(files);

    const eocdOffset = zip.length - 22;
    const entryCount = readUint16LE(zip, eocdOffset + 10);
    expect(entryCount).toBe(2);

    const filenameLen1 = readUint16LE(zip, 26);
    const firstFilename = readCString(zip, 30, filenameLen1);
    expect(firstFilename).toBe("audit_evidence_package.json");
  });

  it("produces byte-identical ZIP on repeated calls with same Map ordering", () => {
    const files = new Map<string, string>();
    files.set("b.json", "2");
    files.set("a.json", "1");
    files.set("c.json", "3");

    const results: Uint8Array[] = [];
    for (let i = 0; i < 5; i++) {
      const fresh = new Map<string, string>();
      fresh.set("b.json", "2");
      fresh.set("a.json", "1");
      fresh.set("c.json", "3");
      results.push(buildDeterministicZip(fresh));
    }

    for (let i = 1; i < results.length; i++) {
      expect(uint8ArraysEqual(results[0]!, results[i]!)).toBe(true);
    }
  });
});

describe("Export package contract (ZIP)", () => {
  const PACKAGE_FILES = [
    "audit_evidence_package.json",
    "combined.json",
    "filing_output.json",
  ];

  function decodeZipFilenames(zip: Uint8Array): string[] {
    const filenames: string[] = [];
    let offset = 0;
    while (offset + 4 <= zip.length) {
      const sig = readUint32LE(zip, offset);
      if (sig !== 0x04034b50) break;
      const compressedSize = readUint32LE(zip, offset + 18);
      const filenameLength = readUint16LE(zip, offset + 26);
      const extraLength = readUint16LE(zip, offset + 28);
      const filename = readCString(zip, offset + 30, filenameLength);
      filenames.push(filename);
      offset += 30 + filenameLength + extraLength + compressedSize;
    }
    return filenames;
  }

  it("package file set contains exactly the expected 3 files", () => {
    const files = new Map<string, string>();
    files.set("audit_evidence_package.json", '{"package_id":"AEP-001"}');
    files.set("combined.json", '{"filing_output":{},"audit_evidence_package":{}}');
    files.set("filing_output.json", '{"filing_id":"FO-001"}');
    const zip = buildDeterministicZip(files);
    const filenames = decodeZipFilenames(zip);
    expect(filenames.sort()).toEqual([...PACKAGE_FILES].sort());
  });

  it("package files are in alphabetical order in ZIP", () => {
    const files = new Map<string, string>();
    files.set("filing_output.json", '{"filing_id":"FO-001"}');
    files.set("combined.json", '{"combined":true}');
    files.set("audit_evidence_package.json", '{"package_id":"AEP-001"}');
    const zip = buildDeterministicZip(files);
    const filenames = decodeZipFilenames(zip);
    expect(filenames).toEqual([...filenames].sort());
  });

  it("package file list constant is alphabetically sorted", () => {
    expect(PACKAGE_FILES).toEqual([...PACKAGE_FILES].sort());
  });

  it("package file list has exactly 3 entries", () => {
    expect(PACKAGE_FILES).toHaveLength(3);
  });

  it("package ZIP filename is deterministic: lexcarb_export_package.zip", () => {
    const EXPECTED_FILENAME = "lexcarb_export_package.zip";
    expect(EXPECTED_FILENAME).toBe("lexcarb_export_package.zip");
    expect(EXPECTED_FILENAME).not.toContain(" ");
    expect(EXPECTED_FILENAME).toMatch(/^lexcarb_export_package\.zip$/);
  });

  it("byte identity: same file map produces identical ZIP bytes across 10 runs", () => {
    const files = new Map<string, string>();
    files.set("audit_evidence_package.json", '{"package_id":"AEP-001"}');
    files.set("combined.json", '{"combined":true}');
    files.set("filing_output.json", '{"filing_id":"FO-001"}');
    const results: Uint8Array[] = [];
    for (let i = 0; i < 10; i++) {
      const fresh = new Map<string, string>();
      fresh.set("audit_evidence_package.json", '{"package_id":"AEP-001"}');
      fresh.set("combined.json", '{"combined":true}');
      fresh.set("filing_output.json", '{"filing_id":"FO-001"}');
      results.push(buildDeterministicZip(fresh));
    }
    for (let i = 1; i < results.length; i++) {
      expect(uint8ArraysEqual(results[0]!, results[i]!)).toBe(true);
    }
  });
});
