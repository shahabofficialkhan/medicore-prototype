# SWCare frontend design audit

14 December 2026 · [Reviewed snapshot 5276678](https://github.com/shahabofficialkhan/medicore-prototype/tree/52766789c21ac8bb6bbe90d433470ebe057bf90f/app) · [Requirements](../dbms/01-requirements/Requirements.md)

No newer published Antigravity application revision was visible during the review. The app tree matched origin/main. The last commit touching app was 052977a. These findings apply to that snapshot only. No frontend file was edited.

## Reproduction

A clean archive ran in production mode with an isolated SQLite file, fictional roles, no live AI and browser requests limited to loopback. Chrome 158.0.8127.108 ran headlessly at 320, 390 and 1440 CSS pixels wide and 850 high with reduced motion requested. Open /patient, focus Appointments, press Enter then Escape. In separate sessions open /workspace/doctor and /workspace/hospital, select the corresponding demo role and open Appointments or the OPD desk. Repeat navigation from doctor directly to hospital without clearing the session.

| View | 320 width | 390 width | 1440 width |
|---|---:|---:|---:|
| Patient with drawer, document width | 320 | 390 | 1440 |
| Doctor Today and appointments | 567 | 567 | 1440 |
| Hospital Today and OPD | 681 | 681 | 1440 |

A temporary browser-only style test using `minmax(0,1fr)` for the mobile grid track and `min-width:0` on the sidebar returned both Today pages to 320 and 390 respectively. No stylesheet was saved. axe-core 4.14.1 at 390 flagged a missing level-one heading on the patient page with the drawer open. Neither Today page had an automated violation in that run. This is limited evidence. Screen readers, localization, populated long-name lists, physical devices and the unpublished build remain untested.

## Issue register

P0 blocks external use. P1 affects a core task. P2 affects clarity or efficiency. FR and NFR numbers refer to the linked register. Design checks are proposed acceptance criteria.

| Priority and component | Evidence and impact | Recommended correction | Requirement | Acceptance test |
|---|---|---|---|---|
| P0 · workspace entry and API | The demo login accepts a role selection. With a doctor session, navigating to the hospital route rendered the hospital campus, navigation and an Independent Doctor badge together. Users may misunderstand their authority. No unauthorized record retrieval was established. | Keep role simulation local. Validate role and route before rendering data. Clear prior data on identity change and redirect mismatches to the permitted workspace. | NFR-01, FR-31 | In a non-demo build role selection cannot issue a privileged session. Doctor → hospital and the reverse show no wrong-role shell or data. |
| P1 · mobile workspace layout | Both staff workspaces scroll horizontally at phone widths. A user can miss a queue action. | Constrain the grid and sidebar as tested, keep overflow inside labeled navigation, wrap the action group and use stacked visit rows. | FR-17, FR-33 | No document overflow at 320 and 390 with long names, zoom and keyboard focus. Every action remains reachable. |
| P1 · Today metrics | Both roles lead with the same three counters. Upcoming includes future days. The completed count uses a general collection. Missing values fall back to zero. Today can imply an incorrect reporting period. | Label period and branch explicitly. Distinguish unavailable, loading, error and verified zero. Separate future appointments from today's completed work. | FR-23, FR-35–36 | A yesterday/today/tomorrow fixture reconciles against the local-day range. A failed fetch never displays an invented zero. |
| P1 · hospital Today, OPD and staff | Main campus is fixed. The sidebar omits admissions and bed capacity. The staff list alone cannot support branch operations. | Start with branch and date, waiting arrivals, pending affiliations and occupied/free beds. Put admission, transfer, discharge and staff assignments behind scoped actions. | FR-27–42 | Changing branches replaces all counts and lists. An occupied transfer leaves history unchanged and shows the original bed. |
| P1 · doctor VisitList | Generic shared rows expose Check in and Complete by status. There is no consultation editor or issue/review step here. A receptionist should never see a doctor-only completion control. | Show next patient, mode and scheduled time. Open clinical context progressively, separate arrival, consultation, issue and completion. Bind permissions to the returned actor. | FR-17, FR-19–22, A07 | Reception cannot complete. Online visits skip physical arrival. Completion does not publish a note or admit the patient. |
| P1 · hospital Assistant | Show report sets a fixed notice and does not apply the typed question. Existing totals can be mistaken for an answer. | Replace with supported date, specialty and clinician filters or remove the question control until implemented. | FR-36, NFR-07 | Two distinct filtered fixtures yield reconciled results or a clear unsupported request. |
| P1 · patient home and family context | The empty home leads with chat. The drawer shows upcoming appointments. Attendee selection accepts another name but does not establish a verified family grant or released history. | Keep visible Doctors and Hospitals routes. Show the next appointment and a persistent selected patient when available. Separate booking authority from clinical reading. | FR-03–10 | Complete a manual search without chat. A booking-only delegate can book but cannot see clinical notes. Revocation is effective on the next read. |
| P2 · appointment drawer | Enter opens the aside, Escape leaves it visible. The close button is named, but keyboard recovery is less predictable. The tested page lacked an H1. | Add a meaningful H1, support Escape and restore focus to the opener. Keep the aside nonmodal unless the background is disabled. | FR-08, keyboard design check | Tab, Enter, Escape and Shift+Tab complete the loop with visible focus. An accessible heading identifies the task. |
| P2 · top bar | Patient view had an 18 px high link in both workspaces. The campus label competes with role and navigation. | Increase the target with padding, retain visible focus and group role, location and sign-out consistently. | FR-31, usability check | Aim for a 44 px hit area. Check neighboring hit areas and text at narrow widths. |
| P2 · visual consistency | The plus mark and SWCare text recur, with teal actions, Arial and mostly white surfaces. Repeated rounded metric tiles give equal emphasis to different priorities. The animated pending state lacks an explicit reduced-motion override. | Keep one wordmark and type scale. Use whitespace, alignment and a single primary action per operational group. Replace repeated badges with plain secondary text. Disable pulsing for reduced motion. | Product identity and feedback | Compare the three headers, loading states and primary action order at phone and desktop sizes. Reduced motion uses a static status message. |

## Interaction rationale

Jakob’s Law supports the familiar back, close and Escape behavior. Fitts’s Law favors a larger target for frequent role navigation. Hick’s Law favors a single next action for each patient or staff task. Group the appointment time, patient and next action by proximity and leave space between unrelated visits. This uses Gestalt grouping and reduces the memory burden described by Miller’s work without imposing an arbitrary item limit. Preserve the selected patient and branch through review so users can recognize context without recalling it.

Apply Nielsen’s feedback and error prevention principles at commit boundaries. Display a pending state while saving, a reference only after a successful reservation and an actionable refresh on conflict. Keep availability, review and confirmation distinct. No evidence justified a sitewide removal of gradients, decorative charts or glass effects. The inspected profile gradients were limited. The observed operational risks deserve priority.

[Workspace component](../../app/workspace/workspace.tsx) · [Workspace data](../../lib/workspace-store.ts) · [Demo access](../../app/api/workspace/route.ts) · [Patient booking](../../app/booking-panel.tsx) · [Responsive CSS](../../app/globals.css)
