import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  INITIAL_DOWNLOAD_STATUS,
  makeUnavailableStatus,
  makeDownloadingStatus,
  makeSuccessStatus,
  makeFailedStatus,
  isActionAvailable,
  availabilityLabel,
  type DownloadState,
} from "../../../src/app/utils/downloadState.js";

const EXPORT_PANEL_PATH = resolve(
  __dirname,
  "../../../src/app/components/ExportPanel.tsx",
);

function readExportPanelSource(): string {
  return readFileSync(EXPORT_PANEL_PATH, "utf-8");
}

describe("Download state machine", () => {
  it("initial state is idle", () => {
    expect(INITIAL_DOWNLOAD_STATUS.state).toBe("idle");
    expect(INITIAL_DOWNLOAD_STATUS.action).toBe("");
    expect(INITIAL_DOWNLOAD_STATUS.message).toBe("");
  });

  it("all six states are representable", () => {
    const states: DownloadState[] = [
      "idle",
      "ready",
      "downloading",
      "success",
      "failed",
      "unavailable",
    ];
    expect(states).toHaveLength(6);
    expect(new Set(states).size).toBe(6);
  });

  it("makeUnavailableStatus sets state and message", () => {
    const status = makeUnavailableStatus("Test Action", "Source required: filing output");
    expect(status.state).toBe("unavailable");
    expect(status.action).toBe("Test Action");
    expect(status.message).toBe("Source required: filing output");
  });

  it("makeDownloadingStatus sets state and message", () => {
    const status = makeDownloadingStatus("Test Action");
    expect(status.state).toBe("downloading");
    expect(status.action).toBe("Test Action");
    expect(status.message).toContain("Generating");
    expect(status.message).toContain("Test Action");
  });

  it("makeSuccessStatus sets state and message", () => {
    const status = makeSuccessStatus("Test Action");
    expect(status.state).toBe("success");
    expect(status.action).toBe("Test Action");
    expect(status.message).toContain("generated");
  });

  it("makeFailedStatus sets state and message with default error", () => {
    const status = makeFailedStatus("Test Action");
    expect(status.state).toBe("failed");
    expect(status.action).toBe("Test Action");
    expect(status.message).toContain("failed");
  });

  it("makeFailedStatus sets state and message with custom error", () => {
    const status = makeFailedStatus("Test Action", "Network error");
    expect(status.state).toBe("failed");
    expect(status.message).toBe("Network error");
  });
});

describe("Export package primary action behavior", () => {
  it("keeps the primary download label and click handler unchanged", () => {
    const source = readExportPanelSource();
    expect(source).toContain('`Download ${PACKAGE_LABEL}`');
    expect(source).toContain("onClick: handleExportZip");
  });

  it("does not mark the primary download button as a compact secondary action", () => {
    const source = readExportPanelSource();
    expect(source).toContain('className: "exp-primary-download"');
    expect(source).not.toContain('className: "exp-primary-download exp-secondary-action"');
  });
});

describe("isActionAvailable", () => {
  it("filing-only action: available when filing selected", () => {
    expect(isActionAvailable("filing", true, false)).toBe(true);
    expect(isActionAvailable("filing", true, true)).toBe(true);
  });

  it("filing-only action: unavailable when no filing selected", () => {
    expect(isActionAvailable("filing", false, false)).toBe(false);
    expect(isActionAvailable("filing", false, true)).toBe(false);
  });

  it("audit-only action: available when audit selected", () => {
    expect(isActionAvailable("audit", false, true)).toBe(true);
    expect(isActionAvailable("audit", true, true)).toBe(true);
  });

  it("audit-only action: unavailable when no audit selected", () => {
    expect(isActionAvailable("audit", false, false)).toBe(false);
    expect(isActionAvailable("audit", true, false)).toBe(false);
  });

  it("both action: available only when both selected", () => {
    expect(isActionAvailable("both", true, true)).toBe(true);
    expect(isActionAvailable("both", false, false)).toBe(false);
    expect(isActionAvailable("both", true, false)).toBe(false);
    expect(isActionAvailable("both", false, true)).toBe(false);
  });
});

describe("availabilityLabel", () => {
  it("returns SOURCE SELECTED when available", () => {
    expect(availabilityLabel("filing", true, false)).toBe("SOURCE SELECTED");
    expect(availabilityLabel("audit", false, true)).toBe("SOURCE SELECTED");
    expect(availabilityLabel("both", true, true)).toBe("SOURCE SELECTED");
  });

  it("returns SOURCE REQUIRED with missing sources for filing requirement", () => {
    const label = availabilityLabel("filing", false, true);
    expect(label).toContain("SOURCE REQUIRED");
    expect(label).toContain("filing output");
    expect(label).not.toContain("audit package");
  });

  it("returns SOURCE REQUIRED with missing sources for audit requirement", () => {
    const label = availabilityLabel("audit", true, false);
    expect(label).toContain("SOURCE REQUIRED");
    expect(label).toContain("audit package");
    expect(label).not.toContain("filing output");
  });

  it("returns SOURCE REQUIRED with all missing sources for both requirement", () => {
    const label = availabilityLabel("both", false, false);
    expect(label).toContain("SOURCE REQUIRED");
    expect(label).toContain("filing output");
    expect(label).toContain("audit package");
  });

  it("returns SOURCE REQUIRED with only filing for both requirement when only audit is missing", () => {
    const label = availabilityLabel("both", true, false);
    expect(label).toContain("SOURCE REQUIRED");
    expect(label).toContain("audit package");
    expect(label).not.toContain("filing output");
  });
});

describe("Download status transition correctness", () => {
  it("unavailable status always has a non-empty message", () => {
    const actions = ["Filing JSON", "Audit JSON", "Combined JSON", "Export Package"];
    for (const action of actions) {
      const status = makeUnavailableStatus(action, "Source required");
      expect(status.message.length).toBeGreaterThan(0);
    }
  });

  it("downloading status always contains action name", () => {
    const actions = ["Filing JSON", "Audit CSV", "Export Package"];
    for (const action of actions) {
      const status = makeDownloadingStatus(action);
      expect(status.message).toContain(action);
    }
  });

  it("success status always contains action name", () => {
    const actions = ["Filing PDF", "Combined XLSX"];
    for (const action of actions) {
      const status = makeSuccessStatus(action);
      expect(status.message).toContain(action);
    }
  });

  it("failed status always contains action name in default message", () => {
    const actions = ["Filing JSON", "Export Package"];
    for (const action of actions) {
      const status = makeFailedStatus(action);
      expect(status.message).toContain(action);
    }
  });
});
