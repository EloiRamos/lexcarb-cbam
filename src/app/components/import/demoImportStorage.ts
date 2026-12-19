import type { ImportResult } from "../../../import/index.js";

export type ArtifactType = "FilingOutput" | "AuditEvidencePackage" | "Combined";

const WORKSPACE_KEY = "lexcarb.demoImport.workspace";

const OLD_KEYS = [
  "lexcarb.demoImport.jsonText",
  "lexcarb.demoImport.sourceFileName",
  "lexcarb.demoImport.detectedType",
  "lexcarb.demoImport.importResult",
] as const;

const VALID_TYPES: readonly ArtifactType[] = ["FilingOutput", "AuditEvidencePackage", "Combined"];

export interface DemoImportWorkspaceArtifact {
  workspaceId: string;
  artifactType: ArtifactType;
  sourceFileName: string;
  primaryIds: {
    filingId: string | null;
    packageId: string | null;
  };
  jsonText: string;
  importResult: ImportResult<unknown>;
}

export interface DemoImportWorkspace {
  version: 1;
  nextSequence: number;
  selectedWorkspaceId: string | null;
  artifacts: DemoImportWorkspaceArtifact[];
}

function formatWorkspaceId(sequence: number): string {
  return `DEMO-IMPORT-${String(sequence).padStart(3, "0")}`;
}

function createEmptyWorkspace(): DemoImportWorkspace {
  return { version: 1, nextSequence: 1, selectedWorkspaceId: null, artifacts: [] };
}

function isValidArtifact(a: unknown): a is DemoImportWorkspaceArtifact {
  if (a === null || typeof a !== "object" || Array.isArray(a)) return false;
  const obj = a as Record<string, unknown>;
  const primaryIds = obj["primaryIds"];
  const importResult = obj["importResult"];
  if (
    primaryIds === null ||
    typeof primaryIds !== "object" ||
    Array.isArray(primaryIds)
  ) return false;
  const pids = primaryIds as Record<string, unknown>;
  const filingId = pids["filingId"];
  const packageId = pids["packageId"];
  return (
    typeof obj["workspaceId"] === "string" &&
    VALID_TYPES.includes(obj["artifactType"] as ArtifactType) &&
    typeof obj["sourceFileName"] === "string" &&
    (filingId === null || typeof filingId === "string") &&
    (packageId === null || typeof packageId === "string") &&
    typeof obj["jsonText"] === "string" &&
    importResult !== null &&
    typeof importResult === "object" &&
    !Array.isArray(importResult) &&
    typeof (importResult as Record<string, unknown>)["ok"] === "boolean"
  );
}

function isValidWorkspace(w: unknown): w is DemoImportWorkspace {
  if (w === null || typeof w !== "object" || Array.isArray(w)) return false;
  const obj = w as Record<string, unknown>;
  if (obj["version"] !== 1) return false;
  if (typeof obj["nextSequence"] !== "number" || obj["nextSequence"] < 1 || !Number.isInteger(obj["nextSequence"])) return false;
  if (obj["selectedWorkspaceId"] !== null && typeof obj["selectedWorkspaceId"] !== "string") return false;
  if (!Array.isArray(obj["artifacts"])) return false;
  return (obj["artifacts"] as unknown[]).every(isValidArtifact);
}

export function migrateOldKeys(): void {
  for (const key of OLD_KEYS) {
    if (localStorage.getItem(key) !== null) {
      localStorage.removeItem(key);
    }
  }
}

export function getWorkspace(): DemoImportWorkspace | null {
  const raw = localStorage.getItem(WORKSPACE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (isValidWorkspace(parsed)) return parsed;
  } catch {
    // malformed JSON
  }
  localStorage.removeItem(WORKSPACE_KEY);
  return null;
}

function writeWorkspace(workspace: DemoImportWorkspace): void {
  try {
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
  } catch {
    // quota exceeded — best-effort
  }
}

export function saveArtifactToWorkspace(
  artifactType: ArtifactType,
  sourceFileName: string,
  primaryIds: { filingId: string | null; packageId: string | null },
  jsonText: string,
  importResult: ImportResult<unknown>,
): DemoImportWorkspace {
  const workspace = getWorkspace() ?? createEmptyWorkspace();
  const workspaceId = formatWorkspaceId(workspace.nextSequence);
  const artifact: DemoImportWorkspaceArtifact = {
    workspaceId,
    artifactType,
    sourceFileName,
    primaryIds,
    jsonText,
    importResult,
  };
  workspace.artifacts = [...workspace.artifacts, artifact];
  workspace.selectedWorkspaceId = workspaceId;
  workspace.nextSequence = workspace.nextSequence + 1;
  writeWorkspace(workspace);
  return workspace;
}

export function selectArtifact(workspaceId: string): DemoImportWorkspace | null {
  const workspace = getWorkspace();
  if (!workspace) return null;
  const found = workspace.artifacts.some(a => a.workspaceId === workspaceId);
  if (!found) return workspace;
  workspace.selectedWorkspaceId = workspaceId;
  writeWorkspace(workspace);
  return workspace;
}

export function deselectArtifact(): DemoImportWorkspace | null {
  const workspace = getWorkspace();
  if (!workspace) return null;
  workspace.selectedWorkspaceId = null;
  writeWorkspace(workspace);
  return workspace;
}

export function clearWorkspace(): void {
  localStorage.removeItem(WORKSPACE_KEY);
}
