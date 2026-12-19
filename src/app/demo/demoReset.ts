const DEMO_RUNTIME_CONTEXT_KEY = "lexcarb.demo_runtime.current_context_id";

export function getDemoRuntimeContextKey(): string {
  return DEMO_RUNTIME_CONTEXT_KEY;
}

export function clearDemoRuntimeClientState(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(DEMO_RUNTIME_CONTEXT_KEY);
  } catch {
    // Local storage clearing is best-effort only.
  }
}

export function persistDemoRuntimeContextId(contextId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(DEMO_RUNTIME_CONTEXT_KEY, contextId);
  } catch {
    // Local storage persistence is best-effort only.
  }
}
