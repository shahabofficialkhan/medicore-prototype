# SWCare integrity and acceptance cases

[Logical rules](../../docs/dbms/03-logical/05_Integrity_Constraints_Register.md) · [Executable checks](verify.py) · [Recorded outcomes](evidence.txt)

The [QA extension](qa/README.md) adds the locked owner, hospital guards, note corrections and role tests. The [separate run](qa/access-results.txt) verifies restricted users and a second restore server.

Use these cases with a fresh seed. The last two columns describe expected outcomes. Only cases in the recorded run are claimed as executed. SQL guards cover the listed entry points. Service checks are integration obligations. Direct owner writes can bypass procedural checks. Keep reference data immutable during traffic and require serialized, reviewed administrative changes.

| Rule | Enforcement and boundary | Accept | Reject or exclude |
|---|---|---|---|
| C01 | 43 primary keys | Same bed number in different wards | Duplicate person |
| C02 | 71 restrictive FKs including full bed pair | Existing parent | Missing ward or removal of referenced ward |
| C03 | Ten alternate keys including two temporal keys | Different login case | Duplicate login or order version |
| C04 | Nullable replacement uniqueness | Many pending requests | Reused replacement |
| C05 | 203 required attributes | Missing optional phone | Missing specialty title |
| C06 | Publish, issue and admit procedures own child inserts | No slots on draft | Empty issued lines or missing first bed |
| C07 | Self or verified current BOOK grant. Service verifies legal authority | Verified guardian | Expired or absent grant |
| C08 | Separate BOOK, MANAGE and READ. Service must verify guest proof and adult consent | Explicit right | Infer reading from booking |
| C09 | Date checks and current-time predicates | Open-ended duty | Reversed validity or expired grant |
| C10 | Purpose account, active hospital and staff duty checks plus authenticated server identity | Dependent without account as patient | Dependent as actor or staff outside branch |
| C11 | Unit and duty insert triggers, reception branch check | Same hospital | Foreign branch |
| C12 | Approval insert checks active hospital admin and REVIEW. Service must append review with decision | Authorised A01 | Reception reviewer |
| C13 | Doctor row lock on affiliation insert under READ COMMITTED | Nonintersecting terms | Second permanent overlap |
| C14 | Placement insert and eligibility joins | Term within approval | Placement predates approval |
| C15 | Session XOR | One practice | Both settings missing |
| C16 | Eligible session view at publish and claim | Doctor-owned practice | Wrong doctor, missing in-person address or expired placement |
| C17 | Checks on times and duration | Positive times | Zero duration |
| C18 | Exact duration and bounds trigger, two slot alternate keys, freeze published sessions, doctor lock | Two microseconds across midnight | Rounded end or overlapping publication |
| C19 | Live slot unique index plus overlap scan under doctor lock | Reclaim after cancellation | Any intersecting confirmed booking |
| C20 | Atomic claim and reference replay | Identical retry | Second claimant or conflicting reference |
| C21 | Move transaction and final-change trigger | Same patient on selected offer | Other patient or unavailable offer |
| C22 | Unique successor and fresh reference requirement | New leaf | Prior reference or second successor |
| C23 | Locked response, retained offers and notice insert. Service delivers notice | Refusal keeps original | Repeat response or failed claim mutating original |
| C24 | Conditional decision and response fields, required notice recipient | Attributed final decision | Final decision missing actor |
| C25 | Branch duty, current time and arrival pair | Online without arrival | Check-in before slot start |
| C26 | Consultation insert checks booking doctor and arrival | Matching clinician | Other clinician |
| C27 | Completion chronology check | Later completion | Completion before start |
| C28 | Complete procedure commits both outcomes. Service reports require both | Private completed OPD | Count cancelled visit or create admission |
| C29 | Visit lock, allowlisted note fields, append-only snapshots, child FKs and issue procedure. Release authority belongs to service | Two serialized corrections | Missing finding, modified history or snapshot over 2 MiB |
| C30 | Order FK, immutable result, current flag uniqueness and release check | Pending order or retained old version | Second current report |
| C31 | PKR pair and amount checks plus parent lock and decimal parser | Partial positive receipt | Excess precision, zero receipt or overpayment |
| C32 | Separate service and payment views | One quote and two receipts | Multiply quote by payment count |
| C33 | Admission and ward branch join, composite bed FK | Same branch transfer | Other campus |
| C34 | Whole-second text parser, stay and destination locks, history trigger and open uniqueness | Touching intervals | Historical overlap, fractional time or occupied bed |
| C35 | One transaction per admission, transfer and discharge | Contiguous moves | Same bed, gap or closed stay |
| C36 | Rollback handler, doctor FKs and active profile checks | One concurrent move wins | Losing move changes source |
| C37 | Proof excluded from views, scoped released reads. Service owns account authentication and all other read scopes | Released own plan | Private visit or unrelated patient |
| C38 | Waiting anti-join, distinct patients and first completion rank before filtering | Arrival without visit | Started visit in waiting count |
| C39 | Private restart and clean restore comparison. General access logs deferred | Matching contents | Divergent digest fails harness |
| C40 | Order-scoped version key and one current released version | Different version number | Repeated version within order |
| C41 | One accepted offer index and transactional match | Offered slot matches replacement | Unoffered slot |
