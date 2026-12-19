import { recordDecision } from "../governance/recordDecision.js";
import { recordAuthorization } from "../governance/recordAuthorization.js";
import { recordOverride } from "../governance/recordOverride.js";
import type {
  DecisionRouteInput,
  AuthorizationRouteInput,
  OverrideRouteInput,
} from "./types.js";
import type {
  DecisionLogEntry,
  AuthorizationRecord,
  OverrideJustificationRecord,
} from "./types.js";

export function routeRecordDecision(input: DecisionRouteInput): DecisionLogEntry {
  return recordDecision(input);
}

export function routeRecordAuthorization(input: AuthorizationRouteInput): AuthorizationRecord {
  return recordAuthorization(input);
}

export function routeRecordOverride(input: OverrideRouteInput): OverrideJustificationRecord {
  return recordOverride(input);
}
