import { generateDeclaration } from "../artifacts/generateDeclaration.js";
import type { DeclarationRouteInput } from "./types.js";
import type { CBAMProductDeclaration } from "./types.js";

export function routeGenerateDeclaration(input: DeclarationRouteInput): CBAMProductDeclaration {
  return generateDeclaration({
    calculation_run: input.calculation_run,
    declaration_id: input.declaration_id,
    created_at: input.created_at,
    supersedes_record_id: input.supersedes_record_id ?? null,
    superseded_at: input.superseded_at ?? null,
    importer_id: input.importer_id,
    product_category: input.product_category,
    methodology_summary: input.methodology_summary,
    assumptions_summary: input.assumptions_summary,
  });
}
