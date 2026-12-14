export function requireSqliteDriver(
  environment: Readonly<Record<string, string | undefined>> = process.env
): Response | null {
  if (environment.SWCARE_DB_DRIVER === "sqlite" && environment.NODE_ENV !== "production") return null;

  const message = environment.NODE_ENV === "production" && environment.SWCARE_DB_DRIVER === "sqlite"
    ? "The SQLite demo driver is disabled in production."
    : environment.SWCARE_DB_DRIVER === "mysql"
      ? "This endpoint is not yet integrated with MySQL. SQLite fallback is disabled."
      : "Set SWCARE_DB_DRIVER explicitly to sqlite or mysql.";

  return Response.json(
    { error: { code: "DATABASE_DRIVER_UNAVAILABLE", message } },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}
