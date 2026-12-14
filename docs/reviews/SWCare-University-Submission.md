# SWCare · Database systems submission

[Demonstration and viva](SWCare-Workbench-Demo.md) · [Engineering assessment](SWCare-Final-Quality-Assurance.md) · [SQL directory](../../database/mysql/README.md)

## 1. Introduction

SWCare is a university healthcare scheduling and stay-management prototype. A family member can arrange a visit for another person. A clinician may work in a private practice and a hospital. Each appointment needs an unambiguous patient, setting, scheduled time and durable history. Only fictional data is used here.

## 2. Problem statement

A single calendar row cannot represent who booked, who received care, who checked the patient in, who completed the visit and what happened after a cancellation. A current-bed field loses transfers. A single financial total confuses the price of care with the timing of receipts. SWCare separates those facts and uses atomic operations where independent rows must change together.

## 3. Requirements

The [approved register](../dbms/01-requirements/Requirements.md) is the source for FR-01–42 and NFR-01–09. FR-01–12 cover patient identity, family authority, discovery, bookings, history and alerts. FR-13–25 cover professional work, scheduling, care and reporting. FR-26–37 cover hospital structure, staff, registration and oversight. FR-38–42 cover admission through discharge. The nonfunctional requirements address isolation, credential protection, concurrency, failure atomicity, integrity, persistence, history, audit and recovery. Proposed policies in the register remain conditional. [Traceability](../dbms/03-logical/08_Requirement_Traceability_Matrix.md) describes design coverage. The QA assessment describes runtime coverage.

## 4. Business rules

The booker and patient are separate participants. A verified right for one action does not convey other rights. Reservations retain agreed charges. A cancellation preserves the original and a move creates a fresh successor. Arrival, completion and inpatient admission are independent events. A transfer closes one interval and opens another at exactly the same time. Consult the [41-rule register](../dbms/03-logical/05_Integrity_Constraints_Register.md) and [enforcement matrix](../../database/mysql/INTEGRITY.md).

## 5. Conceptual design

PERSON supplies identity to patient, clinician and staff profiles. Hospital structure connects branches and departments through units. Affiliation identifies the relationship with the hospital, placement locates it, and a session identifies where and when a doctor works. A consultation belongs to a booking and an occupancy belongs to a stay. See the [conceptual report](../dbms/02-conceptual/07_Conceptual_Design_Report.md) and [participation matrix](../dbms/02-conceptual/05_Cardinality_and_Participation_Matrix.md).

## 6. Diagrams

Use the [EERD](../dbms/02-conceptual/SWCare_Enhanced_EERD.png) to explain shared identity and the [ERD](../dbms/02-conceptual/SWCare_Conceptual_ERD.png) to trace bookings and stays. For later corrections follow the textual schema and dependency register. The diagrams are conceptual references.

## 7. Relational schema

[All 43 signatures](../dbms/03-logical/SWCare_Relational_Schema.md) preserve 249 attributes. T01–06 cover identity and authorization, T07–24 cover clinicians, settings and assignments, T25–30 cover scheduling and registration, T31–39 cover clinical and receipt records, and T40–43 cover stays. [Mapping rationale](../dbms/03-logical/01_Conceptual_to_Relational_Mapping.md) explains the transformation.

## 8. Keys and references

The [primary keys](../dbms/03-logical/03_Primary_Key_Register.md), [53 candidate keys](../dbms/04-dependencies/02_Key_Closures.csv) and [foreign keys](../dbms/03-logical/04_Foreign_Key_Register.md) identify rows and constrain parent paths. The 71 FK groups use 72 components. Bed 04 can exist in two wards, so F65 must match both ward and bed number.

## 9. Functional dependencies

The [FD register](../dbms/04-dependencies/01_Functional_Dependency_Register.md) and [209-rule minimal cover](../dbms/04-dependencies/03_Minimal_Cover.csv) use relation-local dependencies. For example, LOGIN determines its account. SLOT_CODE determines a slot. Within a session the exact fixed duration also lets its end determine its start. A conditional rule like one live booking per slot is not an unconditional determinant across history.

## 10. Normalization through BCNF

The [approved proof](../dbms/05-normalization/README.md) treats values as atomic within their domains. Repeated qualifications, symptoms and prescription lines have their own rows. No nonprime attribute depends on a proper subset of a candidate key. All nontrivial determinants in the approved cover are superkeys. This establishes BCNF and therefore 3NF under that basis. The corrected inventory includes the session/end key. BCNF alone cannot prevent two transactions from attempting to reserve the same resource.

