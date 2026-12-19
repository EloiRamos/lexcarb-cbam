import type { DLE_Id, Timestamp } from "../core/types.js";

export class DecisionLogEntry {
  readonly log_id: DLE_Id;
  readonly actor_role: string;
  readonly action_type: string;
  readonly action_description: string;
  readonly justification_text: string | null;
  readonly entity_reference_id: string | null;
  readonly entity_reference_type: string | null;
  readonly timestamp: Timestamp;

  constructor(init: Readonly<{
    log_id: DLE_Id;
    actor_role: string;
    action_type: string;
    action_description: string;
    justification_text: string | null;
    entity_reference_id: string | null;
    entity_reference_type: string | null;
    timestamp: Timestamp;
  }>) {
    this.log_id = init.log_id;
    this.actor_role = init.actor_role;
    this.action_type = init.action_type;
    this.action_description = init.action_description;
    this.justification_text = init.justification_text;
    this.entity_reference_id = init.entity_reference_id;
    this.entity_reference_type = init.entity_reference_type;
    this.timestamp = init.timestamp;
  }
}
