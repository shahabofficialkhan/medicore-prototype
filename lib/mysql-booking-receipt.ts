const bookingStatuses = new Set(["confirmed", "cancelled", "replaced", "missed", "completed"]);

export function validMysqlBookingReceipt(value: unknown, slotId: string, requestId: string): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  const isNonemptyText = (item: unknown): item is string =>
    typeof item === "string" && item.trim().length > 0;
  const isNullableText = (item: unknown) => item === null || typeof item === "string";

  return row.slotId === slotId
    && row.reference === `SW-${requestId}`
    && typeof row.status === "string"
    && bookingStatuses.has(row.status)
    && isNonemptyText(row.doctorName)
    && isNonemptyText(row.clinicName)
    && isNonemptyText(row.attendeeName)
    && isNullableText(row.specialty)
    && isNullableText(row.area)
    && typeof row.startsAt === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(row.startsAt)
    && Number.isFinite(Date.parse(row.startsAt))
    && (
      row.consultationFeePKR === null
      || (typeof row.consultationFeePKR === "string" && /^\d+(?:\.\d{1,2})?$/.test(row.consultationFeePKR))
    );
}

export function canRestoreMysqlAttempt(attempt: unknown, patientId: string): boolean {
  if (!attempt || typeof attempt !== "object" || Array.isArray(attempt) || !patientId) return false;
  const row = attempt as Record<string, unknown>;
  return row.patientId === patientId
    && typeof row.slotId === "string"
    && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(row.slotId)
    && typeof row.requestId === "string"
    && /^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$/.test(row.requestId);
}
