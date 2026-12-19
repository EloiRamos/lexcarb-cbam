export type Timestamp = string;

export type RecordId = string;

export type VersionId = string;

export type EDR_Id = `EDR-${string}`;

export type CR_Id = `CR-${string}`;

export type PD_Id = `PD-${string}`;

export type FO_Id = `FO-${string}`;

export type AEP_Id = `AEP-${string}`;

export type DLE_Id = `DLE-${string}`;

export type AUTH_Id = `AUTH-${string}`;

export type OVR_Id = `OVR-${string}`;

export type METH_Id = `METH-${string}`;

export type ASM_Id = `ASM-${string}`;

export type InputValues = Readonly<Record<string, string>>;

export type OutputValues = Readonly<Record<string, string>>;

export interface ImmutableRecord {
  readonly created_at: Timestamp;
}

export interface VersionedRecord extends ImmutableRecord {
  readonly supersedes_record_id: string | null;
  readonly superseded_at: Timestamp | null;
}

export interface ArithmeticStep {
  readonly step: number;
  readonly expression: string;
  readonly inputs: Readonly<Record<string, string>>;
  readonly result: string;
}

export interface LexCarbError {
  readonly code: string;
  readonly message: string;
}
