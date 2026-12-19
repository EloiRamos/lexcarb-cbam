import { describe, it, expect } from "vitest";
import { validateNumericField } from "../../../src/app/components/EDRForm.js";

describe("validateNumericField", () => {
  it("blocks empty declared_value", () => {
    const result = validateNumericField("", "declared_value");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("declared_value");
      expect(result.error).toContain("required");
    }
  });

  it("blocks empty declared_emission_factor", () => {
    const result = validateNumericField("", "declared_emission_factor");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("declared_emission_factor");
      expect(result.error).toContain("required");
    }
  });

  it("blocks non-numeric declared_value", () => {
    const result = validateNumericField("abc", "declared_value");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("numeric");
    }
  });

  it("blocks non-numeric declared_emission_factor", () => {
    const result = validateNumericField("not-a-number", "declared_emission_factor");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("numeric");
    }
  });

  it("valid numeric string returns finite number", () => {
    const result = validateNumericField("42.5", "declared_value");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.parsed).toBe(42.5);
      expect(Number.isFinite(result.parsed)).toBe(true);
    }
  });

  it("valid integer string returns finite number", () => {
    const result = validateNumericField("100", "declared_emission_factor");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.parsed).toBe(100);
      expect(Number.isFinite(result.parsed)).toBe(true);
    }
  });

  it("does not default empty string to 0", () => {
    const result = validateNumericField("", "declared_value");
    expect(result.valid).toBe(false);
  });

  it("does not produce NaN for non-numeric input", () => {
    const result = validateNumericField("xyz", "declared_value");
    expect(result.valid).toBe(false);
  });

  it("does not produce NaN for whitespace-only input", () => {
    const result = validateNumericField("   ", "declared_value");
    expect(result.valid).toBe(false);
  });

  it("blocks Infinity", () => {
    const result = validateNumericField("Infinity", "declared_value");
    expect(result.valid).toBe(false);
  });

  it("blocks -Infinity", () => {
    const result = validateNumericField("-Infinity", "declared_value");
    expect(result.valid).toBe(false);
  });

  it("handles leading/trailing whitespace on valid number", () => {
    const result = validateNumericField("  3.14  ", "declared_value");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.parsed).toBe(3.14);
    }
  });

  it("handles zero as a valid finite number", () => {
    const result = validateNumericField("0", "declared_value");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.parsed).toBe(0);
      expect(Number.isFinite(result.parsed)).toBe(true);
    }
  });

  it("handles negative numbers as finite", () => {
    const result = validateNumericField("-5.5", "declared_value");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.parsed).toBe(-5.5);
    }
  });
});
