import type { DLE_Id, AUTH_Id, OVR_Id, Timestamp } from "../core/types.js";

export interface DecisionRecordInput {
  readonly log_id: DLE_Id;
  readonly actor_role: string;
  readonly action_type: string;
  readonly action_description: string;
  readonly justification_text: string | null;
  readonly entity_reference_id: string | null;
  readonly entity_reference_type: string | null;
  readonly timestamp: Timestamp;
}

export interface AuthorizationRecordInput {
  readonly authorization_id: AUTH_Id;
  readonly actor_role: string;
  readonly action_type: string;
  readonly target_entity_id: string;
  readonly target_entity_type: string;
  readonly timestamp: Timestamp;
}

export interface OverrideRecordInput {
  readonly override_id: OVR_Id;
  readonly actor_role: string;
  readonly justification_text: string;
  readonly target_entity_id: string;
  readonly target_entity_type: string;
  readonly timestamp: Timestamp;
}
