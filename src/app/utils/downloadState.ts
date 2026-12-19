export type DownloadState =
  | "idle"
  | "ready"
  | "downloading"
  | "success"
  | "failed"
  | "unavailable";

export interface DownloadStatus {
  readonly action: string;
  readonly state: DownloadState;
  readonly message: string;
}

export const INITIAL_DOWNLOAD_STATUS: DownloadStatus = {
  action: "",
  state: "idle",
  message: "",
};

export function makeUnavailableStatus(
  action: string,
  reason: string,
): DownloadStatus {
  return { action, state: "unavailable", message: reason };
}

export function makeDownloadingStatus(action: string): DownloadStatus {
  return { action, state: "downloading", message: `Generating ${action}...` };
}

export function makeSuccessStatus(action: string): DownloadStatus {
  return { action, state: "success", message: `${action} generated` };
}

export function makeFailedStatus(
  action: string,
  error?: string,
): DownloadStatus {
  return { action, state: "failed", message: error ?? `${action} failed` };
}

export type ArtifactRequirement = "filing" | "audit" | "both";

export function isActionAvailable(
  requirement: ArtifactRequirement,
  hasFiling: boolean,
  hasAudit: boolean,
): boolean {
  switch (requirement) {
    case "filing":
      return hasFiling;
    case "audit":
      return hasAudit;
    case "both":
      return hasFiling && hasAudit;
  }
}

export function availabilityLabel(
  requirement: ArtifactRequirement,
  hasFiling: boolean,
  hasAudit: boolean,
): string {
  if (isActionAvailable(requirement, hasFiling, hasAudit)) {
    return "SOURCE SELECTED";
  }
  const missing: string[] = [];
  if (requirement !== "audit" && !hasFiling) missing.push("filing output");
  if (requirement !== "filing" && !hasAudit) missing.push("audit package");
  return `SOURCE REQUIRED: ${missing.join(", ")}`;
}
