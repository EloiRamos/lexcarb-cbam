export function normalizeScalarForDisplay(s: string): string {
  return s.replace(/(\d+)\.(\d+)/g, (_, intPart: string, decPart: string) => {
    const stripped = decPart.replace(/0+$/, "");
    return stripped.length > 0 ? `${intPart}.${stripped}` : intPart;
  });
}
