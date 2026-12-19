# Limitations

- The local container edition supports synthetic evaluation on one machine. The read-only cloud demo shows a prepared chain on free services that may pause. Sign-out ends the current session on that device.
- The API serves one explicitly configured importer per instance. Protected requests require current identity and session checks. The disposable setup binds its API and database ports to loopback.
- The seeded demo is for viewing. Its sign-off is illustrative. The seeded records cannot be signed off through the API or downloaded through the paired export and ZIP routes. A demo load can also prevent ZIP export without explicit record identifiers. A request for a seeded record by its displayed ID returns 404 because the demo load stores it under a context-scoped identifier. In the cloud demo, use the exportable synthetic chain described in [Demo](demo.md#cloud-demo-datasets). The synthetic workflow in [Demo](demo.md) shows how to create new records and export a stored, signed-off pair.
- The step-by-step workflow supports corrected records and export of either stored version. The single-call full pipeline cannot rebuild a corrected chain.
- Dedicated immutable methodology and assumption disclosure records are pending.
- Official EU reference dataset display is pending. The examples use synthetic data.
- The filing UI omits the completeness counter. The calculation-method identifier, operator identifier, activity type, data-source reference, emission-factor identifier and counting across multiple emissions data records remain deferred.
- Calculation snapshots have a timestamp and an identifier. A separate version identifier is pending.
- Executable arithmetic covers declared multiplication. Physical boundaries, mass balance and conversions are outside the executable calculation scope.
- Linked overrides can be recorded explicitly. Conditional incomplete-submission capture and veto rules are pending.
- Combined browser downloads require server verification of the stored pair. Individual artifact downloads render the selected browser record. Automated local coverage exercises the paths listed in [Installation](installation.md). Independent verification and human-operated acceptance are separate gates.
