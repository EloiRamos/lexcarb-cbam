import type { AUTH_Id, Timestamp } from "../core/types.js";

export class AuthorizationRecord {
  readonly authorization_id: AUTH_Id;
  readonly actor_role: string;
  readonly action_type: string;
  readonly target_entity_id: string;
  readonly target_entity_type: string;
  readonly timestamp: Timestamp;

  constructor(init: Readonly<{
    authorization_id: AUTH_Id;
    actor_role: string;
    action_type: string;
    target_entity_id: string;
    target_entity_type: string;
    timestamp: Timestamp;
  }>) {
    this.authorization_id = init.authorization_id;
    this.actor_role = init.actor_role;
    this.action_type = init.action_type;
    this.target_entity_id = init.target_entity_id;
    this.target_entity_type = init.target_entity_type;
    this.timestamp = init.timestamp;
  }
}
