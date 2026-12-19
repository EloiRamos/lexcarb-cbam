export interface AppendOnlyStore<T> {
  append(record: T): void;
  getAll(): readonly T[];
  getById(id: string): T | undefined;
  getByIds(ids: readonly string[]): readonly T[];
}
