import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

export interface AppendOnlyStore<T> {
  append(record: T): void;
  getAll(): readonly T[];
  getById(id: string): T | undefined;
  getByIds(ids: readonly string[]): readonly T[];
}

export class NodeFileStore<T> implements AppendOnlyStore<T> {
  private readonly filePath: string;
  private readonly idField: string;

  constructor(filename: string, idField: string, dataDir?: string) {
    const dir = dataDir ?? join(process.cwd(), "data");
    this.filePath = join(dir, `${filename}.json`);
    this.idField = idField;
  }

  append(record: T): void {
    const records = this.readInternal();
    records.push(record);
    this.writeInternal(records);
  }

  getAll(): readonly T[] {
    return this.readInternal();
  }

  getById(id: string): T | undefined {
    const records = this.readInternal();
    for (const record of records) {
      const value = (record as Record<string, unknown>)[this.idField];
      if (value === id) {
        return record;
      }
    }
    return undefined;
  }

  getByIds(ids: readonly string[]): readonly T[] {
    const results: T[] = [];
    for (const id of ids) {
      const record = this.getById(id);
      if (record !== undefined) {
        results.push(record);
      }
    }
    return results;
  }

  private readInternal(): T[] {
    if (!existsSync(this.filePath)) {
      return [];
    }
    const raw = readFileSync(this.filePath, "utf-8");
    return JSON.parse(raw) as T[];
  }

  private writeInternal(records: T[]): void {
    const dir = this.filePath.substring(0, this.filePath.lastIndexOf("/"));
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(this.filePath, JSON.stringify(records, null, 2), "utf-8");
  }
}
