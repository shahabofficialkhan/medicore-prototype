# SWCare — Healthcare Policy & Physical Mapping Research Report (Phase 1.1 → Phase 2 Gate)

**Date:** 13 December 2026  
**Author:** Agent 1 (Gravity — Healthcare Business Analyst, Database Requirements Engineer & Independent Researcher)  
**Branch:** `research/gravity-swcare-policy-review`  
**Frozen Logical Baseline:** [`b4df3aa`](https://github.com/shahabofficialkhan/medicore-prototype/tree/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms) (43 relations, 249 attributes, 53 candidate keys, 71 FK groups, 209 minimal-cover FDs, BCNF approved)  
**Phase 1 Physical Mapping Baseline:** [`00d0bab`](https://github.com/shahabofficialkhan/medicore-prototype/tree/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql)  
**Phase 1.1 Review & Decision Register Baseline:** [`39fe190`](https://github.com/shahabofficialkhan/medicore-prototype/tree/39fe1904ab043f3909bd31043346765f1464a7b6/docs/reviews) ([Physical Mapping Review](SWCare-Phase-1.1-Physical-Mapping-Review.md) · [Owner Decision Register](SWCare-Phase-1.1-Owner-Decision-Register.md))

---

## Governance & Methodological Boundary

This report investigates and recommends engineering and clinical-policy resolutions for the five outstanding physical-design and workflow areas blocking Phase 2 implementation:

1. **H6 — Payments and Financial Management**
2. **H7 — Time and Reporting**
3. **Clinical Amendment History (`T31 CONSULTATION` & `T33 CONSULTATION_AMENDMENT`)**
4. **Session, Consultation, and Prescription Draft Lifecycles (`T25`, `T31`, `T36`)**
5. **Conditional and Cross-Row Business Rules (`C01–C41` Enforcement Architecture)**

**Strict Compliance Confirmation:**
- **Zero schema mutation:** The frozen BCNF logical schema (`b4df3aa`), 53 candidate keys, 71 foreign-key groups, 209 minimal-cover functional dependencies, and shared mapping files (`database/mysql/*`) are untouched.
- **Zero SQL generation or execution:** No DDL or DML statements were generated or run, and no live database was accessed or modified.
- **No invented business scope:** Payment gateways, automated revenue-sharing ledgers, unapproved medical columns, and external draft databases are excluded in strict compliance with SWCare Requirements V2.0 Sections 14–15 (`D01`).
- **Four-layer epistemic separation:** Every section explicitly separates **(1) Existing Approved SWCare Requirements**, **(2) External Research Findings**, **(3) Engineering Recommendations**, and **(4) Decisions Requiring Project-Owner Approval**, honoring already settled owner approvals **D1** (MySQL 9.7 LTS primary / 8.4 LTS fallback, InnoDB, explicit table-level FKs), **D2** (`VARCHAR(64)` case-sensitive `utf8mb4_0900_bin` identifiers), **D3** (case-sensitive `ACCOUNT.LOGIN` equality), and **C18** (exact microsecond slot duration arithmetic on a common timeline).

---

## 1. H6 — Payments and Financial Management

### Four-Layer Evidence Classification

1. **Existing Approved SWCare Requirements:**
   - Only two relations hold monetary attributes in the 43-relation BCNF baseline:
     - `T27 APPOINTMENT`: optional `QUOTED_FEE` and optional `CURRENCY` (recording the agreed consultation fee at reservation time, if known; `FR-25`).
     - `T35 PAYMENT`: mandatory `RECEIPT_REFERENCE` (`PK`), mandatory `AMOUNT`, mandatory `CURRENCY`, mandatory `RECEIVED_AT`, mandatory `METHOD`, and mandatory `BOOKING_REFERENCE` (`FK F54 → APPOINTMENT.BOOKING_REFERENCE`, multiplicity `R33`: `0..*` receipts per booking).
   - There is no static fee column on `DOCTOR`, `PRACTICE`, `HOSPITAL`, or `SESSION`, and no `STATUS` column on `T35 PAYMENT`; `03_Entity_and_Attribute_Register.md` defines `PAYMENT.AMOUNT` as *"Money actually received"*.
   - `FR-25` and Requirements V2.0 Section 14 (*Financial reporting boundary*) & Section 15 (*Scope Limitations*) mandate: preserve the agreed PKR fee per booking; sum completed visit values by doctor, setting, day, and month; identify missing (`NULL`) fees separately from zero (`0`); never label quoted sums as collections or earnings; and exclude payment gateways, invoicing, tax, commissions, payroll, and contractual hospital/doctor revenue splits (`D01`).
   - `C31` requires `CURRENCY` whenever `QUOTED_FEE` is present, and requires `AMOUNT`, `CURRENCY`, and `RECEIVED_AT` on every `PAYMENT`. `C32` mandates two strictly separate accounting grains: aggregate `QUOTED_FEE` once per completed appointment by service date, and aggregate `PAYMENT.AMOUNT` by receipt date and currency — never multiplying `QUOTED_FEE` by receipt count.
2. **External Research Findings:**
   - **MySQL 9.7 Precision Math & Fixed-Point Storage:** The MySQL 9.7 Reference Manual (*Fixed-Point Types* and *Precision Math*) specifies that `DECIMAL(M, D)` stores exact base-10 digits packed at 9 digits per 4 bytes, and performs `+`, `-`, and `SUM()` exact-value calculations at **65 decimal digits** of precision, avoiding IEEE 754 binary floating-point representation error. However, MySQL rounds excess fractional digits ("round half away from zero") on column assignment **even when strict mode is enabled**, whereas out-of-range integral magnitudes fail in strict mode. Both `DECIMAL(19,4)` (15 integer digits = 7 bytes + 4 fractional digits = 2 bytes) and `DECIMAL(19,2)` (17 integer digits = 8 bytes + 2 fractional digits = 1 byte) consume exactly **9 bytes** per value.
   - **ISO 4217 & State Bank of Pakistan (SBP) PKR Conventions:** ISO 4217 defines alphabetic code `PKR` (numeric `586`) with a **minor unit scale of 2** (1 Rupee = 100 paisa). Although physical paisa coins are demonetized in cash circulation in Pakistan, SBP banking and digital accounting standards retain 2 decimal places (`.00`), while outpatient clinic tariffs in Pakistan (typically PKR 20–100 in public OPDs and PKR 500–5,000+ in private clinics/hospitals) are quoted in whole rupees.
   - **Healthcare Information System Financial Separation (HL7 FHIR / OpenMRS / Clinic Practice):** Outpatient platforms without full ERP billing modules separate *clinical service valuation* (analogous to an encounter/appointment quoted tariff) from *cashier receipt logs*. Failed payment attempts are never written to receipt journals; refunds in append-only receipt logs are recorded as offsetting negative adjustment receipts rather than mutating or deleting historical receipt vouchers.
3. **Engineering Recommendation:**
   - Standardize SWCare as a **single-currency (`'PKR'`) two-grain fixed-point financial model**:
     - Adopt scale **2** (`DECIMAL(19,2)`, or retain `DECIMAL(19,4)` only if zero mapping-file edits are prioritized, paired in either case with strict pre-bind string validation rejecting $>2$ fractional digits). **Primary recommendation: `DECIMAL(19,2)`** for exact ISO 4217 `PKR` alignment at identical 9-byte storage cost.
     - Restrict `CURRENCY` to canonical uppercase **`'PKR'`** (`VARCHAR(16)` retained with exact binary check `CURRENCY = 'PKR'`).
     - Enforce **immutable historical `QUOTED_FEE`** once an appointment reaches completion or has any recorded receipt; distinguish `NULL` (fee unquoted/unrecorded) from `0.00` (waived/free consultation).
     - Record **only succeeded receipts** in `T35 PAYMENT` (never failed attempts); support **partial payments** via multiple positive `PAYMENT` rows (`R33`); and represent **refunds** (if enabled by owner) via append-only negative `PAYMENT` rows (`AMOUNT < 0`, `AMOUNT <> 0`) bounded transactionally so cumulative net receipts per booking satisfy `0.00 <= SUM(AMOUNT) <= QUOTED_FEE` (when `QUOTED_FEE` is non-null).
     - Execute all financial transport as base-10 strings and aggregate via MySQL `SUM(DECIMAL)` at separate service-date and receipt-date grains (`C32`) without joining `APPOINTMENT` directly to `PAYMENT`.
4. **Decisions Requiring Project-Owner Approval:**
   - Physical decimal scale (`DECIMAL(19,2)` vs. keeping `DECIMAL(19,4)` with 2-decimal input rejection), single-currency `'PKR'` lock vs. multi-currency ISO 4217 allowlist, and whether `T35 PAYMENT` allows signed negative refund vouchers (`AMOUNT <> 0`) or restricts to positive receipts only (`AMOUNT > 0`, deferring refunds under `D01`).

### Structured Decision Analysis

#### Existing Situation
In `database/mysql/mapping.csv` (`00d0bab`), `APPOINTMENT.QUOTED_FEE` (nullable) and `PAYMENT.AMOUNT` (not null) are mapped provisionally to signed `DECIMAL(19,4)`, and both `CURRENCY` columns are mapped to `VARCHAR(16)` with `utf8mb4_0900_bin` (`NO PAD`, case-sensitive). Phase 1.1 (`High 3`) proved that converting `999999999999999.9999` through JavaScript `Number` overflows to `1000000000000000`, that `utf8mb4_0900_bin` treats `'PKR'`, `'pkr'`, and `'PKR '` as separate currencies in aggregations, and that joining `APPOINTMENT` to `PAYMENT` multiplies `QUOTED_FEE` by the number of partial receipts.

#### Problem or Uncertainty
1. **Precision & Scale Mismatch:** Four fractional digits (`0.0001` PKR) allow sub-paisa fractions that have no legal tender or accounting meaning in Pakistan, while MySQL silently rounds a 3rd/5th decimal place even in strict mode.
2. **Currency Fragmentation:** Without a canonical vocabulary check, case or trailing-space differences under `utf8mb4_0900_bin` corrupt `GROUP BY CURRENCY` totals.
3. **Revenue Attribution Boundary:** Stakeholders may ask how "hospital revenue" vs. "doctor revenue" is computed when a doctor practices across both independent clinics (`T11 PRACTICE`) and hospital branches (`T24 PLACEMENT → T18 UNIT → T16 BRANCH`).
4. **Partial Payments, Failed Payments, Refunds & Overpayments:** `T35 PAYMENT` has no `STATUS` attribute and no separate `REFUND` relation. The system needs clear rules for how partial payments, failed attempts, refunds, and overpayments behave without adding unapproved relations or columns.
5. **Historical Fee Preservation:** If a doctor's typical consultation fee changes from PKR 2,000 to PKR 2,500 next month, historical bookings and reports must not shift retroactively.

#### Available Approaches
- **Approach 1 (Recommended — ISO 4217 `PKR` Exact-Scale Two-Grain Ledger with Append-Only Signed Adjustments):**
  - Map `Money` to `DECIMAL(19,2)` (or validate max 2 decimal places in string transport), enforce `CURRENCY = 'PKR'` (bidirectional co-presence with `QUOTED_FEE` on `APPOINTMENT`), freeze `APPOINTMENT.QUOTED_FEE` historically per booking, store only completed receipts in `PAYMENT`, allow multiple positive rows for partial payments and negative rows (`AMOUNT < 0`) for refunds within `0 <= net_paid <= QUOTED_FEE`, and report setting-scoped *Gross Quoted Service Value* separately from *Recorded Gross Receipts* (`C32`).
- **Approach 2 (Retain `DECIMAL(19,4)` & Positive-Only Receipts, Excluding Refunds):**
  - Keep `mapping.csv` unchanged at `DECIMAL(19,4)`, allow arbitrary ISO 4217 uppercase 3-letter codes, enforce `PAYMENT.AMOUNT > 0`, and disallow refund entries completely under `D01`.
- **Approach 3 (Integer Minor Units in `BIGINT` Paisas):**
  - Store paisas as `BIGINT`. Rejected because it diverges from the `DECIMAL` fixed-point domain already reviewed in Phase 1/1.1 and complicates ad-hoc academic grading queries and Workbench inspection.

#### Recommended Approach
Adopt **Approach 1**:
1. **Monetary Precision & Scale:** Use **`DECIMAL(19,2)`** (17 integral digits, 2 fractional digits; max `99,999,999,999,999,999.99`, 9 bytes in InnoDB). Validate every incoming monetary value at the application boundary as a canonical base-10 string matching `^\d{1,15}(\.\d{1,2})?$` (capped to 15 integral digits so large multi-row `SUM()` totals retain massive headroom without client overflow) and **reject** inputs with $>2$ fractional digits rather than silently rounding.
2. **Currency Representation:** Retain `VARCHAR(16)` with `utf8mb4_0900_bin` for zero structural churn, and enforce exact canonical value **`'PKR'`** (no leading/trailing spaces, uppercase ISO 4217). On `APPOINTMENT`, enforce bidirectional co-presence: either both `QUOTED_FEE` and `CURRENCY` are `NULL` (unquoted), or both are `NOT NULL` (`QUOTED_FEE >= 0.00` and `CURRENCY = 'PKR'`).
3. **Doctor Consultation Fees & Historical Preservation:** `APPOINTMENT.QUOTED_FEE` is an **appointment-level historical snapshot** captured when the booking is confirmed (`FR-25`). Because no mutable fee-master column exists in the 43 relations, past visits automatically preserve their original fee. Once `APPOINTMENT.OUTCOME = 'COMPLETED'` or at least one `T35 PAYMENT` row references `BOOKING_REFERENCE`, `QUOTED_FEE` and `CURRENCY` are immutable. `NULL` denotes "fee not recorded"; `0.00` denotes an explicit free/waived visit.
4. **Hospital Revenue vs. Doctor Revenue (Setting-Scoped Gross Metrics Only):**
   - Per Requirements V2.0 Section 14 (`Financial reporting boundary`) and `FR-25`, **never compute net commissions, hospital share, or doctor take-home earnings**.
   - Instead, classify every booking's clinical setting deterministically via `APPOINTMENT → SLOT → SESSION` (`C15` exclusive choice):
     - **Hospital Branch / Unit Setting (`SESSION.PLACEMENT_CODE IS NOT NULL`):** Contributes to that hospital/branch/department's *Hospital-Setting Gross Quoted Consultation Value* (for completed visits) and *Hospital-Setting Recorded Receipts* (from `PAYMENT`), and simultaneously appears in the treating doctor's activity report tagged under the *Hospital Setting* breakdown (`FR-25`: *"Sum completed visit values by doctor, setting, day and month"*).
     - **Independent Practice Setting (`SESSION.PRACTICE_CODE IS NOT NULL`):** Contributes strictly to the doctor's *Independent-Practice Gross Quoted Consultation Value* and *Independent-Practice Recorded Receipts* — completely excluded from all hospital dashboards and operational reports (`NFR-01`).
5. **Payment Records, Partial Payments, Failed Payments, Refunds & Overpayments:**
   - **Failed payments:** Never insert into `T35 PAYMENT`. Only verified cashier/front-desk receipts create a `PAYMENT` row (payment gateways are out of scope per Section 15).
   - **Partial payments:** Supported natively by `R33` (`1:0..*`). Each partial collection inserts a new `T35 PAYMENT` row with its own unique `RECEIPT_REFERENCE`, `RECEIVED_AT`, `METHOD` (e.g., `'CASH'`, `'BANK_TRANSFER'`, `'CARD_POS'`), and positive `AMOUNT > 0.00`.
   - **Refunds & Overpayments:** Never update or delete an existing `PAYMENT` row. If refunds are approved for demonstration, record a refund as a new append-only `PAYMENT` row with its own `RECEIPT_REFERENCE`, `AMOUNT < 0.00` (`AMOUNT <> 0.00`), and `METHOD` (e.g., `'CASH_REFUND'`). Within a transaction locking the parent `APPOINTMENT` row (`FOR UPDATE`), enforce:
     - Cumulative net receipts after any write must satisfy `SUM(PAYMENT.AMOUNT) >= 0.00` (cannot refund more than actually collected).
     - When `APPOINTMENT.QUOTED_FEE IS NOT NULL`, cumulative net receipts must satisfy `SUM(PAYMENT.AMOUNT) <= APPOINTMENT.QUOTED_FEE` (rejecting overpayments at write time so SWCare does not need an out-of-scope patient credit-balance ledger).
6. **Zero-Floating-Point Aggregation Protocol:**
   - Configure the MySQL client adapter to return `DECIMAL` columns as **strings** (never JavaScript `Number`).
   - Perform totals in MySQL using exact 65-digit `DECIMAL` `SUM()`, or in application memory using exact integer paisas (`BigInt`).
   - Enforce `C32` dual-grain separation:
     - *Service-value query:* Aggregate `APPOINTMENT.QUOTED_FEE` directly over `APPOINTMENT` (filtered to `OUTCOME = 'COMPLETED'`), counting `QUOTED_FEE IS NULL` rows separately (`COUNT` of unquoted completed visits), without joining `PAYMENT`.
     - *Receipt-collection query:* Aggregate `PAYMENT.AMOUNT` directly over `PAYMENT` by `RECEIVED_AT` PKT period and `CURRENCY` (joining `APPOINTMENT → SLOT → SESSION` which is `N:1:1:1` upward, never `1:N` downward, so zero row fan-out can occur!).

#### Advantages and Disadvantages
- **Advantages:** Eliminates IEEE 754 rounding errors and `C32` join fan-out inflation; matches ISO 4217 `PKR` and Pakistani outpatient clinic operations; preserves immutable fee and receipt audit trails; handles partial payments, failed attempts, refunds, and overpayment prevention with zero new tables or columns.
- **Disadvantages:** Restricting `CURRENCY = 'PKR'` requires a constraint relaxation if international/foreign-currency telemedicine tariffs are ever introduced in a post-university release; `DECIMAL(19,2)` requires a 2-line physical type update in `database/mysql/mapping.csv` and `relations.md`.

#### Business-Rule Implications
- Operationalizes `FR-25`, `C31`, `C32`, `H6`, and `D01`.
- Guarantees dashboard labels distinguish *"Gross Quoted Consultation Value (Completed Visits)"* from *"Recorded Net Receipts"* and count unquoted visits (`QUOTED_FEE IS NULL`) explicitly rather than coercing `NULL` to `PKR 0.00`.

#### Database Impact
- **Frozen logical schema (`docs/dbms/*`):** Zero changes (all 43 relations, 249 attributes, 53 keys, 209 FDs, and nullability preserved).
- **Physical mapping (`database/mysql/*`, upon owner approval):** Update `Proposed MySQL type` on the two `Money` rows (`T27 APPOINTMENT.QUOTED_FEE` and `T35 PAYMENT.AMOUNT`) from `DECIMAL(19,4)` to `DECIMAL(19,2)` (still 9 bytes in InnoDB); retain `VARCHAR(16)` `utf8mb4_0900_bin` on both `CURRENCY` columns; add row-check specifications for bidirectional quote/currency co-presence (`C31`), `QUOTED_FEE >= 0`, `CURRENCY = 'PKR'`, and `PAYMENT.AMOUNT` sign policy.

#### Exact Question Requiring Owner Approval
> **Owner Decision H6 (Money, Currency, Refunds & Overpayments):**  
> Do you approve:  
> 1. Mapping both `Money` attributes (`APPOINTMENT.QUOTED_FEE` and `PAYMENT.AMOUNT`) to **`DECIMAL(19,2)`** with pre-bind rejection of inputs exceeding 2 fractional digits (instead of `DECIMAL(19,4)`),  
> 2. Restricting `CURRENCY` to canonical uppercase **`'PKR'`** with bidirectional co-presence (`QUOTED_FEE` and `CURRENCY` either both `NULL` or both present on `APPOINTMENT`), and  
> 3. Handling `T35 PAYMENT` under **(Option A — Recommended)** append-only signed receipts (`AMOUNT <> 0.00`, where `AMOUNT > 0` records a receipt, `AMOUNT < 0` records a refund voucher, failed payments are not stored, and net receipts per booking are transactionally bounded to `0.00 <= SUM(AMOUNT) <= QUOTED_FEE` when `QUOTED_FEE` is known), **or (Option B)** strictly positive receipts (`AMOUNT > 0.00`) with refunds excluded under `D01`?

---

## 2. H7 — Time and Reporting

### Four-Layer Evidence Classification

1. **Existing Approved SWCare Requirements:**
   - **C18 (Owner-settled 13 Dec 2026):** All stored `T26 SLOT` rows (including historical slots) lie on one common timeline with exact elapsed time: `SLOT.ENDS_AT = SLOT.STARTS_AT + SESSION.SLOT_DURATION`. No rounding, truncation, or ambiguous local times are permitted. Exact subtraction makes both `(SESSION_CODE, STARTS_AT)` and `(SESSION_CODE, ENDS_AT)` unconditional `SLOT` candidate keys. Active/bookable sessions for a doctor cannot overlap (`C18`), while historical session overlaps remain stored.
   - **C34 & C35 (Approved):** Inpatient bed occupancy intervals (`T43 OCCUPANCY`) are positive, half-open `[ENTERED_AT, EXITED_AT)`, stored at whole-second precision (`DATETIME(0)`), contiguous across transfers, and aligned with `T40 ADMISSION` (`ADMITTED_AT`, `DISCHARGED_AT` at `DATETIME(0)`). `PATIENT.BIRTH_DATE` is a calendar `DATE`.
   - **C38 & Section 18 (Approved):** Waiting patients = checked in (`ARRIVAL_TIME IS NOT NULL`) without a started `CONSULTATION`. New patients for a doctor in a period = distinct patients whose first completed consultation with that doctor falls in the period. Demonstration reports use Pakistan local time (`PKT`).
   - **Schema Inventory:** 38 `Instant` columns are mapped to `DATETIME(6)`, 1 `Elapsed microseconds` column (`SESSION.SLOT_DURATION`) to `BIGINT UNSIGNED`, 4 `Bed timeline` columns to `DATETIME(0)`, and 1 `Birth` column to `DATE`. `APPOINTMENT` has `CONFIRMED_AT` and optional `ARRIVAL_TIME`, while cancellation and rescheduling timestamps reside on `T28 CHANGE` (`REQUESTED_AT`, `RESPONDED_AT`, `DECIDED_AT`) and `T29 CHANGE_SLOT` (`ACCEPTED_AT`).
2. **External Research Findings:**
   - **MySQL 9.7 Temporal Types & Fractional Precision:** In MySQL 9.7, `DATETIME(6)` uses 8 bytes (5 base + 3 fractional bytes), covers `1000-01-01 00:00:00.000000` to `9999-12-31 23:59:59.499999`, and stores no time-zone offset, whereas `TIMESTAMP(6)` fails after `2038-01-19 03:14:07.999999` UTC and implicitly shifts with session `time_zone`. MySQL silently rounds a 7th fractional digit by default (or truncates under `TIME_TRUNCATE_FRACTIONAL`), so precision validation must precede parameter binding. MySQL microsecond temporal arithmetic preserves all 6 fractional digits.
   - **IANA Time Zone Database (`Asia/Karachi`):** Pakistan operates nationwide on **Pakistan Standard Time (`PKT`, `UTC+05:00`)**. Pakistan experimented briefly with Daylight Saving Time (`PKST`, `UTC+06:00`) only in 2002 and 2008–2009, and has remained fixed at **`UTC+05:00` continuously since 1 November 2009** without seasonal clock shifts. Under Punjab Healthcare Commission (PHC) MSDS documentation rules, clinical timestamps require unambiguous chronological ordering in local Pakistan time.
   - **ISO-8601 Calendar & Healthcare Reporting Conventions:** International and Pakistani hospital MIS reporting defines daily, weekly (ISO-8601 Monday `00:00` through next Monday `00:00`), and monthly periods as **half-open local intervals `[PeriodStart, PeriodEnd)`**, projected into UTC boundary literals so indexed UTC timestamp columns remain sargable (index-range-scannable) without per-row timezone conversion functions.
3. **Engineering Recommendation:**
   - Store all `DATETIME(6)` and `DATETIME(0)` columns in **canonical UTC (`+00:00`)** with database connections pinned to `time_zone = '+00:00'`; accept clinical schedule inputs in **`Asia/Karachi` (`UTC+05:00`)** on a whole-minute UI grid while preserving lossless 6-digit microsecond transport end-to-end via string/64-bit integer (`BigInt`) microsecond arithmetic; project PKT daily, ISO-weekly (Monday–Monday), and calendar-monthly half-open `[Start_PKT, End_PKT)` windows into UTC `[Start_UTC, End_UTC)` for all queries; and use `T28 CHANGE.DECIDED_AT` (with `REQUESTED_AT`, `RESPONDED_AT`, and `CHANGE_SLOT.ACCEPTED_AT`) as the authoritative cancellation/rescheduling audit timestamps.
4. **Decisions Requiring Project-Owner Approval:**
   - Confirm `Asia/Karachi` (`UTC+05:00`) as the canonical reporting and input zone, half-open `[00:00:00.000000, next 00:00:00.000000)` PKT boundaries with ISO Monday–Sunday weeks, whole-minute UI slot-duration configuration bounds (stored in `BIGINT UNSIGNED` microseconds), and the exact timestamp anchor (`SLOT.STARTS_AT` vs. `CONSULTATION.COMPLETED_AT`) for completed-visit service-date fee reports (`C32`).

### Structured Decision Analysis

#### Existing Situation
All 38 `Instant` columns use UTC `DATETIME(6)`, `SESSION.SLOT_DURATION` uses `BIGINT UNSIGNED` microseconds, and `ADMISSION`/`OCCUPANCY` endpoints use UTC `DATETIME(0)`. Phase 1.1 (`High 4`) demonstrated that JavaScript `Date` truncates `.125001` and `.125999` to millisecond `.125` — collapsing distinct `SLOT` candidate keys — while `H7` reporting boundaries, week start day, service-date anchor, and cancellation/reschedule timestamp semantics remain open in the Owner Decision Register.

#### Problem or Uncertainty
1. **UTC Storage vs. PKT Clinical Day Cutoffs:** A late-evening Lahore clinic visit at `2026-12-15 22:30:00.000000 PKT` is stored as `2026-12-15 17:30:00.000000 UTC` (same date), whereas an early-morning admission or late follow-up at `2026-12-16 01:15:00.000000 PKT` is stored as `2026-12-15 20:15:00.000000 UTC` (**previous UTC calendar date**!). Grouping by raw UTC date misassigns events occurring between `00:00 PKT` and `04:59:59.999999 PKT` to the wrong day, week, or month.
2. **DST & Multi-Zone Resilience:** Although Pakistan has had no DST since 2009, hardcoded `+5` arithmetic scattered across UI code would break if Pakistan ever reinstated summer time or if an overseas booker scheduled an `'ONLINE'` session.
3. **Microsecond Arithmetic & Input Grid:** `BIGINT UNSIGNED` allows `0` up to $1.84 \times 10^{19}$ µs (~584,554 years), so clinical bounds and lossless microsecond transport rules are needed.
4. **Rescheduling & Cancellation Timestamps:** Because `T27 APPOINTMENT` intentionally omits `CANCELLED_AT` and `REPLACED_AT`, reports and timelines need a single authoritative source for when a cancellation or reschedule occurred.
5. **Service-Date Basis (`SLOT.STARTS_AT` vs. `CONSULTATION.COMPLETED_AT`):** If a slot starts on `2026-12-31 23:45 PKT` and the doctor clicks "Complete Consultation" 25 minutes later on `2027-01-01 00:10 PKT`, December and January monthly totals could disagree unless each metric's anchor column is explicitly fixed.

#### Available Approaches
- **Approach 1 (Recommended — Canonical UTC Storage + IANA `Asia/Karachi` Half-Open Boundary Projection + Lossless `BigInt` Microsecond Transport):**
  - Pin MySQL session `time_zone = '+00:00'`, store all `DATETIME(6)`/`DATETIME(0)` values in UTC, resolve local inputs through IANA `Asia/Karachi` (rejecting any ambiguous/nonexistent local wall time if DST ever returns), compute all slot arithmetic in 64-bit integer microseconds (`BigInt`), and filter daily/weekly/monthly reports by converting PKT half-open boundaries `[Start_PKT, End_PKT)` into UTC `[Start_UTC, End_UTC)` index range predicates.
- **Approach 2 (Store Local PKT Directly in `DATETIME(6)`):**
  - Store `Asia/Karachi` wall-clock time directly without UTC conversion. Rejected because `DATETIME` stores no offset: any future government DST shift or multi-timezone online client would introduce ambiguous/duplicate timestamps that violate `C18` exact elapsed-time key uniqueness `(SESSION_CODE, STARTS_AT)` and `(SESSION_CODE, ENDS_AT)`.
- **Approach 3 (Per-Row Database `CONVERT_TZ()` Grouping Without UTC Range Bounds):**
  - Apply timezone conversion inside `WHERE` clauses on every row. Rejected as primary filtering strategy because wrapping indexed timestamp columns in a function defeats InnoDB B-tree range scans and requires MySQL system timezone tables to be populated on every grading machine.

#### Recommended Approach
Adopt **Approach 1** with the following concrete specifications and worked examples:

1. **UTC Storage & IANA `Asia/Karachi` Conversion:**
   - Every `DATETIME(6)` and `DATETIME(0)` column stores a **UTC instant**. Every database connection sets session `time_zone = '+00:00'`.
   - All clinical schedules, OPD lists, receipts, and reports display and accept **`Asia/Karachi` (`PKT`, currently fixed `UTC+05:00`)**. Local wall-clock inputs are resolved via the IANA timezone database (`Intl` / `Temporal` or IANA `tzdb`, never hardcoded client `new Date()` local offset), rejecting any nonexistent or un-disambiguated repeated local instant before UTC conversion (`C18`).
   - `PATIENT.BIRTH_DATE` remains a pure calendar `DATE` (`YYYY-MM-DD`) and must **never** pass through UTC timestamp conversion (which shifts midnight dates backward by 5 hours into the previous day!).

2. **Doctor Availability, Slot Duration & Exact Microsecond Arithmetic:**
   - **Slot duration storage & UI grid:** `SESSION.SLOT_DURATION` stores exact whole microseconds (`BIGINT UNSIGNED`). For human schedule planning (`FR-15`), validate UI-created sessions to whole-minute durations between **5 minutes (`300,000,000` µs)** and **240 minutes (`14,400,000,000` µs)** (e.g., 15 min = `900,000,000` µs; 20 min = `1,200,000,000` µs; 30 min = `1,800,000,000` µs), while the persistence validator supports any positive integer microsecond value (`> 0`) for existing or synthetic `C18` boundary fixtures.
   - **Exact `BigInt` microsecond arithmetic (Zero JS `Date` loss):** Parse `YYYY-MM-DD HH:MM:SS.ffffff` directly into integer epoch microseconds (`BigInt`), rejecting strings with $>6$ fractional digits (and rejecting any nonzero fractional digits on `DATETIME(0)` inpatient `ADMISSION`/`OCCUPANCY` inputs per `C34`). Verify for every slot:
     - `SLOT.STARTS_AT >= SESSION.STARTS_AT` and `SLOT.ENDS_AT <= SESSION.ENDS_AT`
     - `ENDS_AT_US - STARTS_AT_US === SESSION.SLOT_DURATION_US` (exact integer equality)
   - **Practical Worked Example 1 (Lahore Evening Session & Slot Generation):**
     - Doctor plans an in-person session at Johar Town branch on `2026-12-15` from `17:00:00.000000 PKT` to `18:00:00.000000 PKT` with 15-minute slots (`SLOT_DURATION = 900000000` µs).
     - Stored `SESSION` UTC bounds: `STARTS_AT = 2026-12-15 12:00:00.000000`, `ENDS_AT = 2026-12-15 13:00:00.000000`.
     - Generated `SLOT` 1: `[2026-12-15 12:00:00.000000, 2026-12-15 12:15:00.000000)` (`900,000,000` µs) → displayed as `5:00 PM – 5:15 PM PKT`.
     - Generated `SLOT` 4: `[2026-12-15 12:45:00.000000, 2026-12-15 13:00:00.000000)` (`900,000,000` µs) → displayed as `5:45 PM – 6:00 PM PKT`.
   - **Practical Worked Example 2 (Cross-Midnight Microsecond Exactness under `C18`):**
     - An online consultation slot starting at `2026-12-16 04:55:00.125001 PKT` converts to `STARTS_AT = 2026-12-15 23:55:00.125001 UTC`.
     - Adding `SLOT_DURATION = 900,000,000` µs yields `ENDS_AT = 2026-12-16 00:10:00.125001 UTC` (`2026-12-16 05:10:00.125001 PKT`).
     - Inverse subtraction `ENDS_AT - SLOT_DURATION` recovers `2026-12-15 23:55:00.125001 UTC` identically to the last microsecond across the UTC midnight boundary, preserving both `(SESSION_CODE, STARTS_AT)` and `(SESSION_CODE, ENDS_AT)` candidate keys.

3. **Reporting by Day, Week, and Month (Half-Open PKT → UTC Window Projection):**
   - Define every reporting period as a **half-open interval `[Start_PKT, End_PKT)`** (matching `C34` half-open occupancy intervals and `Requirements.md` Section 18 *"Treat session end as the boundary at which the next session may start"*, so an event at exact midnight belongs exclusively to the new period with zero double-counting or microsecond `23:59:59.999999` gap):
     - **Daily Report (`2026-12-15` PKT):** `[2026-12-15 00:00:00.000000 PKT, 2026-12-16 00:00:00.000000 PKT)` → UTC half-open range `[2026-12-14 19:00:00.000000 UTC, 2026-12-15 19:00:00.000000 UTC)`.
     - **Weekly Report (ISO-8601 Monday–Sunday, e.g., `2026-W51` starting Monday `2026-12-14` PKT):** `[2026-12-14 00:00:00.000000 PKT, 2026-12-21 00:00:00.000000 PKT)` → UTC half-open range `[2026-12-13 19:00:00.000000 UTC, 2026-12-20 19:00:00.000000 UTC)`. For multi-week grouped breakdowns, shift the UTC instant by `+5 hours` (`+18,000,000,000` µs) in the grouping bucket expression (ISO week mode `3`) *after* filtering via the sargable UTC index range.
     - **Monthly Report (December 2026 PKT):** `[2026-12-01 00:00:00.000000 PKT, 2027-01-01 00:00:00.000000 PKT)` → UTC half-open range `[2026-11-30 19:00:00.000000 UTC, 2026-12-31 19:00:00.000000 UTC)`.
   - **Authoritative Timestamp Anchor per Report Domain:**
     - *Daily/Weekly/Monthly OPD Schedule, Cancellations & Missed Visits (`FR-17`, `FR-33`, `FR-35`):* **`SLOT.STARTS_AT`**.
     - *Completed Visit Quoted Fee Value (`FR-25`, `C32` "by service date"):* **`SLOT.STARTS_AT`** (for bookings where `APPOINTMENT.OUTCOME = 'COMPLETED'`), keeping scheduled clinic-day financial reconciliation consistent with the OPD roster.
     - *Clinical Encounter Activity & New/Returning Patient Cohort (`FR-23`, `C38`):* **`CONSULTATION.COMPLETED_AT`** (where a patient is "new" to a doctor in period `[P_start, P_end)` iff `MIN(CONSULTATION.COMPLETED_AT)` for `(PATIENT_CODE, TREATING_DOCTOR_CODE)` falls in `[P_start, P_end)`).
     - *Cashier Receipts (`C32`):* **`PAYMENT.RECEIVED_AT`**.
     - *Hospital Enrolments (`FR-32`, `FR-36`):* **`REGISTRATION.REGISTERED_AT`**.
     - *Inpatient Daily Admissions & Discharges (`FR-42`):* **`ADMISSION.ADMITTED_AT`** and **`ADMISSION.DISCHARGED_AT`** (`DATETIME(0)` bounds `>= 'YYYY-MM-DD 19:00:00' AND < 'YYYY-MM-DD 19:00:00'`).

4. **Appointment Rescheduling and Cancellation Timestamps:**
   - Every cancellation or reschedule (whether initiated by patient, delegate, doctor, or authorised staff) **must create or finalize a `T28 CHANGE` record** (`FR-09`, `FR-18`, `C21–C24`).
   - Timestamp roles across the lifecycle:
     - `APPOINTMENT.CONFIRMED_AT`: immutable UTC instant when that specific `BOOKING_REFERENCE` was confirmed.
     - `CHANGE.REQUESTED_AT`: UTC instant when the cancellation or reschedule request was submitted.
     - `CHANGE_SLOT.ACCEPTED_AT`: UTC instant when the offered replacement slot was accepted (`C41`).
     - `CHANGE.RESPONDED_AT`: UTC instant when the patient/delegate recorded `CHANGE.RESPONSE` (`C24`).
     - `CHANGE.DECIDED_AT`: **authoritative effective UTC timestamp of cancellation (`ACTION = 'CANCEL'`, `DECISION = 'APPROVED'`, `ORIGINAL.OUTCOME = 'CANCELLED'`) or rescheduling (`ACTION = 'MOVE'`, `DECISION = 'APPROVED'`, `ORIGINAL.OUTCOME = 'REPLACED'`, `REPLACEMENT.CONFIRMED_AT = DECIDED_AT`)**, paired with `CHANGE.DECIDED_BY`.

#### Advantages and Disadvantages
- **Advantages:** Preserves `C18` microsecond key exactness and `C34` whole-second contiguity; immune to the 2038 `TIMESTAMP` ceiling and any future DST policy change; uses B-tree index range scans on UTC columns without requiring server-installed MySQL timezone tables; records full cancellation/rescheduling provenance with zero schema additions.
- **Disadvantages:** Requires disciplined application data-access helpers so engineers never use raw `DATE(col)` (UTC midnight) or JavaScript `Date` millisecond objects on `DATETIME(6)` columns.

#### Business-Rule Implications
- Operationalizes `FR-15–18`, `FR-23`, `FR-25`, `FR-33–36`, `FR-38–42`, `C17`, `C18`, `C21–C24`, `C32`, `C34–C35`, `C38`, and `H7`.
- Mandates that direct updates to `APPOINTMENT.OUTCOME` into `'CANCELLED'` or `'REPLACED'` without an accompanying decided `T28 CHANGE` row are prohibited, ensuring every cancellation or reschedule has an attributable `REQUESTED_AT`, `DECIDED_AT`, and actor.

#### Database Impact
- **Frozen logical schema (`docs/dbms/*`) & Physical mapping (`database/mysql/*`):** **Zero column, type, key, or nullability changes required.** Existing `DATETIME(6)`, `BIGINT UNSIGNED`, `DATETIME(0)`, and `DATE` mappings in `mapping.csv` (`00d0bab`) are retained verbatim.

#### Exact Question Requiring Owner Approval
> **Owner Decision H7 (Time Conventions, Reporting Cutoffs & Service-Date Anchor):**  
> Do you approve:  
> 1. Storing all `DATETIME(6)` and `DATETIME(0)` columns in **UTC (`+00:00`)** while interpreting and reporting all schedules and metrics in **`Asia/Karachi` (`PKT`, `UTC+05:00`)** using **half-open local periods `[00:00:00.000000, next 00:00:00.000000)`** and **ISO-8601 Monday–Sunday weeks**,  
> 2. Constraining UI-configured `SESSION.SLOT_DURATION` to whole minutes (`5–240` min in integer microseconds) while preserving lossless 6-digit microsecond transport across all stored slots (`C18`),  
> 3. Recording every cancellation and rescheduling action through `T28 CHANGE` so `CHANGE.DECIDED_AT` is the authoritative cancellation/reschedule timestamp, and  
> 4. Anchoring completed-visit service-date fee reports (`C32`, `FR-25`) to **`SLOT.STARTS_AT`** (scheduled clinic day) and clinical completion / new-patient cohort counts (`FR-23`, `C38`) to **`CONSULTATION.COMPLETED_AT`**?

---

## 3. Clinical Amendment History

### Four-Layer Evidence Classification

1. **Existing Approved SWCare Requirements:**
   - `T31 CONSULTATION` contains four independent optional `TEXT` clinical narratives (`COMPLAINT`, `OBSERVATIONS`, `PLAN`, `FOLLOW_UP`), mandatory `STARTED_AT`, optional `COMPLETED_AT`, mandatory `RELEASE_STATE`, mandatory `BOOKING_REFERENCE` (`AK1`), and mandatory `TREATING_DOCTOR_CODE`. (`FR-21` keeps vital measurements inside `OBSERVATIONS`; symptoms live in `T32 CONSULTATION_SYMPTOM`, and findings in `T34 DIAGNOSIS`.)
   - `T33 CONSULTATION_AMENDMENT` has exactly six mandatory attributes: `AMENDMENT_CODE` (`PK`, `VARCHAR(64)`), `VISIT_CODE` (`FK F52 → CONSULTATION.VISIT_CODE`), `CORRECTION` (`TEXT`), `AUTHOR` (`FK F70 → PERSON.PERSON_CODE`), `AMENDED_AT` (`DATETIME(6)`), and `PRIOR_VERSION` (mapped provisionally to `TEXT` in Phase 1). Notably, `T33` has **no `FIELD_NAME` column**.
   - Business Rule `B01` & `C29`: *"Authorised clinicians append amendments without silently replacing signed entries."* *"Preserve original clinical content and append attributable corrections."* Normalization (`05-normalization/README.md`) specifies that `PRIOR_VERSION` represents *"one value consumed as a whole"* (1NF archival grain).
2. **External Research Findings:**
   - **Healthcare Record Integrity Standards (PHC MSDS, HL7 FHIR `Composition`/`Provenance`, AHIMA):** Under Punjab Healthcare Commission (PHC) Minimum Service Delivery Standards (MSDS) and international clinical documentation standards, signed clinical encounter notes must never be silently overwritten or erased. Every post-sign-off amendment must preserve the legible prior clinical state in full context, identify the amending clinician (`AUTHOR`), record the contemporaneous amendment timestamp (`AMENDED_AT`), and state the clinical correction/reason (`CORRECTION`). Pre-sign-off draft edits during an active encounter do not constitute formal medical-record amendments.
   - **MySQL 9.7 `TEXT` vs. `MEDIUMTEXT` Capacity & Off-Page Storage:** MySQL `TEXT` holds at most **65,535 bytes** ($2^{16}-1$). Phase 1.1 (`High 5`) proved mathematically and empirically that `T31`'s four `TEXT` fields allow $4 \times 65,535 = 262,140$ raw bytes, a compact JSON snapshot of four max-length notes requires **262,199 bytes**, and even a single 65,535-byte ASCII field wrapped in quotes requires **65,537 bytes** — overflowing `TEXT`! By contrast, MySQL `MEDIUMTEXT` holds up to **16,777,215 bytes** ($2^{24}-1 \approx 16\text{ MiB}$), uses only 1 additional length-prefix byte (3 bytes vs. 2 bytes), and is stored off-page by InnoDB `DYNAMIC` with a 20-byte B-tree pointer.
3. **Engineering Recommendation:**
   - Store a **complete pre-amendment `T31 CONSULTATION` clinical narrative snapshot** (consumed as one opaque archival JSON document in 1NF) in `T33 CONSULTATION_AMENDMENT.PRIOR_VERSION`, upgrade `PRIOR_VERSION`'s physical MySQL type from `TEXT` to **`MEDIUMTEXT`** with an explicit application-enforced serialized cap of **1,048,576 bytes (1 MiB)**, use `CORRECTION` for the clinician's human-readable amendment reason/summary, and enforce append-only transactional locking so `T31` always holds the current version while `T33` preserves the exact chronological chain of prior snapshots.
4. **Decisions Requiring Project-Owner Approval:**
   - Confirm complete consultation narrative snapshot semantics (vs. single-field prior text), approve widening `T33 CONSULTATION_AMENDMENT.PRIOR_VERSION` from `TEXT` to `MEDIUMTEXT` in `database/mysql/mapping.csv` and `relations.md` with a 1 MiB serialized bound, and confirm which authorised clinicians (`TREATING_DOCTOR_CODE` only vs. designated clinical supervisor under `H5`) may amend a finalized consultation.

### Structured Decision Analysis

#### Existing Situation
`T33 CONSULTATION_AMENDMENT.PRIOR_VERSION` is currently mapped to `TEXT` (65,535 bytes) in `mapping.csv` (row 197). `T31 CONSULTATION` has four `TEXT` columns (`COMPLAINT`, `OBSERVATIONS`, `PLAN`, `FOLLOW_UP`), each allowing up to 65,535 bytes. `T33` has no column indicating which individual field was modified.

#### Problem or Uncertainty
1. **Field vs. Snapshot Ambiguity:** If `PRIOR_VERSION` stored only one raw unwrapped field value, `T33` lacks a `FIELD_NAME` column to tell auditors *which* of the four clinical fields (`COMPLAINT`, `OBSERVATIONS`, `PLAN`, or `FOLLOW_UP`) that old text belonged to, and a clinician correcting both `OBSERVATIONS` and `PLAN` in one review would be forced to create fragmented artificial amendment events.
2. **Physical Byte Overflow (`High 5`):** Wrapping even one maximum-length `TEXT` field with a field label or JSON quotes exceeds `65,535` bytes, and a full four-field consultation snapshot (~262 KiB–1 MiB with UTF-8/JSON escaping) fails insertion into `TEXT`.
3. **Version Distinguishability & Tamper Prevention:** Readers and auditors must be able to distinguish the current clinical state from historical versions unambiguously and verify that no signed version was silently altered without an amendment record.

#### Available Approaches
- **Approach 1 (Recommended — Complete Pre-Amendment Consultation Snapshot in `MEDIUMTEXT` with 1 MiB Cap):**
  - Upgrade `T33.PRIOR_VERSION` to `MEDIUMTEXT`. On every post-completion amendment, serialize the complete pre-edit `T31` clinical narrative state (`COMPLAINT`, `OBSERVATIONS`, `PLAN`, `FOLLOW_UP`, `COMPLETED_AT`, `RELEASE_STATE`, plus associated `T32 CONSULTATION_SYMPTOM` labels and `T34 DIAGNOSIS` descriptions as read-only context at `AMENDED_AT`) into one deterministic UTF-8 archival envelope capped at `1,048,576` bytes (with per-narrative input capped at `65,535` bytes), store the clinician's mandatory explanation of the change in `T33.CORRECTION`, insert `T33`, and update `T31` in one `FOR UPDATE` transaction.
- **Approach 2 (Single-Field Raw Text in `TEXT` with Shrunk Narrative Caps):**
  - Artificially cap each `T31` field to e.g. 16,000 bytes and pack `[FIELD_NAME]: old_value` into `TEXT`. Rejected because multi-field clinical corrections lose holistic encounter context and fragment single clinical addendums into multiple rows.
- **Approach 3 (In-Table Consultation Row Versioning):**
  - Store multiple version rows inside `T31 CONSULTATION`. Rejected because `CONSULTATION.BOOKING_REFERENCE` is an approved unconditional alternate key (`C03`, `R34`: at most one `CONSULTATION` row per `BOOKING_REFERENCE`), so altering `T31`'s grain is prohibited by the frozen BCNF schema.

#### Recommended Approach
Adopt **Approach 1**:
1. **What `PRIOR_VERSION` & `CORRECTION` Retain (Zero Invented Medical Fields):**
   - `PRIOR_VERSION` (`MEDIUMTEXT`, 1NF archival snapshot consumed as a whole): Captures the exact pre-amendment clinical state of the `CONSULTATION` immediately before the edit — specifically the existing approved fields `VISIT_CODE`, `COMPLETED_AT`, `RELEASE_STATE`, `COMPLAINT`, `OBSERVATIONS`, `PLAN`, `FOLLOW_UP` (and the snapshot list of `T32.SYMPTOM` strings and `T34.DESCRIPTION` entries linked to `VISIT_CODE` at that instant). No new medical fields are invented.
   - `CORRECTION` (`TEXT`, max 65,535 bytes, mandatory non-blank): Captures the amending clinician's human-readable addendum/reason explaining what was corrected and why (satisfying PHC MSDS & `B01` clinical attribution).
2. **Distinguishing Current vs. Previous Versions:**
   - **Current active version:** Always resides in `T31 CONSULTATION` (keyed by `VISIT_CODE` / `BOOKING_REFERENCE`). Whether a consultation has been amended is determined by the existence of rows in `T33 CONSULTATION_AMENDMENT` for `VISIT_CODE`, with the latest amendment timestamp equal to `MAX(T33.AMENDED_AT)`.
   - **Previous historical versions:** Ordered chronologically by `(AMENDED_AT ASC, AMENDMENT_CODE ASC)` in `T33 CONSULTATION_AMENDMENT`:
     - Row 1's `PRIOR_VERSION` holds the **original signed consultation (`Version 1`)** before the first amendment.
     - Row $k$'s `PRIOR_VERSION` holds **`Version k`** (the state produced by Amendment $k-1$ and superseded at Row $k$'s `AMENDED_AT`).
     - `T31 CONSULTATION` holds **`Version N+1` (Current)** after $N$ amendments.
3. **Storage Capacity Bound Proof:**
   - Each of the four `T31` narrative columns (`COMPLAINT`, `OBSERVATIONS`, `PLAN`, `FOLLOW_UP`) is bounded at `65,535` UTF-8 bytes ($4 \times 65,535 = 262,140$ bytes).
   - Even under pathological worst-case JSON character escaping (up to $2\times$ for quotes/newlines, or $6\times$ if ASCII control bytes were present — which application input sanitization strips except `\n`/`\t`), plus 50 `SYMPTOM` labels ($51,000$ bytes) and diagnostic descriptions, an explicit application pre-serialization budget check of **`1,048,576` bytes (1 MiB)** (or up to `2,097,152` bytes / 2 MiB if worst-case escaped max-length diagnoses are included) fits comfortably inside `MEDIUMTEXT`'s **16,777,215-byte (16 MiB)** limit with $>85\%$ safety headroom!
4. **Maintaining Clinical History Integrity:**
   - **Finalized-only rule:** Amendments apply **only** when `CONSULTATION.COMPLETED_AT IS NOT NULL`. Edits prior to initial completion are ordinary in-progress draft saves (see Section 4).
   - **Atomic lock-snapshot-update transaction:** Acquire an exclusive InnoDB row lock on `T31 CONSULTATION` by `VISIT_CODE`; read current values from the locked database row (never trusting stale client-submitted "old values"); construct `PRIOR_VERSION`; verify `AMENDED_AT >= CONSULTATION.COMPLETED_AT` (and `AMENDED_AT >=` any prior amendment time); append the `T33 CONSULTATION_AMENDMENT` row; write the updated `T31 CONSULTATION` values; and commit as a single ACID unit.
   - **Append-only immutability on `T33`:** `T33 CONSULTATION_AMENDMENT` is strictly insert-only. Runtime application credentials should be granted `SELECT, INSERT` (and **denied `UPDATE, DELETE`**) on `CONSULTATION_AMENDMENT` (`C29`, `C39`).

#### Advantages and Disadvantages
- **Advantages:** Completely eliminates the `High 5` 65,535-byte overflow risk; requires no `FIELD_NAME` column in `T33`; preserves holistic clinical context across multi-field corrections; guarantees non-repudiable reconstruction of every prior signed version from Version 1 to Current.
- **Disadvantages:** Stores unchanged narrative fields alongside changed fields in each `PRIOR_VERSION` snapshot (negligible storage cost in InnoDB off-page `MEDIUMTEXT` because outpatient clinical notes typically measure 1–4 KiB and amendments are infrequent exception events).

#### Business-Rule Implications
- Operationalizes `FR-21`, `B01`, `C29`, `C39`, `L1`, and `L4`.
- Note on diagnostic lab reports: External lab/imaging report corrections continue to use their dedicated `T39 REPORT` relation via `(ORDER_CODE, VERSION_NUMBER)` and `IS_CURRENT_RELEASED` (`C30`, `C40`), separate from `T33 CONSULTATION_AMENDMENT`.

#### Database Impact
- **Frozen logical schema (`docs/dbms/*`):** Zero changes (same 6 attributes, PK `AMENDMENT_CODE`, FKs `F52` and `F70`, and `NOT NULL` constraints).
- **Physical mapping (`database/mysql/*`, upon owner approval):** Change **1 cell** in `database/mysql/mapping.csv` (line 197: `T33,CONSULTATION_AMENDMENT,PRIOR_VERSION`) and its matching sheet entry in `relations.md` from `TEXT` to `MEDIUMTEXT` (retaining `utf8mb4_0900_bin`).

#### Exact Question Requiring Owner Approval
> **Owner Decision — Clinical Amendment History (`T33 CONSULTATION_AMENDMENT`):**  
> Do you approve:  
> 1. Defining `CONSULTATION_AMENDMENT.PRIOR_VERSION` as a **complete pre-amendment snapshot** of the finalized `T31 CONSULTATION` clinical record (serialized as a single archival UTF-8 JSON value bounded at $\le 2\text{ MiB}$, with `T33.CORRECTION` recording the clinician's mandatory human-readable amendment summary/reason),  
> 2. Widening `T33 CONSULTATION_AMENDMENT.PRIOR_VERSION` in the physical MySQL mapping from `TEXT` (65,535 bytes) to **`MEDIUMTEXT`** (16,777,215 bytes), and  
> 3. Restricting consultation amendments strictly to the **original `TREATING_DOCTOR_CODE`** (or also permitting an active hospital medical director/supervisor under `H5` when the treating doctor is unavailable)?

---

## 4. Session and Prescription Draft Lifecycle (Including Consultation Drafts)

### Four-Layer Evidence Classification

1. **Existing Approved SWCare Requirements:**
   - **Consultation (`T31`):** `VISIT_CODE (PK)`, `STARTED_AT (NOT NULL)`, `COMPLETED_AT (NULLABLE)`, `COMPLAINT (NULLABLE)`, `OBSERVATIONS (NULLABLE)`, `PLAN (NULLABLE)`, `FOLLOW_UP (NULLABLE)`, `RELEASE_STATE (NOT NULL)`, `BOOKING_REFERENCE (AK1, NOT NULL)`, `TREATING_DOCTOR_CODE (NOT NULL)`.
     - `FR-20` & `C27–C28`: A confirmed booking or check-in alone cannot create a completed consultation; `COMPLETED_AT >= STARTED_AT`; completed appointment outcome and clinical completion time must be reconciled together. `B01` & `FR-10`: Release controls patient visibility; patient care timeline includes only completed visits and authorised released clinical items.
   - **Prescription (`T36`) & Rx Line (`T37`):** `T36` has `PRESCRIPTION_CODE (PK)`, `ISSUED_AT (NOT NULL)`, `RELEASE_STATE (NOT NULL)`, `VISIT_CODE (FK F55, NOT NULL)`. `T37` has `(PRESCRIPTION_CODE, LINE_NUMBER) (PK)` and mandatory `MEDICINE_NAME`, `DOSE`, `FREQUENCY`, `DURATION`.
     - `C06` & `R38`: *"Only issued prescriptions require at least one line; drafts may have none."*
     - Phase 1.1 (`High 6`): *"`PRESCRIPTION` requires `ISSUED_AT`, and release visibility does not establish issue time. A persisted pre-issue draft needs an approved representation. Do not invent a sentinel date, change nullability or assume an external draft store. If the owner requires a new logical fact, route it back for explicit design approval."*
   - **Session (`T25`) & Slot (`T26`):** `T25` has `SESSION_CODE (PK)`, `STARTS_AT`, `ENDS_AT`, `MODE`, `SLOT_DURATION`, `DOCTOR_CODE`, `PRACTICE_CODE (?)`, `PLACEMENT_CODE (?)` — **no explicit publication/state column**.
     - `C06` & `R17`: *"Only published sessions require at least one slot; draft sessions may have none."* Phase 1.1 (`High 6`) notes that a slot count alone cannot distinguish a published session from a draft *with* slots.
2. **External Research Findings:**
   - **HL7 FHIR (`Encounter` & `MedicationRequest`) & OpenMRS / Bahmni Outpatient Lifecycles:** In HL7 FHIR and Bahmni/OpenMRS outpatient EHRs, an encounter begins in `status = in-progress` when the clinician opens the visit chart. While `in-progress`, clinical notes can be saved incrementally without triggering amendment logs, and unverified medication entries (`MedicationRequest.status = draft`) are **strictly hidden from patient portals** and dispensaries so patients cannot act on unapproved or incomplete regimens. Finalizing/signing the encounter transitions the encounter to `completed`/`finished` and transitions verified prescriptions to `active` (`issued`) with an immutable `authoredOn`/`ISSUED_AT` timestamp.
   - **PHC MSDS & PMDC Prescription Rules:** Under Pakistan's PMDC and PHC MSDS standards, a prescription is a non-delegable legal clinical order valid only when explicitly signed/issued by the registered practitioner with a true date/time and complete drug/dose/frequency/duration lines.
3. **Engineering Recommendation:**
   - **Simplest Frozen-Baseline Lifecycle Model (Zero Logical Schema Changes):**
     1. **Consultations (`T31`):** Use **`COMPLETED_AT IS NULL` (paired with `RELEASE_STATE = 'DRAFT'`)** as the authoritative in-progress/draft consultation signal, and **`COMPLETED_AT IS NOT NULL`** (committed atomically with `APPOINTMENT.OUTCOME = 'COMPLETED'` and `RELEASE_STATE` set to `'RELEASED'` or `'WITHHELD'`) as the authoritative finalized signal. Saving without finalizing updates `T31` in place without creating `T33` amendments and keeps `APPOINTMENT.OUTCOME = 'CONFIRMED'`.
     2. **Prescriptions (`T36` / `T37`):** Under the frozen baseline where `PRESCRIPTION.ISSUED_AT` is `NOT NULL`, **persist rows to `T36 PRESCRIPTION` only at the moment of clinical issuance** (inserting `T36` with true `ISSUED_AT` and $\ge 1$ `T37 RX_LINE` rows in one atomic transaction; keep unissued medicine composition in the doctor's active UI form state, never writing sentinel dates or 0-line unissued rows to `T36`). Use `T36.RELEASE_STATE` strictly for post-issue visibility (`'RELEASED'` vs. `'WITHHELD'`/`'REVOKED'`). *Escalation gate:* Only if the owner explicitly requires server-persisted multi-session draft prescriptions (including 0-line drafts in MySQL), route a 1-column nullability change (`PRESCRIPTION.ISSUED_AT` → nullable) through formal logical-baseline review.
     3. **Schedule Sessions (`T25` / `T26`):** Under the frozen 8-column `T25 SESSION` schema, treat a **`T25 SESSION` with zero `T26 SLOT` rows** as an unslotted draft planning shell (`C06`/`R17`), and treat **atomic generation of $\ge 1$ `T26 SLOT` rows** as session publication (making those slots active/bookable and subject to `C18` doctor-overlap checks; future withdrawal uses `T12 BLOCK`).
     4. **Strict Patient Visibility:** **Never expose any draft consultation, unissued/withheld prescription, unreleased report, or 0-slot draft session to patients or delegates.**
4. **Decisions Requiring Project-Owner Approval:**
   - Confirm the frozen-baseline lifecycle signals above — or explicitly state whether server-persisted pre-issue `PRESCRIPTION` drafts (requiring `PRESCRIPTION.ISSUED_AT` nullability revision) or slotted-but-unpublished `SESSION` drafts (requiring a new `SESSION` state attribute) justify reopening the frozen logical baseline (`b4df3aa`).

### Structured Decision Analysis

#### Existing Situation
`T31 CONSULTATION` already provides nullable `COMPLETED_AT`, four nullable `TEXT` notes, and mandatory `RELEASE_STATE`. Conversely, `T36 PRESCRIPTION` mandates `ISSUED_AT (NOT NULL)` and `RELEASE_STATE (NOT NULL)`, and `T25 SESSION` has no status flag while `C06` permits 0-child drafts on both `SESSION` (`R17`) and `PRESCRIPTION` (`R38`).

#### Problem or Uncertainty
1. **Saved-but-Unfinalized Consultations:** What exact row states exist in `T31 CONSULTATION` and `T27 APPOINTMENT` when a doctor starts seeing a patient, types partial complaint/observations, clicks "Save Draft", and closes the tab before finishing?
2. **Prescription Draft vs. Issued Representation (`High 6`):** Because `PRESCRIPTION.ISSUED_AT` is `NOT NULL`, persisting an unissued prescription in `T36` forces either a fake timestamp (forbidden) or later overwriting `ISSUED_AT` (corrupting historical audit semantics).
3. **Session Publication Signal (`High 6`):** Without a status column on `T25`, how does the database distinguish a draft session from a published, bookable session for `C06` and `C18` overlap rules?
4. **Patient Portal Exposure Risk:** Could a patient or family delegate with `GRANT.CAN_READ = 1` accidentally see half-written diagnoses, unverified draft prescriptions, or incomplete notes while `CONSULTATION` is still in progress?

#### Available Approaches
- **Approach 1 (Recommended — Zero-Schema-Change Frozen-Baseline Lifecycle):**
  - **Consultations (`T31`):** Persisted drafts use `COMPLETED_AT IS NULL` + `RELEASE_STATE = 'DRAFT'`; finalization sets `COMPLETED_AT` + `APPOINTMENT.OUTCOME = 'COMPLETED'` + `RELEASE_STATE IN ('RELEASED', 'WITHHELD')` in one transaction.
  - **Prescriptions (`T36`/`T37`):** Unissued draft composition remains transient in the doctor's active UI workspace; database persistence into `T36` + `T37` ($\ge 1$ `RX_LINE`) happens atomically upon explicit **"Issue Prescription"** action with real `ISSUED_AT`.
  - **Sessions (`T25`/`T26`):** Draft session = `T25` row with `0` `T26 SLOT` rows; **Publish Session** = atomic transaction validating `C18` active-session non-overlap and inserting all `1..N` `T26 SLOT` rows (slotted drafts do not exist; temporary suspension uses `T12 BLOCK`).
- **Approach 2 (Reopen Frozen Logical Baseline `b4df3aa` for Explicit Draft Columns/Nullability):**
  - Alter logical baseline to make `PRESCRIPTION.ISSUED_AT` nullable (`NULL` = persisted draft with `0..*` lines; `NOT NULL` = issued with `1..*` lines) and add `SESSION_STATE` to `T25 SESSION`. Rejected as the default engineering path because changing `b4df3aa` invalidates the frozen 249-attribute / 203-required checksum baseline (`SHA256SUMS`) and delays Phase 2 for non-essential draft persistence in a university semester scope — though documented cleanly as an owner escalation option if persisted prescription/slotted-session drafts are mandatory.

#### Recommended Approach
Adopt **Approach 1** (Zero Logical Schema Change), governed by five exact lifecycle rules:

1. **How Draft Consultations Work & Saving Without Finalizing (`T31`):**
   - **Start / First Save:** When the treating doctor opens a confirmed visit (`APPOINTMENT.OUTCOME = 'CONFIRMED'`), the system inserts `T31 CONSULTATION` with `STARTED_AT = <UTC now>`, **`COMPLETED_AT = NULL`**, **`RELEASE_STATE = 'DRAFT'`**, and any initial `COMPLAINT`, `OBSERVATIONS`, `PLAN`, or `FOLLOW_UP` (all nullable).
   - **Intermediate "Save Draft" Behaviour:** If the doctor saves and leaves without finalizing:
     - `CONSULTATION.COMPLETED_AT` stays `NULL` and `CONSULTATION.RELEASE_STATE` stays `'DRAFT'`.
     - `APPOINTMENT.OUTCOME` stays `'CONFIRMED'` (it is **not** counted as a completed visit in `FR-23`, `FR-25`, or `FR-35`, and **not** marked `'MISSED'` because care has started).
     - In the live OPD dashboard (`C38`), the patient automatically leaves the *"Waiting"* count (defined as `ARRIVAL_TIME IS NOT NULL` *without* a started `CONSULTATION`) and appears to the treating doctor as *"In Progress (Draft)"*.
     - Subsequent saves while `COMPLETED_AT IS NULL` update `T31` (and `T32 CONSULTATION_SYMPTOM` / `T34 DIAGNOSIS`) directly **without** creating `T33 CONSULTATION_AMENDMENT` rows.

2. **When a Consultation Becomes Finalized (`T31` + `T27`):**
   - Triggered only by an explicit **"Finalize / Complete Consultation"** action by `TREATING_DOCTOR_CODE`.
   - Executed in **one ACID transaction** (`C27`, `C28`):
     - Verify `COMPLETED_AT >= STARTED_AT`.
     - Set `CONSULTATION.COMPLETED_AT = <UTC completion instant>`.
     - Set `CONSULTATION.RELEASE_STATE = 'RELEASED'` (default for standard outpatient care timeline visibility `FR-10`, or `'WITHHELD'` if the clinician explicitly restricts patient portal release under `B01`/`H5`).
     - Set `APPOINTMENT.OUTCOME = 'COMPLETED'`.
   - Once `COMPLETED_AT IS NOT NULL`, direct overwrites of `T31` clinical text are blocked; any future edit must create a `T33 CONSULTATION_AMENDMENT` snapshot (Section 3).

3. **How Prescription Drafts and Issued Prescriptions Differ (`T36` + `T37`):**
   - **Draft Prescription (Pre-Issue UI State):** Editable medicine list inside the clinician's consultation UI before sign-off; may contain 0 lines or incomplete directions; has no `ISSUED_AT` timestamp, no `PRESCRIPTION_CODE` receipt for the patient, and **zero rows in `T36 PRESCRIPTION`**.
   - **Issued Prescription (Persisted Clinical Order):** Created when `TREATING_DOCTOR_CODE` clicks **"Issue Prescription"** (either during an active consultation or as part of consultation finalization). One transaction inserts `T36 PRESCRIPTION` (`ISSUED_AT = <exact UTC issue instant>`, `RELEASE_STATE = 'RELEASED'` or `'WITHHELD'`) **and at least one (`1..N`) complete `T37 RX_LINE` row** (`C06`, `R38`), optionally queuing a metadata-only `T06 NOTICE` (`FR-12`, omitting clinical drug text). Once issued, `T36` and `T37` rows are immutable clinical orders (never silently mutated in place).

4. **Session Draft vs. Published Lifecycle (`T25` + `T26`):**
   - **Draft Session (`COUNT(SLOT) = 0`):** A doctor may save a planning `T25 SESSION` header (`STARTS_AT`, `ENDS_AT`, `MODE`, `SLOT_DURATION`, and `PRACTICE_CODE` XOR `PLACEMENT_CODE`) with zero `T26 SLOT` rows (`C06` `R17`). Because patient discovery (`FR-06`) and booking (`FR-07`) operate strictly on `T26 SLOT`, a 0-slot session is completely unbookable and invisible to patients.
   - **Published Session (`COUNT(SLOT) >= 1`):** Publishing a session runs one transaction locking `T07 DOCTOR` (`FOR UPDATE`), verifying active affiliation/placement/unit validity (`C14`, `C16`) and zero interval overlap with any other slotted future/active `T25 SESSION` of that doctor (`C18`), and inserting the contiguous grid of `T26 SLOT` rows (`1..N`). To block bookings on a published session later without breaking historical foreign keys, the doctor records a `T12 BLOCK` (`FR-16`).

5. **Strict Patient & Delegate Visibility Matrix:**

   | Clinical / Schedule Artifact | Authoritative Visibility Predicate for Patient / Authorised `CAN_READ` Delegate | Draft Visible to Patient? |
   |---|---|---|
   | `T31 CONSULTATION` (Notes, Symptoms `T32`, Diagnoses `T34`) | `APPOINTMENT.OUTCOME = 'COMPLETED' AND CONSULTATION.COMPLETED_AT IS NOT NULL AND CONSULTATION.RELEASE_STATE = 'RELEASED'` | **Never** |
   | `T36 PRESCRIPTION` & `T37 RX_LINE` | `PRESCRIPTION.RELEASE_STATE = 'RELEASED' AND CONSULTATION.COMPLETED_AT IS NOT NULL` (or if mid-visit prescription print/view is explicitly enabled by owner, `PRESCRIPTION.RELEASE_STATE = 'RELEASED'`) | **Never** |
   | `T39 REPORT` (Diagnostic Results) | `REPORT.IS_CURRENT_RELEASED = 1 AND REPORT.RELEASED_AT IS NOT NULL` (`C30`, `C40`) | **Never** |
   | `T25 SESSION` & `T26 SLOT` | `SLOT` row exists in `T26`, parent `PRACTICE` or `PLACEMENT/UNIT/BRANCH/HOSPITAL` is active, slot unblocked by `T12 BLOCK`, and unclaimed by active `T27 APPOINTMENT` | **Never** (0-slot draft session has no `SLOT` rows) |

#### Advantages and Disadvantages
- **Advantages:** 100% compliant with the frozen 43-relation, 249-attribute, 203-`NOT NULL` baseline (`b4df3aa`) and all 42 `SHA256SUMS`; uses zero sentinel timestamps, zero external draft tables, and zero overloaded columns; prevents patient exposure to unverified clinical drafts in full alignment with HL7 FHIR and PHC MSDS.
- **Disadvantages:** Unissued prescription drafts in the browser form are not persisted across doctor logouts/devices (unless owner opts to reopen `b4df3aa` to make `PRESCRIPTION.ISSUED_AT` nullable), and pre-generating slots inside an unpublished session is disallowed (slot generation *is* publication).

#### Business-Rule Implications
- Operationalizes `C06`, `C18`, `C26–C29`, `R17`, `R34`, `R37–R38`, `FR-10`, `FR-15–16`, `FR-20–22`, and `B01`.
- Ensures `APPOINTMENT.OUTCOME` cannot become `'COMPLETED'` while `CONSULTATION.COMPLETED_AT IS NULL`, and `CONSULTATION.COMPLETED_AT` cannot become `NOT NULL` while `APPOINTMENT.OUTCOME <> 'COMPLETED'` (`C28`).

#### Database Impact
- **Frozen logical schema (`docs/dbms/*`) & Physical mapping (`database/mysql/*`):** **Zero changes** under the recommended model.

#### Exact Question Requiring Owner Approval
> **Owner Decision — Draft & Finalization Lifecycle (`T25`, `T31`, `T36`):**  
> Do you approve the **Zero-Schema-Change Lifecycle Model** — specifically:  
> 1. Representing draft consultations via `CONSULTATION.COMPLETED_AT IS NULL` and `RELEASE_STATE = 'DRAFT'` (editable in place without `T33` amendments, hidden from patients, keeping `APPOINTMENT.OUTCOME = 'CONFIRMED'` until atomic finalization sets `COMPLETED_AT` and `OUTCOME = 'COMPLETED'`),  
> 2. Persisting `T36 PRESCRIPTION` rows **only upon clinical issuance** (with true `ISSUED_AT` and $\ge 1$ `T37 RX_LINE` rows in one transaction, hiding all unissued drafts from patients; *or tell us if you instead want to reopen the frozen logical baseline to make `PRESCRIPTION.ISSUED_AT` nullable for server-persisted 0-line prescription drafts*), and  
> 3. Treating `COUNT(T26 SLOT) = 0` as an unbookable draft `T25 SESSION` and atomic `T26 SLOT` generation ($\ge 1$ slot) as session publication (*rather than reopening the frozen logical baseline to add a `SESSION_STATE` attribute*)?

---

## 5. Conditional and Cross-Row Business Rules (`C01–C41`)

### Four-Layer Evidence Classification

1. **Existing Approved SWCare Requirements:**
   - `05_Integrity_Constraints_Register.md` defines **41 numbered rule groups (`C01–C41`)**, spanning 43 PKs, **71 FK groups (`F01–F71`, reconciled in `L4` and Phase 1.1 Medium 3, including two-column composite `F65` on `OCCUPANCY → BED`)**, 8 declared AKs, 2 temporal `OCCUPANCY` candidate keys, 203 `NOT NULL` positions, and 9 conditional/filtered dependencies (`04_Exceptions_and_Validation.md`) intentionally excluded from unconditional candidate keys so historical cancellations, rejected change offers, past report versions, and expired affiliations remain stored.
2. **External Research Findings (MySQL 9.7 LTS Engine Capabilities & Limits):**
   - **Foreign Keys (`V1`, `V8`):** MySQL 8.4 LTS ignores inline column `REFERENCES` while MySQL 9.7 LTS / 26.7 enforces them; **explicit table-level `FOREIGN KEY (...) REFERENCES parent (...)` clauses** (approved in `D1`) work identically across 9.7, 8.4, and 26.7. Default `RESTRICT`/`NO ACTION` blocks parent deletion and preserves historical records (`C02`). Mandatory `NOT NULL` on both `OCCUPANCY.WARD_CODE` and `OCCUPANCY.BED_NUMBER` closes MySQL's `MATCH SIMPLE` partial-null FK bypass on `F65`.
   - **Row `CHECK` Constraints (`V9`):** Enforced natively in MySQL 9.7 InnoDB, but subject to three strict engine limits: (a) a `CHECK` constraint passes if its predicate evaluates to `TRUE` **or `UNKNOWN` (`NULL`)**, requiring explicit `IS NULL` / `IS NOT NULL` guards; (b) `CHECK` expressions must be deterministic and **cannot contain subqueries, `NOW()`, or cross-row/cross-table lookups**; and (c) MySQL prohibits `ON UPDATE` / `ON DELETE` FK referential actions on columns referenced in a `CHECK` constraint (requiring `RESTRICT`/`NO ACTION` and patch-level verification on MySQL 9.7 for `C15` on `F34`/`F35`).
   - **Nullable & Functional Unique Indexes (`V8`):** InnoDB `UNIQUE` indexes allow multiple `NULL` entries (directly enforcing `C04` on `CHANGE.REPLACEMENT_REFERENCE`). MySQL 9.7 also supports **functional unique key parts** (expressions wrapped in double parentheses evaluating to an identifier when a row condition holds and `NULL` otherwise, backed by hidden virtual generated columns) to enforce single-table filtered uniqueness (`C19` slot claim, `C22` single successor, `C40` current report, `C41` accepted offer), though functional key parts cannot back foreign keys.
   - **InnoDB Locking Reads (`V9`):** Under InnoDB's default `REPEATABLE READ` isolation, plain `SELECT` queries use non-blocking MVCC snapshots and **cannot prevent concurrent write skew** (such as two sessions booking overlapping slots for the same doctor across two branches, or two staff transferring patients into the same free bed). Cross-row and temporal-exclusion invariants require **ACID transactions acquiring `SELECT ... FOR UPDATE` exclusive locks on a deterministic parent anchor row** (e.g., `T07 DOCTOR` for doctor scheduling/overlap, `T42 BED` in lexicographical `(WARD_CODE, BED_NUMBER)` order for bed transfers).
3. **Engineering Recommendation:**
   - Implement a **Four-Tier Defense-in-Depth Enforcement Architecture** assigning every one of `C01–C41` to its strongest valid enforcement layer(s):
     - **Tier 1:** Declarative MySQL 9.7 Database Constraints (PKs, explicit table-level FKs `F01–F71` with `NO ACTION`/`RESTRICT`, AKs, nullable `UNIQUE` for `C04`, functional `UNIQUE` expressions for `C19`/`C22`/`C40`/`C41`, and `NULL`-safe single-row `CHECK` constraints).
     - **Tier 2:** ACID Transactions with Deterministic `FOR UPDATE` Parent-Anchor Locking (for interval exclusion, multi-hop graph path equality, lifecycle minima `C06`, atomic reschedule/completion/amendment/bed-transfer units).
     - **Tier 3:** Application Pre-Bind Input, Transport & Query-Grain Validation (lossless decimal/microsecond strings, character/byte bounds, `D2`/`D3` exactness, `C32`/`C38` aggregation grains, `C37` password hashing/redaction).
     - **Tier 4:** Role- & Scope-Authorized Actor Verification (RBAC/ABAC checks over active `ACCOUNT`, `GRANT`, `STAFF_DUTY`, `DUTY_PERMISSION`, `AFFILIATION`, and treating-doctor ownership).
4. **Decisions Requiring Project-Owner Approval:**
   - Approve canonical uppercase string vocabularies for policy-driving `Category` / `Label` attributes (`APPOINTMENT.OUTCOME`, `SESSION.MODE`, `AFFILIATION.ARRANGEMENT` & `DECISION`, `CONSULTATION.RELEASE_STATE`, `PRESCRIPTION.RELEASE_STATE`, `STAFF_DUTY.ROLE`) so Tier 1 `CHECK` and functional unique expressions operate deterministically under `utf8mb4_0900_bin`, and confirm whether MySQL 9.7 functional unique indexes are approved alongside Tier 2 transactional locking.

### Complete `C01–C41` Four-Tier Enforcement Assignment Matrix

| Layer | Assigned Integrity Rules | Mechanism in SWCare |
|---|---|---|
| **Tier 1 · Database Constraints** (Declarative InnoDB Schema) | `C01` (43 PKs), `C02` (`F01–F71` explicit table-level FKs, `NO ACTION`/`RESTRICT`), `C03` (8 AKs + 2 `OCCUPANCY` start keys), `C04` (nullable `UNIQUE` on `CHANGE.REPLACEMENT_REFERENCE`), `C05` (203 `NOT NULL` cols), `C09` (row end `>` start), `C15` (`PRACTICE_CODE` XOR `PLACEMENT_CODE`), `C17` (row start `<` end, `SLOT_DURATION > 0`, `MODE`), `C19`* (functional unique active slot claim), `C22`* (functional unique active successor per original), `C24` (co-presence & timestamp order on `CHANGE`/`NOTICE`), `C25`* (row co-presence of `ARRIVAL_TIME` & `CHECKIN_STAFF_CODE`), `C27` (`COMPLETED_AT >= STARTED_AT`), `C30`/`C40` (`IS_CURRENT_RELEASED = 1` requires `RELEASED_AT` + functional unique `(ORDER_CODE)` when current), `C31` (quote/currency co-presence, non-negative quote, `'PKR'`, nonzero receipt), `C34`* (row `EXITED_AT > ENTERED_AT`, `DISCHARGED_AT > ADMITTED_AT` & co-presence with `DISCHARGE_DOCTOR_CODE`), Boolean `IN (0,1)` checks (`Medium 5`) | Enforced unconditionally inside MySQL 9.7 InnoDB on every write (*starred rules combine Tier 1 single-table uniqueness/row checks with Tier 2 cross-row transactional checks*). |
| **Tier 2 · ACID Transactions & Locking** | `C06` (`R17` published session $\ge 1$ slot, `R38` issued prescription $\ge 1$ line, `R46` admission opens first occupancy), `C11` (hospital path agreement on `UNIT` & `STAFF_DUTY`), `C13` (no overlapping approved permanent `AFFILIATION` per doctor), `C14` (`PLACEMENT` hospital match & date containment in `AFFILIATION`), `C16` (`SESSION` doctor ownership & physical address for `IN_PERSON`), `C18` (`SLOT` exact duration & containment in `SESSION`; no overlapping active `SESSION` per doctor), `C19` & `C20` (atomic slot claim + no concurrent confirmed visits per doctor across any site/mode), `C21–C23` & `C41` (atomic reschedule, same patient, accepted offer match, acyclic chain, rollback preservation), `C26` & `C28` (treating-doctor match & atomic `COMPLETED` reconciliation), `C29` (atomic `PRIOR_VERSION` snapshot + `T31` update), `C30`/`C40` (atomic single-current report flip), `C33–C36` (ward-branch match, non-overlapping & contiguous bed/stay occupancy, atomic transfer & discharge rollback) | `REPEATABLE READ` transactions acquiring deterministic `FOR UPDATE` locks on parent anchor rows (`DOCTOR`, `APPOINTMENT`, `TEST_ORDER`, `ADMISSION`, `BED`) before reading predicates and writing child/state changes. |
| **Tier 3 · Application Pre-Bind & Query Validation** | `C05`/`L2` (non-blank mandatory strings & no empty-child rows), `C18` & `H7` (6-digit microsecond string parsing, `BigInt` arithmetic, `.000000`-free `DATETIME(0)` check, `Asia/Karachi` IANA validation, PKT→UTC half-open report bounds), `C31` & `H6` (base-10 string decimals, max 2 fractional digits, no IEEE 754 floats), `C32` (separate service-date vs. receipt-date aggregation queries), `C37` (`NFR-02` password hashing $\le 512$ bytes & credential exclusion from all projections/logs), `C38` (distinct patient cohort pre-join counting), `C39` (`H8` restart persistence & backup-restore count reconciliation), `D2`/`D3` (no case-folding or trimming, character/byte limit validation) | Server-side TypeScript/Node validation before SQL parameter binding, plus read-query projection and aggregation discipline. |
| **Tier 4 · Authorized Staff, Doctor & Patient Actions** | `C07` & `C08` (self vs. active verified `GRANT` with `CAN_BOOK` / `CAN_READ` / `CAN_MANAGE`, minor guardian expiry, guest receipt-only isolation), `C09` & `C10` (active purpose-specific `ACCOUNT` matching acting `PERSON` + active `STAFF_DUTY` at action time), `C12` (target-hospital admin `STAFF_DUTY` + permission for `AFFILIATION` approval & roster publication), `C23` (responder authority for `CHANGE` offers; staff cancellation authority), `C25` (branch-assigned reception `STAFF_DUTY` for physical check-in), `C26`, `C28`, `C29` & `H5` (`TREATING_DOCTOR_CODE` exclusivity for consultation completion, prescription issuance, test ordering, amendments, and clinical/report release), `C36` (branch-assigned IPD staff duty & affiliated responsible/discharging doctor) | Authenticated server-side authorization middleware verifying actor identity, active purpose login, time-valid grant/duty/affiliation, and organizational/branch scope inside the transaction. |

### Acceptance and Rejection Examples for Important Rules

All examples below use strictly fictional SWCare identifiers, UTC storage instants (with PKT equivalents noted), and `PKR` amounts.

| Rule(s) & Tier(s) | Business Obligation | Concrete Acceptance Example (Valid) | Concrete Rejection Example (Invalid — Blocked) |
|---|---|---|---|
| **`C02` / `F65`** *(Tier 1: Composite Table-Level FK)* | `OCCUPANCY (WARD_CODE, BED_NUMBER)` must match one existing `BED` pair as a single ordered unit. | `BED` contains `('WARD-GEN-1', 'B-01')` and `('WARD-ICU-1', 'B-02')`. Inserting `OCCUPANCY` for `STAY-101` with `('WARD-GEN-1', 'B-01')` succeeds. | Inserting `OCCUPANCY` with cross-paired `('WARD-GEN-1', 'B-02')` fails immediately via composite `F65` even though `'WARD-GEN-1'` and `'B-02'` each exist separately in `BED`. |
| **`C04` & `C22`** *(Tier 1: Nullable/Functional Unique + Tier 2: Chain Traversal)* | Each supplied `REPLACEMENT_REFERENCE` occurs at most once; multiple pending/rejected requests allow `NULL`; at most one successful successor per original; no cycles. | `CHANGE` rows `REQ-01` (`DECISION='REJECTED'`, `REPLACEMENT_REFERENCE=NULL`) and `REQ-02` (`DECISION='APPROVED'`, `ORIGINAL='BK-10'`, `REPLACEMENT='BK-11'`) for `'BK-10'` both succeed. | Inserting `REQ-03` with `REPLACEMENT_REFERENCE='BK-11'` (duplicate replacement) fails `C04`; approving `REQ-04` giving `'BK-10'` a second active successor `'BK-12'` or linking `'BK-11' → 'BK-10'` (cycle) fails `C22` and rolls back. |
| **`C06` (`R17`, `R38`, `R46`)** *(Tier 2: Transactional Lifecycle Minima)* | Draft session allows 0 slots while published requires $\ge 1$; issued prescription requires $\ge 1$ `RX_LINE`; every `ADMISSION` opens with an `OCCUPANCY`. | Saving unslotted draft `SESSION` `'SES-01'` succeeds; issuing `PRESCRIPTION` `'RX-50'` together with `RX_LINE` `('RX-50', 1, 'Paracetamol', '500 mg', 'TID', '5 days')` in one commit succeeds; admitting `'STAY-20'` together with `'MOV-20A'` at `ADMITTED_AT` succeeds. | Publishing `'SES-01'` with 0 slots, committing `'RX-50'` in `T36` with 0 `T37` rows, or committing `ADMISSION` `'STAY-21'` without an initial `T43 OCCUPANCY` row is rejected and rolled back. |
| **`C07` & `C08`** *(Tier 4: Delegate & Guardian Scope Authorization)* | Self-booking uses self authority; acting for another patient requires a verified, unexpired `GRANT` with the specific permission flag (`CAN_BOOK` vs. `CAN_READ`). | Daughter `'PER-SARA'` holds verified `GRANT` `'GR-09'` for father `'PER-TARIQ'` (`VALID_FROM='2026-01-01'`, `ENDS_AT=NULL`, `CAN_BOOK=1`, `CAN_READ=0`) and books `'BK-88'` (`BOOKER='PER-SARA'`, `PATIENT='PER-TARIQ'`). Accepted. | `'PER-SARA'` attempts to read `'PER-TARIQ'`'s released consultation diagnosis using `'GR-09'` (`CAN_READ=0`), or attempts to book using an expired grant (`ENDS_AT='2026-11-01'`). Rejected (`403 Forbidden`). |
| **`C11`, `C12` & `C14`** *(Tier 2: Cross-Path Match + Tier 4: Hospital Admin Authority)* | `UNIT` branch & department, and `PLACEMENT` unit & affiliation, must belong to the same `HOSPITAL`, within approved affiliation dates, approved by that hospital's active administrator. | Admin `'STF-SKM-01'` (active admin `STAFF_DUTY` at `'HOSP-SKM'`) approves `'AFF-01'` (`'HOSP-SKM'`, `EFFECTIVE_FROM='2026-12-01'`, `ENDS_AT='2027-12-01'`), and creates `PLACEMENT` `'PLC-01'` at `'UNIT-SKM-ONC-JT'` (`'HOSP-SKM'`) for `'2026-12-10'` to `'2027-06-30'`. Accepted. | Admin of `'HOSP-FMH'` tries to approve `'AFF-01'` for `'HOSP-SKM'` (`C12` rejected), or `'PLC-01'` links `'AFF-01'` (`'HOSP-SKM'`) to a `UNIT` belonging to `'HOSP-FMH'` or starts `'2026-11-15'` before `EFFECTIVE_FROM` (`C14` rejected). |
| **`C13`** *(Tier 2: Doctor-Locked Temporal Exclusion)* | Per doctor, approved `'PERMANENT'` affiliations cannot have overlapping `[EFFECTIVE_FROM, ENDS_AT)` intervals across any hospitals, while concurrent `'VISITING'` terms are allowed. | `'DOC-SABEEN'` holds approved `'PERMANENT'` affiliation at `'HOSP-SKM'` (`2026-01-01` to `NULL`) and adds an approved `'VISITING'` affiliation at `'HOSP-DH'` (`2026-06-01` to `2026-12-31`). Accepted. | Approving a second `'PERMANENT'` affiliation for `'DOC-SABEEN'` at `'HOSP-FMH'` starting `2026-09-01` while her `'HOSP-SKM'` permanent term (`ENDS_AT IS NULL`) remains open is rejected under `DOCTOR` `FOR UPDATE` lock. |
| **`C15` & `C16`** *(Tier 1: Row XOR Check + Tier 2: Doctor & Address Match)* | Every `SESSION` has `PRACTICE_CODE` XOR `PLACEMENT_CODE`; doctor must own the practice/placement; `IN_PERSON` mode requires a physical street/city address. | `'SES-10'` sets `MODE='IN_PERSON'`, `PRACTICE_CODE='PRAC-SABEEN-1'` (owned by `'DOC-SABEEN'`, non-null `STREET` & `CITY`), and `PLACEMENT_CODE=NULL`. Accepted. | `'SES-11'` sets both `PRACTICE_CODE` and `PLACEMENT_CODE` non-null (or both `NULL`) — rejected by `C15` row check; `'SES-12'` sets `MODE='IN_PERSON'` on an online-only `PRACTICE` with `STREET=NULL` — rejected by `C16`. |
| **`C17` & `C18`** *(Tier 1: AKs & Row Check + Tier 2/3: `BigInt` Duration & Active Session Exclusion)* | `SLOT` lies inside `SESSION` with exact `ENDS_AT - STARTS_AT = SLOT_DURATION` in microseconds; no overlapping active/published sessions per doctor. | `SESSION` (`12:00:00.000000`–`13:00:00.000000` UTC, `SLOT_DURATION=900000000`) generates 4 contiguous 15-min slots (`12:00`–`12:15`, ..., `12:45`–`13:00`). Accepted. | Inserting a slot `12:00:00.000000`–`12:15:00.000500` (off by `500` µs from `900,000,000` µs) or publishing a second active session `12:30`–`13:30` UTC for the same doctor at another clinic is rejected. |
| **`C19` & `C20`** *(Tier 1: Functional Unique + Tier 2: `DOCTOR` + `SLOT` `FOR UPDATE` Transaction)* | At most one active booking per slot (allowing reuse after cancellation) and zero concurrent confirmed visits for the same doctor across any slots/sites. | `'BK-01'` on `'SLT-9'` is cancelled via `CHANGE` (`OUTCOME='CANCELLED'`); later `'BK-02'` claims `'SLT-9'` (`OUTCOME='CONFIRMED'`). Accepted. Under two simultaneous claims for free `'SLT-10'`, connection A commits and connection B receives conflict. | Connection B attempts to confirm `'SLT-10'` while `'BK-02'` is `'CONFIRMED'` on `'SLT-10'`, OR attempts to confirm an overlapping slot `'SLT-99'` (`12:10`–`12:25` UTC) for the same doctor during `'SLT-9'` (`12:00`–`12:15` UTC). Rejected (`409 Conflict`). |
| **`C21`, `C23`, `C24` & `C41`** *(Tier 1: `CHECK`/Functional Unique + Tier 2: Atomic Move)* | At most one accepted `CHANGE_SLOT` per request; replacement must use that accepted slot for the same patient; decision/response require actor and timestamps $\ge$ `REQUESTED_AT`. | Request `'REQ-20'` on `'BK-50'` (`PATIENT='PAT-ALI'`) offers `'SLT-A'` and `'SLT-B'`; patient accepts `'SLT-B'` (`ACCEPTED_AT` set on `'SLT-B'` only); move creates `'BK-51'` on `'SLT-B'` for `'PAT-ALI'` and sets `'BK-50'` `OUTCOME='REPLACED'`. Accepted. | Accepting both `'SLT-A'` and `'SLT-B'` on `'REQ-20'` fails `C41`; creating replacement `'BK-51'` on unaccepted `'SLT-C'`, changing `PATIENT_CODE` to `'PAT-ZARA'`, or recording `DECIDED_AT` without `DECIDED_BY` fails `C21`/`C24` and leaves `'BK-50'` confirmed. |
| **`C25`, `C26`, `C27` & `C28`** *(Tier 1: Row Checks + Tier 2: Atomic Outcome Sync + Tier 4: Branch Staff & Treating Doctor)* | In-person arrival requires branch-assigned receptionist and timestamp; online needs neither; only slot's treating doctor completes consultation (`COMPLETED_AT >= STARTED_AT`) reconciled atomically with `OUTCOME='COMPLETED'`. | Johar Town receptionist `'STF-REC-JT'` checks in `'BK-60'` at Johar Town branch (`ARRIVAL_TIME` + `CHECKIN_STAFF_CODE`); scheduled doctor `'DOC-SABEEN'` starts `CONSULTATION` at `12:05` UTC and finalizes at `12:18` UTC, updating `'BK-60'` `OUTCOME='COMPLETED'`. Accepted. | Gulberg receptionist `'STF-REC-GLB'` tries to check in Johar Town `'BK-60'` (`C25` rejected); another doctor `'DOC-OMAR'` tries to complete `'BK-60'` (`C26` rejected); or `COMPLETED_AT` (`12:01`) precedes `STARTED_AT` (`12:05`) (`C27` rejected). |
| **`C29`, `C30` & `C40`** *(Tier 1: AK & Functional Unique + Tier 2: `TEST_ORDER` / `CONSULTATION` Lock + Tier 4: Clinical Auth)* | Amendments preserve `PRIOR_VERSION` snapshot atomically; `REPORT` versions are unique per `(ORDER_CODE, VERSION_NUMBER)` with at most one `IS_CURRENT_RELEASED=1` (which requires `RELEASED_AT`). | `'ORD-07'` has `('ORD-07', 1)` (`IS_CURRENT_RELEASED=0`, `RELEASED_AT='2026-12-10 08:00:00.000000'`) and corrected `('ORD-07', 2)` (`IS_CURRENT_RELEASED=1`, `RELEASED_AT='2026-12-11 09:30:00.000000'`) flipped in one transaction. Accepted. | Inserting `('ORD-07', 3)` with `IS_CURRENT_RELEASED=1` and `RELEASED_AT=NULL` fails `C30` row check; leaving both version 2 and version 3 with `IS_CURRENT_RELEASED=1` fails `C40` functional unique index. |
| **`C31` & `C32`** *(Tier 1: Row Check + Tier 2: Overpayment/Refund Bound + Tier 3: Dual-Grain Aggregation)* | Quoted fee requires `'PKR'` currency; separate receipt sums from once-per-completed-visit service-value sums. | Completed `'BK-70'` (`QUOTED_FEE=2000.00`, `CURRENCY='PKR'`) has two partial receipts of `1200.00` and `800.00`. Service-value report sums `'BK-70'` once as `PKR 2,000.00`; receipt report sums `PKR 2,000.00` by `RECEIVED_AT`. Accepted. | Inserting `'BK-71'` with `QUOTED_FEE=1500.00` and `CURRENCY=NULL` (or `'pkr'`) fails `C31`; recording a third receipt of `500.00` on `'BK-70'` (total `2500.00 > 2000.00`) or joining `APPOINTMENT` directly to `PAYMENT` (inflating quoted value to `4000.00`) is rejected. |
| **`C33`, `C34`, `C35` & `C36`** *(Tier 1: Temporal Keys & Row Checks + Tier 2: Lexicographical `BED` Locking)* | Ward must belong to `ADMISSION.BRANCH_CODE`; `[ENTERED_AT, EXITED_AT)` at `DATETIME(0)` must be positive, contiguous (`old.EXITED_AT = new.ENTERED_AT`), non-overlapping per stay and bed, and closed atomically on discharge. | `'STAY-90'` at `'BR-JT'` admits at `09:00:00` into `('W-GEN', '04')`, transfers at `15:00:00` closing `('W-GEN', '04')` (`EXITED_AT='15:00:00'`) and opening free `('W-ICU', '02')` (`ENTERED_AT='15:00:00'`), and discharges next day at `10:00:00` closing `('W-ICU', '02')`. Accepted. | Attempting transfer into already-occupied `('W-ICU', '02')`, leaving a 5-minute gap (`EXITED_AT='15:00:00'`, next `ENTERED_AT='15:05:00'`), passing fractional seconds `'15:00:00.500'`, picking a bed in `'BR-GLB'`, or transferring after `DISCHARGED_AT` fails and rolls back leaving `('W-GEN', '04')` occupied. |

### Structured Decision Analysis (Rule Enforcement Strategy)

#### Existing Situation
`database/mysql/mapping.csv` (`00d0bab`) declares unconditional primary keys, alternate keys, `NOT NULL` flags, and foreign keys `F01–F71`, but intentionally leaves conditional uniqueness (`C04`, `C19`, `C22`, `C40`, `C41`), row `CHECK` predicates, transactional locking orders, and service-level authorization rules to a separate Phase 1.1/Phase 2 enforcement plan.

#### Problem or Uncertainty
1. **Unconditional vs. Conditional Uniqueness:** Adding naive unconditional `UNIQUE` constraints on `APPOINTMENT.SLOT_CODE`, `CHANGE.ORIGINAL_REFERENCE`, `REPORT.ORDER_CODE`, or `CHANGE_SLOT.REQUEST_CODE` would break slot reuse after cancellation, multiple declined reschedule requests, multi-version report history, and multi-slot change offers (`High 7`).
2. **MySQL `CHECK` vs. FK Interaction (`V9`):** MySQL restricts FK referential actions on columns referenced by `CHECK` constraints (`C15` on `SESSION.PRACTICE_CODE`/`PLACEMENT_CODE`) and silently passes `UNKNOWN` when nullable columns lack explicit `IS NULL`/`IS NOT NULL` guards.
3. **Concurrency Write Skew & Deadlocks:** Without deterministic parent-anchor `FOR UPDATE` locking order, two concurrent requests on different slots of the same doctor (`C19`/`NFR-03`) or simultaneous ward/ICU bed swaps (`C34`/`C36`) can violate invariants or deadlock.
4. **Controlled Category Vocabularies (`High 2`):** Under `utf8mb4_0900_bin`, predicates like `OUTCOME = 'COMPLETED'` or `ARRANGEMENT = 'PERMANENT'` only work reliably if the exact canonical uppercase string tokens are fixed before Phase 2 DDL.

#### Available Approaches
- **Approach 1 (Recommended — Four-Tier Defense-in-Depth: Explicit Table-Level FKs + `NULL`-Safe Row `CHECK`s + Functional Unique Indexes + Deterministic Parent-Anchor `FOR UPDATE` Transactions + RBAC/ABAC Middleware):**
  - Combines declarative MySQL 9.7 guarantees for single-row and filtered single-table invariants with serialized parent-row locking (`DOCTOR`, `APPOINTMENT`, `TEST_ORDER`, `ADMISSION`, `BED`) for cross-row/temporal exclusion and strict service-layer actor scope checks.
- **Approach 2 (Application-Only Enforcement Without Functional Unique Indexes or `CHECK` Constraints):**
  - Relies solely on Node.js checks for conditional uniqueness and single-row domain rules. Rejected because direct database writes, race conditions, or bug regressions could persist invalid boolean flags (`2`), inverted start/end times, or two `IS_CURRENT_RELEASED = 1` reports for the same test order.
- **Approach 3 (Database Triggers for All Cross-Table Business Rules):**
  - Encodes RBAC, multi-hop joins, and temporal overlap checks inside complex `BEFORE INSERT/UPDATE` triggers. Rejected as primary coordination mechanism because triggers under InnoDB `REPEATABLE READ` still require explicit locking reads to prevent write skew, obscure error codes returned to the Next.js API, and complicate maintenance in a university project — though simple fail-safe triggers remain a clean fallback if a specific MySQL 9.7 patch restricts `C15`'s FK-column `CHECK`.

#### Recommended Approach
Adopt **Approach 1** (Four-Tier Defense-in-Depth) as detailed in the `C01–C41` matrix above, pinned to canonical uppercase ASCII tokens (`'CONFIRMED'`, `'CANCELLED'`, `'REPLACED'`, `'MISSED'`, `'COMPLETED'`; `'IN_PERSON'`, `'ONLINE'`; `'PERMANENT'`, `'CONTRACT'`, `'VISITING'`; `'DRAFT'`, `'RELEASED'`, `'WITHHELD'`) and deterministic lock ordering (`DOCTOR → SESSION → SLOT → APPOINTMENT → CHANGE`; `ADMISSION → BED` sorted by `(WARD_CODE, BED_NUMBER)`).

#### Advantages and Disadvantages
- **Advantages:** Maximizes declarative database protection in MySQL 9.7 LTS while remaining 100% compatible with MySQL 8.4 LTS fallback (`D1`); prevents race conditions (`NFR-03`) and partial failures (`NFR-04`); keeps every business rule traceable to a concrete acceptance and rejection test fixture.
- **Disadvantages:** Requires patch-level verification of `C15` (`CHECK` referencing `F34`/`F35` with `NO ACTION`) and functional unique indexes on a disposable MySQL 9.7 instance once Phase 2 online verification is separately authorized.

#### Business-Rule Implications
- Complete coverage of all 41 integrity groups (`C01–C41`), all 71 foreign-key groups (`F01–F71`), and `NFR-01` through `NFR-09` without inventing any new candidate key or unconditional FD.

#### Database Impact
- **Frozen logical schema (`docs/dbms/*`) & Mapping CSV columns/keys (`database/mysql/*`):** **Zero changes** to the 43 relations, 249 attributes, 53 candidate keys, or 209 minimal-cover FDs. All Tier 1 row `CHECK`s and functional unique indexes are physical enforcement artifacts slated for Phase 2 DDL after owner sign-off.

#### Exact Question Requiring Owner Approval
> **Owner Decision — Conditional Constraint Vocabularies & Physical Enforcement Plan (`C01–C41`):**  
> Do you approve:  
> 1. Standardizing policy-driving `Category` / `Label` values to **canonical uppercase ASCII tokens** (specifically `APPOINTMENT.OUTCOME` $\in$ `{'CONFIRMED', 'CANCELLED', 'REPLACED', 'MISSED', 'COMPLETED'}`, `SESSION.MODE` $\in$ `{'IN_PERSON', 'ONLINE'}`, `AFFILIATION.ARRANGEMENT` $\in$ `{'PERMANENT', 'CONTRACT', 'VISITING'}`, `AFFILIATION.DECISION` $\in$ `{'PENDING', 'APPROVED', 'REJECTED', 'RETURNED'}`, and `RELEASE_STATE` $\in$ `{'DRAFT', 'RELEASED', 'WITHHELD'}`), and  
> 2. Adopting the **Four-Tier Enforcement Plan** — including MySQL 9.7 functional unique indexes for single-table filtered uniqueness (`C19` active slot claim where `OUTCOME NOT IN ('CANCELLED', 'REPLACED')`, `C22` active successor, `C40` current released report, `C41` accepted offer), `NULL`-safe single-row `CHECK` constraints (with `NO ACTION`/`RESTRICT` on all 71 FKs), and deterministic parent-anchor `FOR UPDATE` locking transactions?

---

## Consolidated Owner Decision Checklist (Ready for Recording in Decision Register)

Once reviewed by the project owner, recording answers to these five items in [`SWCare-Phase-1.1-Owner-Decision-Register.md`](SWCare-Phase-1.1-Owner-Decision-Register.md) (alongside open credential/login items `D4–D6`) will close the policy gate for Phase 2 physical verification:

| Item | Recommended Owner Resolution | Physical Mapping Impact (`database/mysql/*`) | Logical Schema Impact (`docs/dbms/*`) |
|---|---|---|---|
| **1. H6 Money & Payments** | `DECIMAL(19,2)`, canonical `'PKR'`, bidirectional quote/currency co-presence, immutable completed/paid `QUOTED_FEE`, failed payments excluded, append-only signed `PAYMENT.AMOUNT <> 0` (`>0` receipt, `<0` refund) bounded to `[0, QUOTED_FEE]`, separate `C32` service-date vs. receipt-date sums. | Update 2 cells (`T27.QUOTED_FEE`, `T35.AMOUNT`) from `DECIMAL(19,4)` to `DECIMAL(19,2)`. | **None** |
| **2. H7 Time & Reporting** | UTC `DATETIME(6)` / `DATETIME(0)` storage, IANA `Asia/Karachi` (`PKT`, `UTC+05:00`) half-open `[00:00, next 00:00)` daily / ISO-Monday weekly / calendar monthly windows projected to UTC, lossless `BigInt` µs transport, `CHANGE.DECIDED_AT` for cancel/move time, `SLOT.STARTS_AT` for service-date fee reports & `CONSULTATION.COMPLETED_AT` for clinical cohorts. | **None** (retains existing types). | **None** |
| **3. Clinical Amendment History** | Complete pre-amendment `T31 CONSULTATION` narrative snapshot in `T33.PRIOR_VERSION` (`MEDIUMTEXT`, $\le 2\text{ MiB}$ cap), mandatory explanation in `T33.CORRECTION`, append-only post-completion `FOR UPDATE` transaction by `TREATING_DOCTOR_CODE`. | Update 1 cell (`T33.PRIOR_VERSION`) from `TEXT` to `MEDIUMTEXT`. | **None** |
| **4. Draft Lifecycles (`T25`, `T31`, `T36`)** | `T31`: `COMPLETED_AT IS NULL` + `RELEASE_STATE='DRAFT'` (in-place saves, hidden from patients) → atomic finalization sets `COMPLETED_AT` + `OUTCOME='COMPLETED'`. `T36`: persist only upon clinical issuance with real `ISSUED_AT` and $\ge 1$ `RX_LINE`. `T25`: 0 slots = draft; atomic slot generation ($\ge 1$ slot) = published. | **None** (retains existing types & nullability). | **None** *(unless owner opts into nullable `PRESCRIPTION.ISSUED_AT`)* |
| **5. `C01–C41` Enforcement Plan** | Canonical uppercase tokens for policy categories + Four-Tier Enforcement (71 explicit `NO ACTION` FKs, `NULL`-safe `CHECK`s, nullable/functional unique indexes for `C04`/`C19`/`C22`/`C40`/`C41`, deterministic parent-anchor `FOR UPDATE` transactions, pre-bind validation, RBAC/ABAC checks). | **None** to CSV columns/keys; guides Phase 2 DDL & service tests. | **None** |

---

## Authoritative Sources & References

### Approved SWCare Repository Baseline
- [Requirements Specification V2.0 (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/01-requirements/Requirements.md)
- [Entity & Attribute Register (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/03_Entity_and_Attribute_Register.md) · [Cardinality & Participation Matrix (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/05_Cardinality_and_Participation_Matrix.md)
- [Relation Register (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/02_Relation_Register.md) · [Primary & Alternate Keys (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/03_Primary_Key_Register.md) · [Foreign Keys `F01–F71` (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/04_Foreign_Key_Register.md) · [Integrity Constraints Register `C01–C41` & `H1–H8` (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/05_Integrity_Constraints_Register.md)
- [FD Correction Decisions (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/00_Correction_Decisions.md) · [Exceptions & Conditional Dependencies (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/04_Exceptions_and_Validation.md) · [BCNF Normalization Review (`b4df3aa`)](https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/05-normalization/README.md)
- [Phase 1 MySQL Mapping (`00d0bab`)](https://github.com/shahabofficialkhan/medicore-prototype/tree/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql) · [Phase 1.1 Physical Mapping Review (`39fe190`)](SWCare-Phase-1.1-Physical-Mapping-Review.md) · [Phase 1.1 Owner Decision Register (`39fe190`)](SWCare-Phase-1.1-Owner-Decision-Register.md)

### Official MySQL 9.7 LTS Technical Documentation
- Oracle MySQL 9.7 Reference Manual — [Fixed-Point Types (Exact Value) — `DECIMAL`, `NUMERIC`](https://dev.mysql.com/doc/refman/9.7/en/fixed-point-types.html) and [Precision Math Expression Handling](https://dev.mysql.com/doc/refman/9.7/en/precision-math-expressions.html)
- Oracle MySQL 9.7 Reference Manual — [The `DATE`, `DATETIME`, and `TIMESTAMP` Types](https://dev.mysql.com/doc/refman/9.7/en/datetime.html), [Fractional Seconds in Time Values](https://dev.mysql.com/doc/refman/9.7/en/fractional-seconds.html), and [Date and Time Functions](https://dev.mysql.com/doc/refman/9.7/en/date-and-time-functions.html)
- Oracle MySQL 9.7 Reference Manual — [String Type Syntax (`TEXT`, `MEDIUMTEXT`)](https://dev.mysql.com/doc/refman/9.7/en/string-type-syntax.html), [Data Type Storage Requirements](https://dev.mysql.com/doc/refman/9.7/en/storage-requirements.html), and [Unicode Character Sets (`utf8mb4_0900_bin` `NO PAD`)](https://dev.mysql.com/doc/refman/9.7/en/charset-unicode-sets.html)
- Oracle MySQL 9.7 Reference Manual — [`FOREIGN KEY` Constraints](https://dev.mysql.com/doc/refman/9.7/en/create-table-foreign-keys.html), [`CHECK` Constraints](https://dev.mysql.com/doc/refman/9.7/en/create-table-check-constraints.html), [Functional Key Parts in `CREATE INDEX`](https://dev.mysql.com/doc/refman/9.7/en/create-index.html), and [InnoDB Locking Reads (`FOR SHARE` and `FOR UPDATE`)](https://dev.mysql.com/doc/refman/9.7/en/innodb-locking-reads.html)

### Healthcare Information Systems, Currency, and Pakistan Regulatory Standards
- HL7 International — [FHIR R5 `Encounter` Resource & Status Lifecycle](https://hl7.org/fhir/encounter.html), [`MedicationRequest` (`draft` vs. `active`)](https://hl7.org/fhir/medicationrequest.html), [`Composition` Clinical Document Amendments](https://hl7.org/fhir/composition.html), and [`Provenance` Resource](https://hl7.org/fhir/provenance.html)
- OpenMRS & Bahmni Clinical EHR Documentation — [Encounter, Visit & Order Lifecycle](https://bahmni.atlassian.net/wiki/spaces/BAH/overview) (outpatient consultation save vs. finalization and patient-portal suppression of unverified draft orders)
- Punjab Healthcare Commission (PHC) — [Minimum Service Delivery Standards (MSDS) Reference Manuals for Hospitals and Clinics](https://www.phc.org.pk/) (Information Management Systems: contemporaneous clinical authentication, prohibition of overwriting signed medical entries, attributable amendment protocols, and PMDC-registered practitioner prescription issuance)
- ISO 4217 Maintenance Agency & State Bank of Pakistan (SBP) — Currency specification for Pakistani Rupee (`PKR`, numeric code `586`, minor unit scale `2`, demonetization of physical paisa coins)
- IANA Time Zone Database (`tzdb`) — `Asia/Karachi` zone record (`PKT`, fixed `UTC+05:00` year-round since November 2009; historical DST observations in 2002 and 2008–2009)
