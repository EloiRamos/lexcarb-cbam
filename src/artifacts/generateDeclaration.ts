import type { DeclarationInput } from "./types.js";
import { CBAMProductDeclaration } from "../entities/CBAMProductDeclaration.js";

export function generateDeclaration(
  input: DeclarationInput,
): CBAMProductDeclaration {
  return new CBAMProductDeclaration({
    declaration_id: input.declaration_id,
    importer_id: input.importer_id,
    product_category: input.product_category,
    calculation_run_id: input.calculation_run.calculation_id,
    declared_inputs: input.calculation_run.input_values,
    computed_outputs: input.calculation_run.output_values,
    methodology_summary: input.methodology_summary,
    assumptions_summary: input.assumptions_summary,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
  });
}
