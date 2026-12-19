import { AuthorizationRecord } from "../entities/AuthorizationRecord.js";
import type { AuthorizationRecordInput } from "./types.js";

export function recordAuthorization(input: AuthorizationRecordInput): AuthorizationRecord {
  return new AuthorizationRecord(input);
}
