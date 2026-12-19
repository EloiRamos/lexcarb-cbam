import {
  DEMO_EDR_RECORDS,
  DEMO_PIPELINE_CONFIG,
} from "../../demo/demoDataset.js";

const FLAG_KEY = "lexcarb_demo_auto_loaded";

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed: HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed: HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export async function autoLoadDemo(): Promise<void> {
  if (!import.meta.env.DEV) return;

  try {
    const flagged = localStorage.getItem(FLAG_KEY);
    if (flagged === "true") return;
  } catch {
    return;
  }

  try {
    const existing = await apiGet<readonly Record<string, unknown>[]>(
      "/edr",
    );
    if (existing.length > 0) {
      try {
        localStorage.setItem(FLAG_KEY, "true");
      } catch {
        // best-effort
      }
      return;
    }

    await apiPost<{ count: number }>("/edr/batch", {
      records: DEMO_EDR_RECORDS,
    });

    const edrs = await apiGet<readonly Record<string, unknown>[]>(
      "/edr",
    );

    const calcResult = await apiPost<{
      run: Record<string, unknown>;
      steps: readonly Record<string, unknown>[];
    }>("/calculation", {
      calculation_id: DEMO_PIPELINE_CONFIG.calculation_id,
      records: edrs,
      created_at: DEMO_PIPELINE_CONFIG.calculation_timestamp,
      methodology_id: DEMO_PIPELINE_CONFIG.methodology_id,
      assumption_ids: [...DEMO_PIPELINE_CONFIG.assumption_ids],
    });

    const declaration = await apiPost<Record<string, unknown>>(
      "/declaration",
      {
        calculation_run: calcResult.run,
        declaration_id: DEMO_PIPELINE_CONFIG.declaration_id,
        created_at: DEMO_PIPELINE_CONFIG.declaration_timestamp,
        importer_id: DEMO_PIPELINE_CONFIG.importer_id,
        product_category: DEMO_PIPELINE_CONFIG.product_category,
        methodology_summary: DEMO_PIPELINE_CONFIG.methodology_summary,
        assumptions_summary: [...DEMO_PIPELINE_CONFIG.assumptions_summary],
      },
    );

    const filing = await apiPost<Record<string, unknown>>(
      "/generate-filing",
      {
        declaration,
        filing_id: DEMO_PIPELINE_CONFIG.filing_id,
        created_at: DEMO_PIPELINE_CONFIG.filing_timestamp,
        reporting_period_start: DEMO_PIPELINE_CONFIG.reporting_period_start,
        reporting_period_end: DEMO_PIPELINE_CONFIG.reporting_period_end,
        eu_reference_dataset_id:
          DEMO_PIPELINE_CONFIG.eu_reference_dataset_id,
        eu_reference_as_of_date: DEMO_PIPELINE_CONFIG.eu_reference_as_of_date,
        supersedes_record_id: DEMO_PIPELINE_CONFIG.supersedes_record_id,
        superseded_at: DEMO_PIPELINE_CONFIG.superseded_at,
      },
    );

    await apiPost<Record<string, unknown>>("/generate-audit-package", {
      filing_output: filing,
      calculation_run: calcResult.run,
      package_id: DEMO_PIPELINE_CONFIG.audit_package_id,
      created_at: DEMO_PIPELINE_CONFIG.audit_package_timestamp,
      decision_log_entries: [],
      authorization_records: [],
      override_justifications: [],
    });

    try {
      localStorage.setItem(FLAG_KEY, "true");
    } catch {
      // best-effort
    }

    window.location.reload();
  } catch {
    // API server not available or other error — silent no-op
  }
}
