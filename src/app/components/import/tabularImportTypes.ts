export type TabularImportBatch = {
  readonly batchId: string;
  readonly sourceFileName: string;
  readonly sourceFormat: "CSV" | "XLSX";
  readonly rowCount: number;
  readonly mappedFields: ReadonlyArray<{
    readonly sourceColumn: string;
    readonly targetField: string | null;
  }>;
  readonly rows: ReadonlyArray<Record<string, string>>;
};

export type BatchArtifactLink = {
  readonly batchId: string;
  readonly workspaceId: string;
  readonly artifactType: "FilingOutput" | "AuditEvidencePackage" | "Combined";
};
