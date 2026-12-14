import { listMysqlDoctorDirectory } from "../../../lib/mysql-patient-directory.ts";
import { validateMysqlDoctorDirectoryFilters } from "../../../lib/mysql-directory-filters.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (process.env.SWCARE_DB_DRIVER !== "mysql") {
    return Response.json(
      { error: { code: "DATABASE_DRIVER_UNAVAILABLE", message: "The live doctor directory requires MySQL mode." } },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const validation = validateMysqlDoctorDirectoryFilters(new URL(request.url).searchParams);
  if (!validation.ok) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: validation.error } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const doctors = await listMysqlDoctorDirectory(validation.filters);
    return Response.json({ doctors }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("MySQL doctor directory query failed.", error);
    return Response.json(
      { error: { code: "DOCTOR_DIRECTORY_UNAVAILABLE", message: "The doctor directory is temporarily unavailable." } },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
