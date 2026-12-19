# Synthetic workflow

Sign in with the local bound account. Create an emissions data record using explicit synthetic values and provenance. An example is 125 tonnes multiplied by 1.28 tCO2/tonne, producing 160 tCO2. Run a calculation using the persisted record. Create a declaration and a filing from the corresponding stored predecessors.

Record a sign-off targeting the specific filing identifier. Select that authorization when generating the audit package, along with any explicitly linked stored decisions and override records. Use the API's paired export to retrieve the stored artifacts.

The demo fixtures identify their provenance as synthetic.

## Local and hosted paths

Run the full workflow above in the [local container edition](deployment.md#local-containers). The [cloud demo](https://lexcarb.vercel.app) is a read-only workspace with finished synthetic data. It cannot create, sign off or correct records. The free service may pause.

## Cloud demo datasets

The cloud demo holds two synthetic datasets.

| Dataset | Identifiers | Supported use |
| --- | --- | --- |
| Seeded demo fixtures | Records from the demo load, for example filing `FO-00000000000000000000000000000001` | Viewing in the workspace lists. A request for one of these records by its displayed ID returns 404, because the demo load stores each fixture under an identifier scoped to its demo context. Paired export and ZIP are not available for them. |
| Exportable synthetic chain | `FO-SYNTHETIC-hosted-demo-1` with audit package `AEP-SYNTHETIC-hosted-demo-1` | Reading by ID, paired export verification and the ZIP download with both explicit identifiers |

The stored references are kept exactly as recorded.
