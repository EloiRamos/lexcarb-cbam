import { EmissionsDataRecord } from "../entities/EmissionsDataRecord.js";
import type { EDRCreateInput } from "./types.js";
import type { EmissionsDataRecord as EDRType } from "./types.js";

export function routeCreateEDR(input: EDRCreateInput): EDRType {
  return new EmissionsDataRecord(input);
}
