import type { AppendOnlyStore } from "./types.js";

export class JsonFileStore<T> implements AppendOnlyStore<T> {
  private records: T[] = [];
  private readonly key: string;
  private readonly idField: string;

  constructor(key: string, idField: string) {
    this.key = key;
    this.idField = idField;
    this.load();
  }

  append(record: T): void {
    this.records = [...this.records, record];
    this.persist();
  }

  getAll(): readonly T[] {
    return this.records;
  }

  getById(id: string): T | undefined {
    for (const record of this.records) {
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

  private persist(): void {
    try {
      const serialized = JSON.stringify(this.records);
      localStorage.setItem(this.key, serialized);
    } catch {
      // localStorage unavailable (Node.js test context)
    }
  }

  private load(): void {
    try {
      const serialized = localStorage.getItem(this.key);
      if (serialized !== null) {
        this.records = JSON.parse(serialized) as T[];
      }
    } catch {
      // localStorage unavailable (Node.js test context)
    }
  }
}
