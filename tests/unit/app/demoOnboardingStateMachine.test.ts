import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const appSource = readFileSync(new URL("../../../src/app/App.tsx", import.meta.url), "utf-8");

describe("demo onboarding state machine", () => {
  it("declares required operational states", () => {
    expect(appSource.includes('"IDLE"')).toBe(true);
    expect(appSource.includes('"LOADING_DEMO"')).toBe(true);
    expect(appSource.includes('"LOAD_SUCCESS"')).toBe(true);
    expect(appSource.includes('"LOAD_ERROR"')).toBe(true);
    expect(appSource.includes('"RESETTING"')).toBe(true);
    expect(appSource.includes('"RESET_SUCCESS"')).toBe(true);
    expect(appSource.includes('"RESET_ERROR"')).toBe(true);
    expect(appSource.includes('"UNAUTHENTICATED"')).toBe(true);
  });

  it("enforces in-flight guard for demo load", () => {
    expect(appSource.includes("if (isLoadingDemoDataset || isResettingDemoRuntime) {")).toBe(true);
  });

  it("enforces in-flight guard for reset", () => {
    const resetSectionStart = appSource.indexOf("const handleDemoResetRuntime = async (): Promise<void> => {");
    const resetSectionEnd = appSource.indexOf("const resetDemoLabel", resetSectionStart);
    const resetSection = appSource.slice(resetSectionStart, resetSectionEnd);
    expect(resetSection.includes("if (isLoadingDemoDataset || isResettingDemoRuntime) {")).toBe(true);
  });

  it("keeps post-action refresh barrier for load and reset", () => {
    const loadSectionStart = appSource.indexOf("const handleOnboardingLoadDemoDataset = async (): Promise<void> => {");
    const loadSectionEnd = appSource.indexOf("const handleDemoResetRuntime", loadSectionStart);
    const loadSection = appSource.slice(loadSectionStart, loadSectionEnd);
    expect(loadSection.includes("await api.runDemoLoadAtomic();")).toBe(true);
    expect(loadSection.includes("const refreshed = await loadWorkspaceState();")).toBe(true);

    const resetSectionStart = appSource.indexOf("const handleDemoResetRuntime = async (): Promise<void> => {");
    const resetSectionEnd = appSource.indexOf("const resetDemoLabel", resetSectionStart);
    const resetSection = appSource.slice(resetSectionStart, resetSectionEnd);
    expect(resetSection.includes("await api.runDemoResetRuntime();")).toBe(true);
    expect(resetSection.includes("const refreshed = await loadWorkspaceState();")).toBe(true);
  });
});
