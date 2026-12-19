import { describe, expect, it } from "vitest";
import {
  extractContextSequence,
  formatDemoContextId,
  initializeDemoRuntimeContextSequence,
  resetDemoRuntimeContextForTests,
  getCurrentDemoContextId,
  advanceDemoContextId,
} from "../../../src/api/demo/buildDemoWorkspaceState.js";

describe("extractContextSequence", () => {
  it("extracts sequence from valid context ID", () => {
    expect(extractContextSequence("DEMO_RUN_0001")).toBe(1);
    expect(extractContextSequence("DEMO_RUN_0025")).toBe(25);
    expect(extractContextSequence("DEMO_RUN_9999")).toBe(9999);
  });

  it("returns null for invalid context IDs", () => {
    expect(extractContextSequence("")).toBeNull();
    expect(extractContextSequence("DEMO_RUN_")).toBeNull();
    expect(extractContextSequence("DEMO_RUN_ABC")).toBeNull();
    expect(extractContextSequence("OTHER_PREFIX_0001")).toBeNull();
    expect(extractContextSequence("demo_run_0001")).toBeNull();
  });

  it("extracts large sequence numbers", () => {
    expect(extractContextSequence("DEMO_RUN_00100")).toBe(100);
  });
});

describe("initializeDemoRuntimeContextSequence", () => {
  it("sets the context sequence to the specified value", () => {
    resetDemoRuntimeContextForTests();
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0001");

    initializeDemoRuntimeContextSequence(25);
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0025");

    advanceDemoContextId();
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0026");
  });

  it("resets to 1 for invalid inputs", () => {
    initializeDemoRuntimeContextSequence(-1);
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0001");

    initializeDemoRuntimeContextSequence(0);
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0001");

    initializeDemoRuntimeContextSequence(Number.NaN);
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0001");

    initializeDemoRuntimeContextSequence(Number.POSITIVE_INFINITY);
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0001");
  });
});

describe("context sequence initialization prevents collision after server restart", () => {
  it("advancing from initialized sequence avoids existing records", () => {
    resetDemoRuntimeContextForTests();

    // Simulate records existing in DB from previous sessions up to DEMO_RUN_0005
    initializeDemoRuntimeContextSequence(5);
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0005");

    // Simulate: user loads demo for DEMO_RUN_0005
    // (records created with demo_context_id: "DEMO_RUN_0005")

    // User resets → advances to DEMO_RUN_0006
    const nextContext = advanceDemoContextId();
    expect(nextContext).toBe("DEMO_RUN_0006");
    expect(getCurrentDemoContextId()).toBe("DEMO_RUN_0006");

    // DEMO_RUN_0006 has no existing records → would correctly return EMPTY
  });
});
