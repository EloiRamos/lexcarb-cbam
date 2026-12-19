const ACRONYMS = new Set([
  "EDR",
  "EU",
  "CBAM",
  "JSON",
  "CSV",
  "PDF",
  "ZIP",
  "API",
  "ID",
  "UTC",
]);

export function formatDisplayLabel(input: string | null | undefined): string {
  if (input === null || input === undefined) return "";
  const trimmed = input.trim();
  if (trimmed === "") return "";

  return trimmed
    .split("_")
    .map((word) => {
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      if (upper === "CO2E") return "CO2e";
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}
