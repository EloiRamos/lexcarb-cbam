import React from "react";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";
import { formatDisplayLabel } from "../../utils/formatDisplayLabel.js";

export const EDR_FIELDS: readonly {
  readonly name: string;
  readonly nullable: boolean;
  readonly numeric: boolean;
}[] = [
  { name: "record_id", nullable: false, numeric: false },
  { name: "importer_id", nullable: false, numeric: false },
  { name: "supplier_id", nullable: false, numeric: false },
  { name: "declared_value", nullable: false, numeric: true },
  { name: "declared_unit", nullable: false, numeric: false },
  { name: "declared_source_type", nullable: false, numeric: false },
  { name: "declared_emission_factor", nullable: false, numeric: true },
  { name: "declared_emission_factor_unit", nullable: false, numeric: false },
  { name: "declared_emission_factor_source", nullable: false, numeric: false },
  { name: "declared_result_unit", nullable: false, numeric: false },
  { name: "declaration_timestamp", nullable: false, numeric: false },
  { name: "supersedes_record_id", nullable: true, numeric: false },
  { name: "superseded_at", nullable: true, numeric: false },
] as const;

export const NON_NULLABLE_FIELDS = EDR_FIELDS.filter(f => !f.nullable).map(f => f.name);
export const NUMERIC_FIELDS = EDR_FIELDS.filter(f => f.numeric).map(f => f.name);
const EDR_FIELD_NAMES = new Set(EDR_FIELDS.map(field => field.name));
const LEGACY_FIELD_ALIASES: Readonly<Record<string, string>> = {
  supersedes_at: "superseded_at",
};

export type ColumnMapping = Readonly<Record<number, string | null>>;

function normalizeFieldName(field: string): string {
  const normalized = field.toLowerCase().trim();
  return LEGACY_FIELD_ALIASES[normalized] ?? normalized;
}

export function normalizeColumnMapping(mapping: ColumnMapping): ColumnMapping {
  const normalized: Record<number, string | null> = {};
  const usedFields = new Set<string>();
  const sortedIndexes = Object.keys(mapping)
    .map((key) => Number(key))
    .filter((key) => Number.isInteger(key))
    .sort((a, b) => a - b);

  for (const index of sortedIndexes) {
    const rawField = mapping[index];
    if (rawField == null) {
      normalized[index] = null;
      continue;
    }
    const mappedField = normalizeFieldName(rawField);
    if (!EDR_FIELD_NAMES.has(mappedField) || usedFields.has(mappedField)) {
      normalized[index] = null;
      continue;
    }
    normalized[index] = mappedField;
    usedFields.add(mappedField);
  }

  return normalized;
}

const S = {
  table: {
    borderCollapse: "collapse" as const,
    width: "100%",
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    borderSpacing: 0,
    minWidth: 0,
    tableLayout: "fixed" as const,
  } as React.CSSProperties,
  th: {
    borderBottom: `1px solid ${colors.line}`,
    padding: `${spacing[3]} ${spacing[3]}`,
    background: colors.paper2,
    textAlign: "left" as const,
    fontWeight: typography.fontWeight.medium,
    fontSize: "11px",
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.wider,
    color: colors.inkSoft,
    whiteSpace: "nowrap" as const,
    overflowWrap: "anywhere",
  } as React.CSSProperties,
  td: {
    borderBottom: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[3]}`,
    color: colors.ink,
    fontSize: typography.fontSize.sm,
    overflowWrap: "anywhere",
  } as React.CSSProperties,
  select: {
    width: "100%",
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    padding: `0 ${spacing[2]}`,
    height: "36px",
    border: `1px solid ${colors.line}`,
    borderRadius: borderRadius.md,
    background: colors.paper,
    color: colors.ink,
    appearance: "none",
    WebkitAppearance: "none",
    outline: "none",
    minWidth: 0,
  } as React.CSSProperties,
  indicator: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkMute,
    marginBottom: spacing[3] as string,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
};

export function autoAlignHeaders(headers: readonly string[]): ColumnMapping {
  const mapping: Record<number, string | null> = {};
  const usedFields = new Set<string>();

  for (let i = 0; i < headers.length; i++) {
    const normalized = normalizeFieldName(headers[i]!);
    let matched: string | null = null;
    for (const field of EDR_FIELDS) {
      if (normalized === field.name && !usedFields.has(field.name)) {
        matched = field.name;
        break;
      }
    }
    if (matched) {
      mapping[i] = matched;
      usedFields.add(matched);
    } else {
      mapping[i] = null;
    }
  }

  return mapping;
}

interface ColumnMapperProps {
  headers: readonly string[];
  mapping: ColumnMapping;
  onMappingChange: (mapping: ColumnMapping) => void;
}

export function ColumnMapper({ headers, mapping, onMappingChange }: ColumnMapperProps): React.ReactElement {
  const normalizedMapping = normalizeColumnMapping(mapping);
  const completeness = structuralCompletenessCount(normalizedMapping);

  const handleChange = (colIndex: number, value: string) => {
    const target = value === "__skip__" ? null : value;
    const updated: ColumnMapping = { ...normalizedMapping, [colIndex]: target };
    onMappingChange(normalizeColumnMapping(updated));
  };

  return React.createElement(Section, { title: "COLUMN MAPPING", style: { marginBottom: 0, minWidth: 0 } },
    React.createElement("div", { style: S.indicator },
      `${completeness.filled}/${completeness.total} fields assigned`,
    ),
    React.createElement("div", { style: { overflowX: "auto", minWidth: 0 } },
      React.createElement("table", { style: S.table },
        React.createElement("thead", null,
          React.createElement("tr", null,
            React.createElement("th", { style: S.th }, "Source Column"),
            React.createElement("th", { style: S.th }, "EDR Field"),
          ),
        ),
        React.createElement("tbody", null,
          ...headers.map((header, i) => {
            const currentMapping = normalizedMapping[i] ?? null;
            const usedFields = new Set(
              Object.entries(normalizedMapping)
                .filter(([k, v]) => v !== null && Number(k) !== i)
                .map(([, v]) => v),
            );

            return React.createElement("tr", { key: i },
              React.createElement("td", { style: S.td }, header),
              React.createElement("td", { style: S.td },
                React.createElement("select", {
                  style: S.select,
                  value: currentMapping ?? "__skip__",
                  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => handleChange(i, e.target.value),
                },
                  React.createElement("option", { value: "__skip__" }, "\u2014 skip \u2014"),
                  ...EDR_FIELDS.map(field => {
                    const isUsed = usedFields.has(field.name) && currentMapping !== field.name;
                    return React.createElement("option", {
                      key: field.name,
                      value: field.name,
                      disabled: isUsed,
                    }, formatDisplayLabel(field.name) + (isUsed ? " (mapped)" : ""));
                  }),
                ),
              ),
            );
          }),
        ),
      ),
    ),
  );
}

export function isStructurallyComplete(mapping: ColumnMapping): boolean {
  const mappedFields = new Set(
    Object.values(mapping).filter((v): v is string => v !== null),
  );
  return NON_NULLABLE_FIELDS.every(f => mappedFields.has(f));
}

export function structuralCompletenessCount(mapping: ColumnMapping): { filled: number; total: number } {
  const mappedFields = new Set(
    Object.values(mapping).filter((v): v is string => v !== null),
  );
  return {
    filled: NON_NULLABLE_FIELDS.filter(f => mappedFields.has(f)).length,
    total: NON_NULLABLE_FIELDS.length,
  };
}
