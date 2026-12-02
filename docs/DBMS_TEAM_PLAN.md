# SWCare DBMS project · MySQL team plan

The existing SWCare application uses SQLite. This project will build and connect a MySQL backend for the same patient, doctor, and hospital workflows. Use fictional data and a separate local MySQL database. Agree on the MySQL version available to all three teammates before writing version-specific SQL.

## Scenario and requirements

A patient finds a doctor at a clinic or hospital campus, selects an open time, books for themselves or someone else, and receives a receipt. The doctor sees the booking and records the visit. Hospital reception manages its campus queue, and administrators see completed visits in campus reports.

Record requirements with an ID, example, acceptance check, and open questions. Confirm with the group and check the assignment rubric for cancellation and rebooking rules, single versus multiple campuses, guest ownership, and which reports are required. Record decisions before turning assumptions into database rules.

## Ownership and handoffs

| Owner | Work and deliverables | Reviewer |
| --- | --- | --- |
| Huzaifa | Convert the given scenario into use cases and numbered requirements. Draw the conceptual ERD with entities, cardinalities, and optional relationships. Produce the logical ERD and normalized relational schema, including keys and a short 3NF explanation. Hand off editable diagrams and a data dictionary to Muneeb. | Muneeb checks implementability. Shahab checks coverage against the app and rubric. |
| Muneeb | Turn the approved logical model into MySQL physical design. Own versioned DDL, constraints, migrations, fictional seeds, indexes, and SQL queries for the campus queue and reports. Demonstrate a clean schema setup and save execution plans for representative queries. | Huzaifa checks traceability to the ERD. Shahab reviews booking consistency and repository integration. |
| Shahab (you) | Own integration and delivery. Connect the Next.js server to MySQL using a pooled driver and parameterized queries. Implement the booking transaction and retry behavior, enforce patient/doctor/campus access, and verify the three workflows and demo. Assemble the submission with the group. | Muneeb reviews SQL and transactions. Huzaifa checks acceptance scenarios. |

## Checkpoints in order

1. **Requirements review.** Approve the scenario, requirements, terminology, and scope. Keep a decision log.
2. **Conceptual review.** Agree on Patient/Guest, Doctor, Hospital/Campus, Practice Location, Affiliation, Slot, Booking, and Visit History. Verify who owns a booking and how an attendee differs from the booker.
3. **Logical review.** Review cardinality, PKs, FKs, uniqueness, nullability, and normalization. Specify the deliberate receipt snapshots for fee and appointment details.
4. **Physical review.** Implement InnoDB tables, explicit constraints, consistent UTC timestamps displayed in PKT, and integer currency amounts. Review deletion rules and retain booking history. Keep migrations and seed files reproducible from an empty database.
5. **Vertical slice.** Connect slot lookup, booking, replay, and receipt first. Then connect the doctor queue, campus queue, visit outcomes, and reports. Preserve the existing app routes and API behavior where possible.
6. **Verification and submission.** Commit ERDs, data dictionary, migrations, seed command, representative SQL queries, measured results, and a short demo walkthrough.

## Technical acceptance checks

- **Integrity and concurrency.** One transaction locks the slot, checks eligibility, claims it, and creates the booking. Back this with a database invariant for one active claim per slot. Bind unique request IDs to the owner and normalized payload. Run two independent connections against the same slot and show one success, one conflict, and a successful retry returning the original receipt. Verify rollback leaves no partial booking.
- **Security.** Use environment variables for credentials, separate migration and least-privilege runtime accounts, parameterized queries, and server-side ownership and campus checks. Verify denied reads and writes using fictional accounts. Keep credentials and data dumps out of Git.
- **Performance.** Measure slot search, provider queue, and campus reporting with a repeatable fictional dataset. Inspect MySQL execution plans before and after indexes. Record row counts and timings under the same conditions. Index according to actual filters and joins.
- **User journeys.** Show the patient receipt, the same booking in the authorized doctor and campus queues where applicable, and a completed visit in the scoped report.

## GitHub workflow

Keep one branch and PR per deliverable. Start with requirements and diagrams, then migrations and seeds, then application integration. Review changes before merging. Keep the SQLite demo usable during development and switch the submission demo to MySQL after the acceptance checks pass.
