# 06  EER decision matrix

| Issue | Recommendation | Justification |
|---|---|---|
| Person → Patient, Doctor, Staff | Recommend partial, overlapping (o) | Shared identity, full name, contacts and Person relationships are inherited. A booker may have none of the three profiles. Each subtype has exactly one Person. One Person has zero or one instance of each subtype. |
| Discriminator | Independent role membership, not a single exclusive label | Presence of each profile determines membership. Patient birth date, doctor qualifications and staff duties remain specific. A doctor receiving care retains both identities under one person. |
| Account alternative | Reject mandatory Account → Patient / Doctor | A dependent can lack credentials and a professional can seek care. Proposed separate purpose-bound logins respect earlier exclusivity without preventing overlapping people. Multiple roles per login need H1. |
| Staff duties | Prefer roles over permanent subtypes | Administrator and receptionist are scoped assignments. Inherited booking rights do not confer professional access. |
| Weak ownership | Ward + bed number and Prescription + line number | Both depend on one identifying owner. Neither local number identifies a global instance. A Branch has its own identifier even though ownership is mandatory. |
| Associations | Grant, Affiliation, Placement, Unit, Staff Duty, Registration, Change and Occupancy | These hold permissions, status, dates, responses or periods that belong to the link. Their own codes avoid misclassifying repeated histories as weak entities. |
| Other alternatives | Ordinary binary links and event identities | Doctor–Specialty needs no relationship attributes. Appointment is classified as a strong event with a public reference. It reifies a booking, but is not counted again as an associative type. |
| Specialisation boundaries | One hierarchy and three subtype links | Generalisation extracts the common human identity. General and ICU wards have identical operations, so type is an attribute. Independent work and employment can coexist and are not doctor subtypes. |
