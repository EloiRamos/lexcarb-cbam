import { runExportPipeline } from "../export/runExportPipeline.js";
import type { ExportPipelineInput, ExportResult } from "./types.js";

export function routeExport(input: ExportPipelineInput): ExportResult {
  return runExportPipeline(input);
}
