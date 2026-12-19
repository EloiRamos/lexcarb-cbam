import React, { useState, useCallback, useMemo } from "react";
import { useApi } from "../hooks/useApi.js";
import { Section } from "./ui/Card.js";
import { Field } from "./ui/Input.js";
import { colors, spacing, borderRadius, typography } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";
import { EXAMPLE_DATASETS } from "../data/exampleDatasets.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

export function validateNumericField(rawValue: string, fieldName: string): { valid: true; parsed: number } | { valid: false; error: string } {
  const trimmed = rawValue.trim();
  if (trimmed === "") {
    return { valid: false, error: `${fieldName}: value required` };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { valid: false, error: `${fieldName}: numeric value required` };
  }
  return { valid: true, parsed };
}

function isDuplicateRecordIdError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const message = err.message.toLowerCase();
  return message.includes("duplicate key")
    || message.includes("already exists")
    || message.includes("record_id");
}

const RESPONSIVE_CSS = `
.edf-screen-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 20px;
  align-items: start;
}
.edf-field-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.edf-button-row {
  display: flex;
  gap: 16px;
}
.edf-button-row select,
.edf-button-row button {
  flex-shrink: 0;
}
@media (max-width: 1023px) {
  .edf-field-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .edf-button-row {
    flex-wrap: wrap;
    gap: 10px;
  }
}
@media (max-width: 767px) {
  .edf-screen-head {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  .edf-screen-head .edf-meta {
    text-align: left;
  }
  .edf-screen-head .edf-title {
    font-size: 20px;
  }
  .edf-field-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .edf-button-row {
    flex-wrap: wrap;
    gap: 8px;
  }
  .edf-button-row select {
    width: 100%;
  }
  .edf-button-row button {
    flex: 1 1 auto;
    min-width: 0;
  }
  /* mobile tap target reference: min-height: 42px */
  .edf-actions-wrap {
    padding: 8px 12px;
  }
}
`;

const S = {
  container: {
    maxWidth: '100%',
    width: '100%',
    minWidth: 0,
  } as React.CSSProperties,
  screenHead: {
    marginBottom: '16px',
    paddingBottom: '14px',
    borderBottom: `1px solid ${colors.line}`,
  } as React.CSSProperties,
  eyebrow: {
    fontSize: typography.fontSize.xs,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.18em',
    color: colors.inkMute,
    fontWeight: 600,
    marginBottom: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  } as React.CSSProperties,
  eyebrowNum: {
    background: colors.paper2,
    border: `1px solid ${colors.lineStrong}`,
    padding: '2px 6px',
    borderRadius: '3px',
    color: colors.inkSoft,
    fontFamily: typography.fontFamily.mono,
    fontWeight: 500,
  } as React.CSSProperties,
  screenTitle: {
    fontSize: '26px',
    lineHeight: '1.12',
    fontWeight: 600,
    letterSpacing: '-0.02em',
    margin: 0,
    color: colors.ink,
    fontFamily: typography.fontFamily.sans,
  } as React.CSSProperties,
  screenMeta: {
    textAlign: 'right' as const,
    fontFamily: typography.fontFamily.mono,
    fontSize: '11px',
    color: colors.inkMute,
    lineHeight: '1.8',
    fontVariantNumeric: 'tabular-nums',
    minWidth: 0,
    overflowWrap: 'anywhere',
  } as React.CSSProperties,
  fieldGrid: {
    minWidth: 0,
  } as React.CSSProperties,
  buttonRow: {
    marginTop: '14px',
    padding: '12px 16px',
    borderTop: `1px solid ${colors.line}`,
    background: colors.paper2,
    minWidth: 0,
    borderBottom: `1px solid ${colors.line}`,
  } as React.CSSProperties,
  buttonPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    fontFamily: typography.fontFamily.sans,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: typography.letterSpacing.wider,
    textTransform: 'uppercase' as const,
    color: colors.textInverse,
    background: colors.ink,
    border: 'none',
    borderRadius: borderRadius.md,
    cursor: 'pointer',
    transition: 'background 0.12s',
    minWidth: 0,
  } as React.CSSProperties,
  buttonSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    fontFamily: typography.fontFamily.sans,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: typography.letterSpacing.wider,
    textTransform: 'uppercase' as const,
    color: colors.inkSoft,
    background: colors.paper,
    border: `1px solid ${colors.lineStrong}`,
    borderRadius: borderRadius.md,
    cursor: 'pointer',
    transition: 'background 0.12s, border-color 0.12s',
    minWidth: 0,
  } as React.CSSProperties,
  buttonNeutral: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    fontFamily: typography.fontFamily.sans,
    fontSize: '12px',
    fontWeight: 500,
    letterSpacing: typography.letterSpacing.wider,
    textTransform: 'uppercase' as const,
    color: colors.inkMute,
    background: 'transparent',
    border: `1px solid ${colors.line}`,
    borderRadius: borderRadius.md,
    cursor: 'pointer',
    transition: 'background 0.12s, border-color 0.12s, color 0.12s',
    minWidth: 0,
  } as React.CSSProperties,
  status: {
    marginTop: 0,
    padding: '12px 16px',
    fontFamily: typography.fontFamily.mono,
    fontSize: '12px',
    color: colors.inkSoft,
    background: colors.paper2,
    borderTop: `1px solid ${colors.line}`,
    minWidth: 0,
    overflowWrap: 'anywhere',
  } as React.CSSProperties,
  optionalSection: {
    marginTop: '8px',
  } as React.CSSProperties,
  fieldAux: {
    fontSize: typography.fontSize.xs,
    color: colors.inkMute,
    fontFamily: typography.fontFamily.mono,
    fontWeight: 400,
  } as React.CSSProperties,
};

