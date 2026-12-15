# SWCare staff API contract

All routes use JSON, same-origin cookies, and `{error:{code,message}}` on failure. `401` means no staff session, `403` means insufficient scope, `404` means an unavailable record, `409` means a state conflict, and `422` means invalid input. The server derives actor, doctor, hospital and branch from its session and current database permissions. Clients never send an actor ID.

| Route | Input | Success | Permission |
|---|---|---|---|
| POST /api/staff/login | `{login:string,password:string}` | `{role,personCode,hospitalCode?,branchCode?}` and HttpOnly session cookie | Active purpose-specific staff or professional account |
| GET /api/staff/session | none | Same identity or 401 | Authenticated staff |
| POST /api/staff/logout | none | `{ok:true}` and cleared cookie | Authenticated staff |
| GET /api/staff/appointments?branch=...&date=YYYY-MM-DD | query | `{appointments:[{reference,patientCode,doctorCode,startsAt,mode,outcome,arrivalTime}]}` | Reception for assigned branch, doctor for own bookings, administrator for own hospital |
| POST /api/staff/appointments/{reference}/check-in | `{}` | `{reference,outcome,arrivalTime}` | Assigned reception with CHECK_IN duty |
| POST /api/staff/consultations | `{visitCode,reference,complaint}` | `{visitCode,reference}` | Treating doctor |
| POST /api/staff/consultations/{visitCode}/complete | `{plan}` | `{visitCode,outcome:"COMPLETED",releaseState:"PRIVATE"}` | Treating doctor |
| GET /api/staff/hospital/overview?date=YYYY-MM-DD | query | `{branches,departments,patients,currentDoctors,pendingAffiliations,bookingRecords,completions,waiting}` | Active hospital administrator |
| GET /api/staff/branches/{branch}/beds | none | `{beds:[{wardCode,wardType,bedNumber,available}]}` | Assigned IPD worker |
| GET /api/staff/branches/{branch}/stays?patient=... | query | `{movements:[...],capacity:[...]}` | Assigned IPD worker |
| POST /api/staff/admissions | `{stayReference,patientCode,branchCode,movementCode,wardCode,bedNumber,doctorCode,time}` | `{stayReference}` | Assigned IPD worker after responsible doctor check |
| POST /api/staff/admissions/{stay}/transfers | `{movementCode,wardCode,bedNumber,doctorCode,time}` | `{stayReference}` | Assigned IPD worker |
| POST /api/staff/admissions/{stay}/discharge | `{doctorCode,time}` | `{stayReference}` | Assigned IPD worker |

Dates are interpreted in Asia/Karachi and converted to half-open UTC bounds. Times returned are UTC strings. No endpoint releases clinical notes, collects payments, or permits independent practice reception. The API must drain all MySQL procedure result sets. Staff frontend and backend should integrate only routes marked implemented in the backend handoff.

## Consolidated additional privilege proposal

The existing restricted roles need scoped account lookup for login, a server-owned session store outside the 43 business relations, and a narrowly scoped appointment queue read. A doctor queue requires its own view or procedure. Grant these to dedicated server pools after review of authentication and scope tests. No wildcard base-table grant is requested.
