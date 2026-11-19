# Proposed shared API contract

Review the examples at bootstrap, then commit the agreed version before dividing the build. These routes are a contract, not evidence of implementation.

| Route | Input | Success | Recoverable case |
| --- | --- | --- | --- |
| POST /api/intake | JSON message and optional area preference | Structured scheduling filters | Clarification, care-team handoff, or manual fallback |
| GET /api/slots | Area and optional date, time, doctor name or specialty | Ordered array of open slots | Empty array or a clear input error |
| POST /api/bookings | Slot ID, stable request ID and fictional patient ID | Saved booking and reference | Slot conflict or reused request ID with different payload |

## Intake example

Input:

```json
{"message":"General physician near Johar Town today after 5 p.m."}
```

Output with an illustrative clock set to 22 November 2026 in PKT:

```json
{"status":"ready","filters":{"area":"johar-town","date":"2026-11-22","after":"17:00","specialty":"general-physician"}}
```

Alternatives: `{"status":"clarify","message":"Which area should I search?"}` or `{"status":"manual_search","message":"Choose the area and time below."}`. Clinical input may receive a `handoff` state if that preview is implemented. Keep the scheduling response structured. The server validates extracted fields and resolves relative times using the PKT clock.

## Slot search example

`GET /api/slots?area=johar-town&date=2026-11-22&after=17:00&specialty=general-physician`

```json
{"slots":[{"slotId":"slot-01","doctorName":"Dr. Amina Example","specialty":"General Physician","clinicName":"Example Clinic","area":"Johar Town","startsAt":"2026-11-22T17:30:00+05:00"}]}
```

## Booking example

```json
{"slotId":"slot-01","requestId":"req-demo-01","patientId":"demo-patient-01"}
```

```json
{"status":"confirmed","reference":"MC-DEMO-0001","slotId":"slot-01","doctorName":"Dr. Amina Example","clinicName":"Example Clinic","startsAt":"2026-11-22T17:30:00+05:00"}
```

Use HTTP 201 for a new booking and HTTP 200 for a successful same-request replay. Use HTTP 409 with `SLOT_UNAVAILABLE` when another request has taken the slot and refresh availability. Use HTTP 409 with `REQUEST_ID_CONFLICT` if the same patient/request key is reused with a different slot. Invalid input receives HTTP 400. Treat patient ID as fictional demo input. Persist the booking and the scoped request ID in one transaction. An actual database uniqueness rule must protect the active reservation for each slot.
