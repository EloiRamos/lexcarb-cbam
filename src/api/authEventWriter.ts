import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuthEventRecord } from "./authAudit.js";

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (client) {
    return client;
  }
  const url = process.env["SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !serviceRoleKey) {
    return null;
  }
  client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export async function writeAuthEvent(record: AuthEventRecord): Promise<void> {
  try {
    const supabase = getClient();
    if (!supabase) {
      return;
    }

    const row = {
      auth_event_id: record.auth_event_id,
      event_type: record.event_type,
      user_id: record.user_id,
      email_hash: record.email_hash,
      route: record.route,
      status_code: record.status_code,
      timestamp: record.timestamp,
      source: record.source,
      request_id: record.request_id,
      error_code: record.error_code,
    };

    const { error } = await supabase
      .from("auth_event_records")
      .insert(row);

    if (error) {
      console.warn("Auth audit write failed");
    }
  } catch {
    console.warn("Auth audit write failed");
  }
}
