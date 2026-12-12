# 07  SWCare conceptual design
SWCare coordinates outpatient services across independent practices and hospital branches in Pakistan. This first conceptual model retains the explicitly approved inpatient extension separately. Muhammad Shahab approved this conceptual baseline on 12 December 2026.
## Method
Read the verified baseline and overrides before using the requirement matrix. Noun candidates were screened for independent identity, attributes, relationships and lifecycle. Event histories were separated from summary views. Minimum and maximum counts were checked in both directions, then participation and EER constraints were evaluated. Diagrams and registers share the same definitions.
## Reading the drawings
The integrated canvas is a set of joined subject views. Repeated names are the same entity, including repeated boxes on one panel. The seven panels and identity key are also separate editable pages. Read a count beside A as the number of B for each A. Minimum 1 means total participation. Rectangles denote entities, diamonds relationships and ovals selected attributes. Underlining marks identity. A dashed underline marks a partial identifier. Double borders identify weak types and identifying links. The enhanced view marks associations and shows partial overlapping inheritance. Each subtype inherits Person code. The plain view uses identity correspondences for the same three links.
## Rules beyond the diamonds
- A01, A02, U1. Self-booking requires the same Person as the Patient. Otherwise verify a current scoped Grant, guardian authority for minors and explicit adult consent for clinical reading. Booking permission never grants chart access. Revocation blocks future actions, not historical attribution.
- A03–05, U2. Unit branch and department must share a hospital. Placement must match that hospital and fit inside an approved affiliation. Count simultaneous approved permanent terms per doctor across all hospitals, maximum one. A second permanent overlap fails even in a different branch. Visiting and contract terms still require separate approval. Reception duty must specify its branch. Review history identifies authorised reviewers.
- A06–08, U3. Each published session uses exactly one of Practice and Placement, matching its doctor. Physical visits require an address. Check all overlapping sessions, blocked times and active bookings by doctor. Half-open intervals are proposed. Slot duration is positive. Only one active reservation per slot. A change can offer another time. On acceptance create the replacement, mark the original replaced and preserve both. A refused move leaves the original intact. Never permit substitution cycles. Notify affected patients. A failed operation changes neither claim.
- U4. The treating doctor must match the booked practitioner. Clinical children inherit visit provenance by navigation. Corrections preserve originals. A chart view combines released records rather than copying them. U5. Separate fee totals for completed services from actual receipts grouped by received date.
- A09. Initial placement starts at admission. Each next interval starts when the last ends. Exactly one bed per open stay and at most one active stay per bed. All beds must belong to the stay branch. Discharge closes the last interval. Record a responsible doctor on each interval and at discharge.
- A10. Restrict reads and changes by role and effective scope. Credentials cannot expose passwords. Durability and recovery need later testing. B01 and B02 guide clinical amendments and moves. C01 is captured by H1–H8. D01 excludes full operations.

## Approved decisions

| Decision | Approved approach | Evidence |
|---|---|---|
| H1 • Accounts | Separate purpose-specific logins under one Person. Confirm whether switching roles within one login is permitted. | FR-01, 13, 31 |
| H2 • Guests and guardians | Permit verified guest contact for a receipt only. Decide matching, proof and expiry rules. Require one active account for each acting doctor or staff member. | FR-03–07 |
| H3 • Organisation | Allow empty hospitals during setup. Require one Unit for every hospital session via Placement. Confirm whether a general OPD without a department must be supported. | FR-26–30 |
| H4 • Scheduling | One encounter per appointment. Define who can accept a move, emergency exceptions, no-show deadlines and proof of attendance online. | FR-09, 18, 20 |
| H5 • Clinical boundary | Use one external order per report version. Agree on unsolicited reports, uploads, corrections and release authority. Prescribing author defaults to treating doctor. | FR-11, 19–22 |
| H6 • Finance | Allow several dated receipts against one reservation. Confirm mandatory fee timing, prepayments, refunds and overpayment policy before calculating balances. | FR-25 |
| H7 • Reports | Use check-in without consultation start for waiting. Count a patient as new on the first completed visit with that doctor. Confirm date boundaries. | FR-23, 35–36 |
| H8 • Assurance | Agree on audit review, evidence retention, backup and recovery targets. Keep general logging outside the accepted model until confirmed. | NFR-07–09 |
