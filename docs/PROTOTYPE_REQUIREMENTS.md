# MediCore prototype requirements

The Sunday demo follows a patient in Lahore who needs a nearby doctor quickly. The application stage is **Prototype / Wireframe**. The acceptance criteria below take precedence over earlier discovery-only or staff-approval concepts.

## Required behavior

| ID | Requirement | Verification |
| --- | --- | --- |
| FR-01 | Start with an area and optional date/time, doctor name or stated specialty. Ask for a missing area or ambiguous date when needed. | Enter “General physician near Johar Town today after 5 p.m.” and inspect the fields used to search. |
| FR-02 | Interpret a natural-language request as structured scheduling preferences. Give loading feedback and provide manual search when AI is unavailable or uncertain. | Run a clear intake, an ambiguous input and an AI-unavailable case. Record whether the AI call is live or simulated. |
| FR-03 | Show eligible fictional providers, clinic locations and genuinely open slots in PKT. Honor the stated filters and show a useful empty state. | Verify that ineligible providers, unavailable slots and past slots are absent. Check that results are ordered by earliest match within the area, using distance as a tie-breaker only if available. |
| FR-04 | Confirm only after saving the slot reservation. Show doctor, clinic, time and a booking reference. Persist booking state across refresh and reflect it in the underlying schedule or simple staff view. | Book, refresh, and verify the saved record and unavailable slot. |
| FR-05 | Reserve a slot atomically and return the original booking for a same-request retry. A different booking competing for that slot receives an unavailable status and refreshed choices. | Send concurrent claims from two fictitious patients. Exactly one succeeds. Retry the successful request and see the same reference. |

## Scope and data

Required inputs and states fit in a single patient route with search, available slots and confirmation states. The data can start with provider/clinic records, available slots and reservations using synthetic patients. The clinic chooses demo opening hours. If AI is simulated during recording, label it clearly and show that saving the appointment and handling conflicts actually work. Track search and confirmation time separately in rehearsal.

AI interprets explicit scheduling preferences and can use verified administrative information. Treat clinical questions as a potential care-team handoff. A live assistant, full staff portal, real provider credential verification, visit-verified reviews, telemedicine, specialist marketplace, step tracking, transport, insurance and devices belong in subsequent milestones.

## Submission acceptance

Demonstrate search, slot selection, saved confirmation and the conflict behavior from a stable commit. Use clearly labeled fictional data. Verify the deck and demo video links while signed out. Show the roadmap as future work. The prototype and pitch test are separate from approval to handle real patient data or deploy a production application.
