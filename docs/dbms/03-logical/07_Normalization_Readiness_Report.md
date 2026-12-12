# 07 Normalization readiness

This assessment follows the initial mapping. No normal form is certified. Next, document business determinants and optional-value semantics, prove minimal keys, test partial and transitive dependencies and check lossless reconstruction and dependency preservation for any proposed decomposition.

| Review | Relations | What to test |
|---|---|---|
| Repeating groups | Seven collections | Avoid concatenating symptoms, qualifications, preferences and permissions. Confirm simple values really are indivisible in their business context. |
| Candidate dependencies | ACCOUNT and CONSULTATION | Login and account code each identify an account. Booking reference identifies a visit only among consultations. No visit is required for every booking. |
| Partial dependency | RX_LINE and BED | Test whether dose and duration depend on the full prescription and line pair. Do not copy issue time into RX_LINE or ward type into BED. Those facts depend on the owner alone. |
| Key-only relations | Two bridges and four simple collections | No non-key payload exists to depend on a subset. Confirm the intended uniqueness of each pair. Do not infer a normal form from this alone. |
| Event histories | Three composite collections | Owner plus all supplied event fields is a superkey under set semantics. Smaller determinants or simultaneous identical actions could invalidate minimality or lose multiplicity. Resolve L1 before formal key proofs. |
| Transitive risk | SESSION and CONSULTATION | Practice determines its owner. Placement determines its affiliation and thereby doctor. Booking determines slot, session and doctor. Preserve the explicit doctor roles and test the conditional dependencies before decomposing. |
| Transitive risk | STAFF_DUTY and UNIT | A specified branch determines a hospital. Check repeated hospital claims for consistency. A department and branch must share an owner without copying a hospital into UNIT. |
| Insertion anomaly | Hospital and staff | A setup hospital must exist without dummy duties. A slot must exist without a reservation. Create a parent and mandatory first child as one valid operation. |
| Update anomaly | AFFILIATION and review events | Current decision and reviewer may diverge from history. Reconcile during review. Never propagate a new contact address into unrelated historical identities. |
| Deletion anomaly | Appointment and occupancy | Deleting cancelled claims or past bed assignments would erase activity. Retain original bookings, past placements and closed intervals. |
| Aggregation anomaly | PAYMENT and clinical lines | Two receipts joined with two lines produce four rows. Aggregate receipts by booking before comparing with the quoted value. |
