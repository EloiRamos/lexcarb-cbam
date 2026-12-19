export const DEMO_FIXTURES = [
  {
    type: "FilingOutput" as const,
    path: "/fixtures/filing_output.sample.json",
    label: "Filing Output (sample)",
  },
  {
    type: "AuditEvidencePackage" as const,
    path: "/fixtures/audit_evidence_package.sample.json",
    label: "Audit Evidence Package (sample)",
  },
  {
    type: "Combined" as const,
    path: "/fixtures/combined.sample.json",
    label: "Combined (sample)",
  },
] as const;

export async function loadFixture(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load fixture: ${response.status}`);
  return response.text();
}
