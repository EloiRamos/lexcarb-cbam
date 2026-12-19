import { OverrideJustificationRecord } from "../entities/OverrideJustificationRecord.js";
import type { OverrideRecordInput } from "./types.js";

export function recordOverride(input: OverrideRecordInput): OverrideJustificationRecord {
  return new OverrideJustificationRecord(input);
}
