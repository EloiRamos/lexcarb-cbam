import { DecisionLogEntry } from "../entities/DecisionLogEntry.js";
import type { DecisionRecordInput } from "./types.js";

export function recordDecision(input: DecisionRecordInput): DecisionLogEntry {
  return new DecisionLogEntry(input);
}
