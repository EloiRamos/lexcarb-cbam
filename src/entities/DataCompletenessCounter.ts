export class DataCompletenessCounter {
  readonly completeness_id: string;
  readonly total_required_fields: number;
  readonly completed_fields: number;
  readonly missing_fields_count: number;
  readonly display_only: true;

  constructor(init: Readonly<{
    completeness_id: string;
    total_required_fields: number;
    completed_fields: number;
    missing_fields_count: number;
    display_only: true;
  }>) {
    this.completeness_id = init.completeness_id;
    this.total_required_fields = init.total_required_fields;
    this.completed_fields = init.completed_fields;
    this.missing_fields_count = init.missing_fields_count;
    this.display_only = init.display_only;
  }
}
