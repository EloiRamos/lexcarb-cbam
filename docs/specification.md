# Product specification

An emissions data record stores a declared activity quantity, activity unit, emission factor, factor unit, factor source and result unit. Each record retains its explicit identifier and declaration time. Corrections create a new record linked to the prior record by identifier and a supplied UTC timestamp.

A calculation uses the ordered, exact stored records selected for its run. For each record it multiplies the declared quantity by the declared factor and records the operands, operation, result and declared unit. Displayed decimal values have four places. A run records its methodology identifier and assumption identifiers as supplied.

A declaration links to its calculation run and stores the declared summaries alongside the input and result values used to construct it. A filing output links to its declaration and run, records its reporting period and declared reference dataset identifier and date, and carries an integrity hash.

A decision submitted through the API records an explicit human action. The service reserves the `DLE-` identifier prefix and the system actor role for internal records. A supplied decision target must resolve to a stored record. An authorization record stores a human action, its role, time and target. An override record retains the stated justification and target. Audit package generation requires a stored sign-off whose target is the exact filing selected. The package references its filing, run, source records and the explicitly selected stored governance records. Its hash binds the reconstructed package content.

The API's paired export resolves both stored artifacts and verifies their relationship, lineage and integrity before issuing bytes. Browser controls verify the pair through that API before rendering combined downloads. The system keeps published record history append-only. Exports from identical stored inputs are byte-reproducible in the pinned local environment. PDF creation metadata is fixed for reproducibility.

See [Limitations](limitations.md) for the scope of methodology documentation, assumption disclosures, reference data, completeness, snapshot versions and incomplete-submission handling.
