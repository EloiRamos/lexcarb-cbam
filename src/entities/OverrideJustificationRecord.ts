import type { OVR_Id, Timestamp } from "../core/types.js";

export class OverrideJustificationRecord {
  readonly override_id: OVR_Id;
  readonly actor_role: string;
  readonly justification_text: string;
  readonly target_entity_id: string;
  readonly target_entity_type: string;
  readonly timestamp: Timestamp;

  constructor(init: Readonly<{
    override_id: OVR_Id;
    actor_role: string;
    justification_text: string;
    target_entity_id: string;
    target_entity_type: string;
    timestamp: Timestamp;
  }>) {
    this.override_id = init.override_id;
    this.actor_role = init.actor_role;
    this.justification_text = init.justification_text;
    this.target_entity_id = init.target_entity_id;
    this.target_entity_type = init.target_entity_type;
    this.timestamp = init.timestamp;
  }
}
