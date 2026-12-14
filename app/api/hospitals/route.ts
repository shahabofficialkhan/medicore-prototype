import { listMysqlHospitalDirectory } from "../../../lib/mysql-patient-directory.ts";
import { validateMysqlHospitalDirectoryFilters } from "../../../lib/mysql-directory-filters.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (process.env.SWCARE_DB_DRIVER !== "mysql") {
    return Response.json(
      { error: { code: "DATABASE_DRIVER_UNAVAILABLE", message: "The live hospital directory requires MySQL mode." } },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const validation = validateMysqlHospitalDirectoryFilters(new URL(request.url).searchParams);
  if (!validation.ok) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: validation.error } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const hospitals = await listMysqlHospitalDirectory(validation.filters);
    return Response.json({ hospitals }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("MySQL hospital directory query failed.", error);
    return Response.json(
      { error: { code: "HOSPITAL_DIRECTORY_UNAVAILABLE", message: "The hospital directory is temporarily unavailable." } },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
