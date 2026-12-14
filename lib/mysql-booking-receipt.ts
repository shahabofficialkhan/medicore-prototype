const statuses = new Set(["confirmed", "cancelled", "replaced", "missed", "completed"]);

export function validMysqlBookingReceipt(value: unknown, slotId: string, requestId: string): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  const nonempty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
  const nullableText = (v: unknown) => v === null || typeof v === "string";
  return row.slotId === slotId && row.reference === `SW-${requestId}`
    && typeof row.status === "string" && statuses.has(row.status)
    && nonempty(row.doctorName) && nonempty(row.clinicName) && nonempty(row.attendeeName)
    && nullableText(row.specialty) && nullableText(row.area)
    && typeof row.startsAt === "string" && /Z$/.test(row.startsAt) && Number.isFinite(Date.parse(row.startsAt))
    && (row.consultationFeePKR === null || (typeof row.consultationFeePKR === "string" && /^\d+(?:\.\d{1,2})?$/.test(row.consultationFeePKR)));
}

export function canRestoreMysqlAttempt(attempt: unknown, patientId: string): boolean {
  if (!attempt || typeof attempt !== "object" || Array.isArray(attempt) || !patientId) return false;
  const row = attempt as Record<string, unknown>;
  return row.patientId === patientId && typeof row.slotId === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(row.slotId)
    && typeof row.requestId === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$/.test(row.requestId);
}