interface FieldDef {
  readonly name: string;
  readonly hint: string;
  readonly type?: "number";
}

const FIELDS: readonly FieldDef[] = [
  { name: "record_id", hint: "EDR-{hex32}" },
  { name: "importer_id", hint: "Free text" },
  { name: "supplier_id", hint: "Free text" },
  { name: "declared_value", hint: "Numeric", type: "number" },
  { name: "declared_unit", hint: "e.g. tonnes, MWh" },
  { name: "declared_source_type", hint: "e.g. direct, indirect" },
  { name: "declared_emission_factor", hint: "Numeric", type: "number" },
  { name: "declared_emission_factor_unit", hint: "e.g. tCO2/tonne" },
  { name: "declared_emission_factor_source", hint: "e.g. Synthetic factor set" },
  { name: "declared_result_unit", hint: "e.g. tCO2" },
  { name: "declaration_timestamp", hint: "ISO-8601 UTC" },
];

const OPTIONAL_FIELDS: readonly FieldDef[] = [
  { name: "supersedes_record_id", hint: "EDR ID to supersede" },
  { name: "superseded_at", hint: "ISO-8601 UTC" },
];

export function EDRForm(): React.ReactElement {
  const api = useApi();
  const [status, setStatus] = useState<string | null>(null);
  const [selectedExampleId, setSelectedExampleId] = useState<string>(EXAMPLE_DATASETS[0]!.id);
  const [recordId, setRecordId] = useState("");
  const [importerId, setImporterId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [declaredValue, setDeclaredValue] = useState("");
  const [declaredUnit, setDeclaredUnit] = useState("");
  const [declaredSourceType, setDeclaredSourceType] = useState("");
  const [declaredEmissionFactor, setDeclaredEmissionFactor] = useState("");
  const [declaredEmissionFactorUnit, setDeclaredEmissionFactorUnit] = useState("");
  const [declaredEmissionFactorSource, setDeclaredEmissionFactorSource] = useState("");
  const [declaredResultUnit, setDeclaredResultUnit] = useState("");
  const [declarationTimestamp, setDeclarationTimestamp] = useState("");
  const [supersedesRecordId, setSupersedesRecordId] = useState("");
  const [supersededAt, setSupersededAt] = useState("");

  const filledCount = useMemo(() =>
    [recordId, importerId, supplierId, declaredValue, declaredUnit, declaredSourceType, declaredEmissionFactor, declaredEmissionFactorUnit, declaredEmissionFactorSource, declaredResultUnit, declarationTimestamp].filter(v => v !== "").length,
    [recordId, importerId, supplierId, declaredValue, declaredUnit, declaredSourceType, declaredEmissionFactor, declaredEmissionFactorUnit, declaredEmissionFactorSource, declaredResultUnit, declarationTimestamp]
  );

  const handleSubmit = useCallback(async () => {
    try {
      setStatus(null);
      const valueResult = validateNumericField(declaredValue, "declared_value");
      if (!valueResult.valid) {
        setStatus(valueResult.error);
        return;
      }
      const factorResult = validateNumericField(declaredEmissionFactor, "declared_emission_factor");
      if (!factorResult.valid) {
        setStatus(factorResult.error);
        return;
      }
      await api.createEdr({
        record_id: recordId,
        importer_id: importerId,
        supplier_id: supplierId,
        declared_value: valueResult.parsed,
        declared_unit: declaredUnit,
        declared_source_type: declaredSourceType,
        declared_emission_factor: factorResult.parsed,
        declared_emission_factor_unit: declaredEmissionFactorUnit,
        declared_emission_factor_source: declaredEmissionFactorSource,
        declared_result_unit: declaredResultUnit,
        declaration_timestamp: declarationTimestamp,
        supersedes_record_id: supersedesRecordId || null,
        superseded_at: supersededAt || null,
      });
      setStatus(`Created: ${recordId}`);
      window.dispatchEvent(new CustomEvent('edr-record-created'));
    } catch (e) {
      if (isDuplicateRecordIdError(e)) {
        setStatus("Record ID already exists");
        return;
      }
      setStatus(`Error: ${e instanceof Error ? e.message : "Unknown"}`);
    }
  }, [api, recordId, importerId, supplierId, declaredValue, declaredUnit, declaredSourceType, declaredEmissionFactor, declaredEmissionFactorUnit, declaredEmissionFactorSource, declaredResultUnit, declarationTimestamp, supersedesRecordId, supersededAt]);

  const handleFillExample = useCallback(() => {
    const dataset = EXAMPLE_DATASETS.find(d => d.id === selectedExampleId);
    if (!dataset) return;
    setRecordId("");
    setImporterId("");
    setSupplierId("");
    setDeclaredValue("");
    setDeclaredUnit("");
    setDeclaredSourceType("");
    setDeclaredEmissionFactor("");
    setDeclaredEmissionFactorUnit("");
    setDeclaredEmissionFactorSource("");
    setDeclaredResultUnit("");
    setDeclarationTimestamp("");
    setSupersedesRecordId("");
    setSupersededAt("");
    setRecordId(dataset.data.record_id);
    setImporterId(dataset.data.importer_id);
    setSupplierId(dataset.data.supplier_id);
    setDeclaredValue(dataset.data.declared_value);
    setDeclaredUnit(dataset.data.declared_unit);
    setDeclaredSourceType(dataset.data.declared_source_type);
    setDeclaredEmissionFactor(dataset.data.declared_emission_factor);
    setDeclaredEmissionFactorUnit(dataset.data.declared_emission_factor_unit);
    setDeclaredEmissionFactorSource(dataset.data.declared_emission_factor_source);
    setDeclaredResultUnit(dataset.data.declared_result_unit);
    setDeclarationTimestamp(dataset.data.declaration_timestamp);
    setSupersedesRecordId(dataset.data.supersedes_record_id);
    setStatus(null);
  }, [selectedExampleId]);

  const handleClearFields = useCallback(() => {
    setRecordId("");
    setImporterId("");
    setSupplierId("");
    setDeclaredValue("");
    setDeclaredUnit("");
    setDeclaredSourceType("");
    setDeclaredEmissionFactor("");
    setDeclaredEmissionFactorUnit("");
    setDeclaredEmissionFactorSource("");
    setDeclaredResultUnit("");
    setDeclarationTimestamp("");
    setSupersedesRecordId("");
    setSupersededAt("");
    setStatus(null);
  }, []);

  return React.createElement('div', { style: S.container },
    React.createElement('style', null, RESPONSIVE_CSS),
    React.createElement('header', { style: S.screenHead, className: 'edf-screen-head' },
      React.createElement('div', null,
        React.createElement('div', { style: S.eyebrow },
          React.createElement('span', { style: S.eyebrowNum }, '01'),
          'New Record'
        ),
        React.createElement('h1', { style: S.screenTitle, className: 'edf-title' }, 'CREATE EMISSIONS DATA RECORD'),
      ),
      React.createElement('div', { style: S.screenMeta, className: 'edf-meta' },
        React.createElement('div', null,
          React.createElement('span', { style: { color: colors.inkFaint } }, 'Fields filled: '),
          React.createElement('span', { style: { color: colors.ink } }, `${filledCount}/11`),
        ),
      ),
    ),

    React.createElement(SectionAny, { title: 'Identity' },
      React.createElement('div', { style: S.fieldGrid, className: 'edf-field-grid edf-fields-group' },
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[0]!.name),
          hint: FIELDS[0]!.hint,
          value: recordId,
          onChange: setRecordId,
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[1]!.name),
          hint: FIELDS[1]!.hint,
          value: importerId,
          onChange: setImporterId,
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[2]!.name),
          hint: FIELDS[2]!.hint,
          value: supplierId,
          onChange: setSupplierId,
        }),
      ),
    ),

    React.createElement(SectionAny, { title: 'Emissions Declaration' },
      React.createElement('div', { style: S.fieldGrid, className: 'edf-field-grid edf-fields-group' },
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[3]!.name),
          hint: FIELDS[3]!.hint,
          value: declaredValue,
          onChange: setDeclaredValue,
          type: "number",
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[4]!.name),
          hint: FIELDS[4]!.hint,
          value: declaredUnit,
          onChange: setDeclaredUnit,
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[5]!.name),
          hint: FIELDS[5]!.hint,
          value: declaredSourceType,
          onChange: setDeclaredSourceType,
        }),
      ),
    ),

    React.createElement(SectionAny, { title: 'Emission Factor' },
      React.createElement('div', { style: S.fieldGrid, className: 'edf-field-grid edf-fields-group' },
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[6]!.name),
          hint: FIELDS[6]!.hint,
          value: declaredEmissionFactor,
          onChange: setDeclaredEmissionFactor,
          type: "number",
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[7]!.name),
          hint: FIELDS[7]!.hint,
          value: declaredEmissionFactorUnit,
          onChange: setDeclaredEmissionFactorUnit,
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[8]!.name),
          hint: FIELDS[8]!.hint,
          value: declaredEmissionFactorSource,
          onChange: setDeclaredEmissionFactorSource,
        }),
      ),
    ),

    React.createElement(SectionAny, { title: 'Output & Timing' },
      React.createElement('div', { style: S.fieldGrid, className: 'edf-field-grid edf-fields-group' },
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[9]!.name),
          hint: FIELDS[9]!.hint,
          value: declaredResultUnit,
          onChange: setDeclaredResultUnit,
        }),
        React.createElement(Field, {
          label: formatDisplayLabel(FIELDS[10]!.name),
          hint: FIELDS[10]!.hint,
          value: declarationTimestamp,
          onChange: setDeclarationTimestamp,
        }),
      ),
    ),

    // Supersede Section (Optional)
      React.createElement('div', { style: S.optionalSection },
        React.createElement(SectionAny, { title: 'Supersede', aux: 'Optional' },
          React.createElement('div', { style: { maxWidth: '320px', minWidth: 0, width: '100%' } },
            React.createElement(Field, {
              label: formatDisplayLabel(OPTIONAL_FIELDS[0]!.name),
              hint: OPTIONAL_FIELDS[0]!.hint,
              value: supersedesRecordId,
              onChange: setSupersedesRecordId,
            }),
            React.createElement(Field, {
              label: formatDisplayLabel(OPTIONAL_FIELDS[1]!.name),
              hint: OPTIONAL_FIELDS[1]!.hint,
              value: supersededAt,
              onChange: setSupersededAt,
            }),
          ),
        ),
    ),

    React.createElement('div', { style: { background: colors.paper, border: `1px solid ${colors.line}`, borderRadius: borderRadius.lg, overflow: 'hidden', boxShadow: `0 1px 0 rgba(10,15,28,0.02)`, marginTop: '10px' } },
      React.createElement('div', { style: S.buttonRow, className: 'edf-button-row edf-actions-wrap' },
        React.createElement('select', {
          className: 'edf-action-select',
          value: selectedExampleId,
          onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setSelectedExampleId(e.target.value),
          style: {
            fontFamily: typography.fontFamily.mono,
            fontSize: '13px',
            padding: '7px 10px',
            border: `1px solid ${colors.lineStrong}`,
            borderRadius: borderRadius.md,
            background: colors.paper,
            color: colors.ink,
            minWidth: 0,
            cursor: 'pointer',
          },
        },
          ...EXAMPLE_DATASETS.map(ds =>
            React.createElement('option', { key: ds.id, value: ds.id }, `${ds.id}: ${ds.name}`)
          ),
        ),
        React.createElement('button', {
          className: 'edf-action-button',
          style: S.buttonSecondary,
          onClick: handleFillExample,
          onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.background = colors.paper2;
            e.currentTarget.style.borderColor = colors.inkMute;
          },
          onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.background = colors.paper;
            e.currentTarget.style.borderColor = colors.lineStrong;
          },
        }, 'Load Example'),
        React.createElement('button', {
          className: 'edf-action-button',
          style: S.buttonNeutral,
          onClick: handleClearFields,
          onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.background = colors.paper2;
            e.currentTarget.style.borderColor = colors.lineStrong;
            e.currentTarget.style.color = colors.inkSoft;
          },
          onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = colors.line;
            e.currentTarget.style.color = colors.inkMute;
          },
        }, 'Clear Fields'),
        React.createElement('button', {
          className: 'edf-action-button',
          style: S.buttonPrimary,
          onClick: handleSubmit,
          onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.background = colors.inkSoft;
          },
          onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.background = colors.ink;
          },
        }, 'Confirm Record'),
      ),
      status && React.createElement('div', { style: S.status }, status),
    ),
  );
}
