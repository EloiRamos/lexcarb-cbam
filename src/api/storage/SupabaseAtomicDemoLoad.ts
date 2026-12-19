import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AtomicDemoLoadPayload } from "../demo/buildDemoAtomicPayload.js";

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export class SupabaseAtomicDemoLoad {
  private client: SupabaseClient | null = null;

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

  async executeAtomicDemoLoad(payload: AtomicDemoLoadPayload): Promise<void> {
    const { error } = await this.getClient().rpc("lexcarb_demo_load_atomic", {
      p_payload: payload,
    });

    if (error) {
      throw new Error(`Supabase RPC failed for lexcarb_demo_load_atomic: ${error.message}`);
    }
  }
}
