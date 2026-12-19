const DOS_EPOCH_TIME = 0x0021;

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i]!;
    for (let j = 0; j < 8; j++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16LE(value: number): Uint8Array {
  const buf = new Uint8Array(2);
  buf[0] = value & 0xff;
  buf[1] = (value >> 8) & 0xff;
  return buf;
}

function writeUint32LE(value: number): Uint8Array {
  const buf = new Uint8Array(4);
  buf[0] = value & 0xff;
  buf[1] = (value >> 8) & 0xff;
  buf[2] = (value >> 16) & 0xff;
  buf[3] = (value >> 24) & 0xff;
  return buf;
}

interface ZipEntry {
  filename: string;
  content: Uint8Array;
  crc: number;
}

function buildLocalFileHeader(entry: ZipEntry): Uint8Array {
  const filenameBytes = new TextEncoder().encode(entry.filename);
  const signature = writeUint32LE(0x04034b50);
  const versionNeeded = writeUint16LE(20);
  const flags = writeUint16LE(0);
  const compression = writeUint16LE(0);
  const modTime = writeUint16LE(DOS_EPOCH_TIME);
  const modDate = writeUint16LE(DOS_EPOCH_TIME);
  const crcValue = writeUint32LE(entry.crc);
  const compressedSize = writeUint32LE(entry.content.length);
  const uncompressedSize = writeUint32LE(entry.content.length);
  const filenameLength = writeUint16LE(filenameBytes.length);
  const extraFieldLength = writeUint16LE(0);

  return concat(
    signature,
    versionNeeded,
    flags,
    compression,
    modTime,
    modDate,
    crcValue,
    compressedSize,
    uncompressedSize,
    filenameLength,
    extraFieldLength,
    filenameBytes,
    entry.content,
  );
}

function buildCentralDirectoryEntry(
  entry: ZipEntry,
  localHeaderOffset: number,
): Uint8Array {
  const filenameBytes = new TextEncoder().encode(entry.filename);
  const signature = writeUint32LE(0x02014b50);
  const versionMadeBy = writeUint16LE((0x03 << 8) | 20);
  const versionNeeded = writeUint16LE(20);
  const flags = writeUint16LE(0);
  const compression = writeUint16LE(0);
  const modTime = writeUint16LE(DOS_EPOCH_TIME);
  const modDate = writeUint16LE(DOS_EPOCH_TIME);
  const crcValue = writeUint32LE(entry.crc);
  const compressedSize = writeUint32LE(entry.content.length);
  const uncompressedSize = writeUint32LE(entry.content.length);
  const filenameLength = writeUint16LE(filenameBytes.length);
  const extraFieldLength = writeUint16LE(0);
  const fileCommentLength = writeUint16LE(0);
  const diskNumberStart = writeUint16LE(0);
  const internalAttributes = writeUint16LE(0);
  const externalAttributes = writeUint32LE(0o100444 << 16);
  const localHeaderOffsetValue = writeUint32LE(localHeaderOffset);

  return concat(
    signature,
    versionMadeBy,
    versionNeeded,
    flags,
    compression,
    modTime,
    modDate,
    crcValue,
    compressedSize,
    uncompressedSize,
    filenameLength,
    extraFieldLength,
    fileCommentLength,
    diskNumberStart,
    internalAttributes,
    externalAttributes,
    localHeaderOffsetValue,
    filenameBytes,
  );
}

function buildEndOfCentralDirectory(
  centralDirOffset: number,
  centralDirSize: number,
  entryCount: number,
): Uint8Array {
  const signature = writeUint32LE(0x06054b50);
  const diskNumber = writeUint16LE(0);
  const diskWithCentralDir = writeUint16LE(0);
  const numEntriesOnDisk = writeUint16LE(entryCount);
  const totalEntries = writeUint16LE(entryCount);
  const centralDirSizeValue = writeUint32LE(centralDirSize);
  const centralDirOffsetValue = writeUint32LE(centralDirOffset);
  const commentLength = writeUint16LE(0);

  return concat(
    signature,
    diskNumber,
    diskWithCentralDir,
    numEntriesOnDisk,
    totalEntries,
    centralDirSizeValue,
    centralDirOffsetValue,
    commentLength,
  );
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const totalLength = parts.reduce((sum, p) => sum + p.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

export function buildDeterministicZip(
  files: ReadonlyMap<string, string>,
): Uint8Array {
  const sortedFilenames = Array.from(files.keys()).sort();
  const entries: ZipEntry[] = [];

  for (const name of sortedFilenames) {
    const content = files.get(name);
    if (content === undefined) {
      continue;
    }
    const contentBytes = new TextEncoder().encode(content);
    entries.push({
      filename: name,
      content: contentBytes,
      crc: crc32(contentBytes),
    });
  }

  const localHeaders: Uint8Array[] = [];
  const centralEntries: Uint8Array[] = [];
  let currentOffset = 0;

  for (const entry of entries) {
    const localHeader = buildLocalFileHeader(entry);
    localHeaders.push(localHeader);
    centralEntries.push(buildCentralDirectoryEntry(entry, currentOffset));
    currentOffset += localHeader.length;
  }

  const centralDir = concat(...centralEntries);
  const centralDirOffset = currentOffset;
  const eocd = buildEndOfCentralDirectory(
    centralDirOffset,
    centralDir.length,
    entries.length,
  );

  return concat(...localHeaders, centralDir, eocd);
}