## 11. Physical implementation

InnoDB DYNAMIC tables use explicit restrictive FK declarations after table creation. The implementation has 203 required and 46 optional positions. Seven additional conditional or nullable unique indexes protect state-dependent uniqueness. See [physical decisions](../../database/mysql/README.md).

## 12. MySQL types

The [data dictionary](../../database/mysql/relations.md) and [column inventory](../../database/mysql/mapping.csv) cover lengths, nullability, domains and FK mappings. Exact text identifiers retain leading zeros. PKR amounts use DECIMAL(19,2). UTC appointment instants use DATETIME(6), slot durations are integer microseconds and bed events use whole seconds. PRIOR_VERSION holds a bounded serialized snapshot.

## 13. SQL DDL and DML

[01_schema.sql](../../database/mysql/01_schema.sql) contains tables, constraints and indexes. [05_seed.sql](../../database/mysql/05_seed.sql) combines direct bootstrap inserts with procedure calls across every relation. The synthetic schedule is relative to the server's UTC date. Bootstrap privileges must stay outside runtime services.

## 14. Joins and subqueries

The [query set](../../database/mysql/07_queries.sql) uses scoped period bounds. The [plan lab](../../database/mysql/qa/plans.sql) follows APPOINTMENT → SLOT → SESSION for daily visits. Separate scalar subqueries count registrations and active doctors without multiplying rows through specialties. NOT EXISTS excludes competing claims and blocks.

## 15. Views

The [eligibility views](../../database/mysql/02_integrity.sql) separate eligible sessions from open slots. The [five reporting views](../../database/mysql/06_reports.sql) expose service history, receipts, waiting, ward capacity and movement history. An empty ward remains visible through outer joins. COUNT of a non-null child key avoids treating an empty join as an occupied bed.

## 16. Stored procedures

[Scheduling and administration](../../database/mysql/03_scheduling.sql), [care](../../database/mysql/04_care.sql) and [reporting](../../database/mysql/06_reports.sql) contain 28 procedures including internal guards. Public calls bind actor, subject and scoped identifiers. The [connection contract](SWCare-Final-Database-Handoff.md) and [QA additions](../../database/mysql/qa/README.md) define the integration boundary.

## 17. Triggers

The [26 triggers](../../database/mysql/02_integrity.sql) guard cross-table scope, immutable history and interval validity. A slot one microsecond short fails even in historical data. Triggers do not authenticate the caller or supply the transaction that groups a transfer.

## 18. Transactions and concurrency

A booking locks the doctor to cover overlapping slots at different sites. A payment locks the appointment before checking total receipts. A transfer locks the stay and destination, with rollback restoring the origin. A clinical correction locks the visit before copying prior content. The [verification harness](../../database/mysql/verify.py) holds a gate lock until two clients are observed waiting.

## 19. Indexes and performance

[Selected EXPLAIN ANALYZE output](../../database/mysql/qa/iterators.txt) shows the confirmed-claim lookup replacing repeated scans on a history-heavy fixture. A direct range query avoids ranking a doctor's lifetime history for a daily quote. See the assessment for dataset size and limitations.

## 20. Database security

[Runtime roles](../../database/mysql/qa/roles.sql) separate patient, doctor, desk and administrator actions from migrations. The [locked owner](../../database/mysql/qa/owner.sql) executes stored code. The [credential check](../../database/mysql/credential.mjs) accepts a fixed verifier format and rejects seed placeholders. Authentication, end-user authorization and external audit still need the application.

## 21. Backup and recovery

Use the [lab instructions](../../database/mysql/qa/README.md) on two fresh private instances. The exercise dumps fictional data, routines and triggers with one consistent transaction, restarts the source, compares an independent schema and restores onto another server. Object owner grants require deliberate ordering. No production backup schedule or retention guarantee is implied.

## 22. Test evidence

[112 core PASS lines](../../database/mysql/evidence.txt) cover setup, metadata, positive and rejection cases, five contention scenarios and recovery. [31 QA PASS lines](../../database/mysql/qa/access-results.txt) include restricted execution, reporting equivalence, plans and separate-server restore. A PASS line may summarize multiple assertions. They are not counts of independent requirements.

## 23. Known limitations

The application snapshot uses SQLite. Runtime evidence is for MySQL 26.7.0. The intended 9.7 server, Workbench GUI, complete access logging, external authentication, release policy, independent reception and collector authority still require verification or decisions. No production deployment is represented. See the [final assessment](SWCare-Final-Quality-Assurance.md) and [frontend audit](SWCare-Frontend-Design-Audit.md).
