import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    const input = value as Record<string, unknown>;
    const keys = Object.keys(input).sort();
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      out[key] = canonicalize(input[key]);
    }
    return out;
  }
  return value;
}

function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export interface AsyncAppendOnlyStore<T> {
  append(record: T): Promise<void>;
  getAll(): Promise<readonly T[]>;
  getById(id: string): Promise<T | undefined>;
  getByIds(ids: readonly string[]): Promise<readonly T[]>;
}

interface SupabaseRow {
  insert_seq: number;
  payload_json_text: string;
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getTextField(obj: Record<string, unknown>, key: string): string | null {
  const value = obj[key];
  return typeof value === "string" ? value : null;
}

export class SupabaseStore<T> implements AsyncAppendOnlyStore<T> {
  private readonly tableName: string;
  private readonly idField: string;
  private client: SupabaseClient | null = null;

  constructor(tableName: string, idField: string) {
    this.tableName = tableName;
    this.idField = idField;

  }

  private getClient(): SupabaseClient {
    if (this.client) {
      return this.client;
    }
    const url = getRequiredEnv("SUPABASE_URL");
    const serviceRoleKey = getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY");
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return this.client;
  }

  private toRow(record: T) {
    const obj = record as unknown as Record<string, unknown>;
    const idValue = obj[this.idField];
    if (typeof idValue !== "string") {
      throw new Error(`Record missing required id field '${this.idField}'`);
    }

    const payloadJsonText = stableStringify(obj);

    return {
      [this.idField]: idValue,
      payload_json_text: payloadJsonText,
      created_at_text: getTextField(obj, "created_at"),
      supersedes_record_id: getTextField(obj, "supersedes_record_id"),
      superseded_at_text: getTextField(obj, "superseded_at"),
    };

  }

  async append(record: T): Promise<void> {
    const row = this.toRow(record);
    const { error } = await this.getClient()
      .from(this.tableName)
      .insert(row);

    if (error) {
      throw new Error(`Supabase insert failed for ${this.tableName}: ${error.message}`);
    }
  }

  async appendWithDecisions<L>(
    entries: readonly { record: T; decision: L }[],
    logStore: SupabaseStore<L>,
  ): Promise<void> {
    if (entries.length === 0) return;
    const operations = entries.map(({ record, decision }) => ({
      stream: this.tableName,
      row: this.toRow(record),
      log: logStore.toRow(decision),
    }));
    const { error } = await this.getClient().rpc("lexcarb_append_logged", { p_operations: operations });
    if (error) {
      throw Object.assign(new Error(`Supabase paired insert failed for ${this.tableName}`), { code: error.code });
    }
  }

  async getAll(): Promise<readonly T[]> {
    const records: T[] = [];
    let lastSequence = 0;
    for (;;) {
      const { data, error } = await this.getClient()
        .from(this.tableName)
        .select("insert_seq,payload_json_text")
        .gt("insert_seq", lastSequence)
        .order("insert_seq", { ascending: true })
        .limit(250);
      if (error) throw new Error(`Supabase select failed for ${this.tableName}`);
      const rows = (data ?? []) as SupabaseRow[];
      if (rows.length === 0) return records;
      for (const row of rows) records.push(JSON.parse(row.payload_json_text) as T);
      lastSequence = rows[rows.length - 1]!.insert_seq;
    }
  }

  async getById(id: string, context?: { readonly demoContextId: unknown }): Promise<T | undefined> {
    const { data, error } = await this.getClient()
      .from(this.tableName)
      .select("payload_json_text")
      .eq(this.idField, id)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getById failed for ${this.tableName}: ${error.message}`);
    }

    if (!data || typeof data.payload_json_text !== "string") return undefined;
    const record = JSON.parse(data.payload_json_text) as Record<string, unknown>;
    if (context && record["demo_context_id"] !== context.demoContextId) return undefined;
    if (record[this.idField] !== id) throw new Error(`Supabase record ID mismatch for ${this.tableName}`);
    return record as T;
  }

  async getByIds(ids: readonly string[]): Promise<readonly T[]> {
    const results: T[] = [];
    for (const id of ids) {
      const record = await this.getById(id);
      if (record !== undefined) {
        results.push(record);
      }
    }
    return results;
  }
}
