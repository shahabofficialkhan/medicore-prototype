import "server-only";

import { createPool } from "mysql2/promise";
import type { Pool, PoolConnection, ProcedureCallPacket, RowDataPacket } from "mysql2/promise";
import { mysqlPoolRoles, readMysqlRuntimeConfig, type RuntimeDatabaseRole } from "./mysql-config.ts";
import { readProcedureResultSets, type MysqlProcedureRow } from "./mysql-results.ts";

const proceduresByRole = {
  patient: [
    "app_patient_lookup_login",
    "app_patient_open_session",
    "app_patient_get_session",
    "app_patient_revoke_session",
    "app_patient_open_slots",
    "app_patient_doctor_directory",
    "app_patient_hospital_directory",
    "app_patient_bookings",
    "book_slot",
    "request_change",
    "resolve_change",
    "released_visits"
  ],
  doctor: ["app_staff_get_session", "app_staff_revoke_session", "app_staff_queue", "publish_session", "block_doctor", "start_visit", "complete_visit", "issue_rx", "amend_note", "amend_visit", "doctor_summary"],
  desk: ["app_staff_get_session", "app_staff_revoke_session", "app_staff_queue", "branch_stays", "check_in", "admit_patient", "transfer_patient", "discharge_patient", "branch_beds"],
  admin: ["app_staff_get_session", "app_staff_revoke_session", "app_staff_queue", "add_hospital_preference", "hospital_overview", "branch_stays", "admit_patient", "transfer_patient", "discharge_patient", "branch_beds"],
  staff_auth: ["app_staff_lookup_login", "app_staff_open_session"],
  patient_provisioner: ["app_patient_provision_demo"]
} as const satisfies Record<RuntimeDatabaseRole, readonly string[]>;

type MysqlValue = string | number | bigint | Buffer | null;
type PoolRegistry = Partial<Record<RuntimeDatabaseRole, Pool>>;

export type OpenSlotFilters = {
  city?: string;
  date?: string;
  after?: string;
  doctorName?: string;
  specialty?: string;
  mode?: "ONLINE" | "IN_PERSON";
  locationCode?: string;
  limit?: number;
};

export type OpenSlotRecord = {
  SLOT_CODE: string;
  STARTS_AT: string;
};

const globalForMysql = globalThis as typeof globalThis & { swcareMysqlPools?: PoolRegistry };
const pools = globalForMysql.swcareMysqlPools ?? (globalForMysql.swcareMysqlPools = {});

function poolFor(role: RuntimeDatabaseRole): Pool {
  const existing = pools[role];
  if (existing) return existing;

  const config = readMysqlRuntimeConfig(role);
  const pool = createPool({
    socketPath: config.socketPath,
    database: config.database,
    user: config.user,
    password: config.password,
    charset: "UTF8MB4_GENERAL_CI",
    timezone: "Z",
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
    decimalNumbers: false,
    multipleStatements: false,
    waitForConnections: true,
    connectionLimit: 4,
    maxIdle: 4,
    idleTimeout: 60_000
  });
  pools[role] = pool;
  return pool;
}

async function configureConnection(connection: PoolConnection): Promise<void> {
  await connection.query("SET NAMES utf8mb4 COLLATE utf8mb4_0900_bin");
  await connection.query("SET SESSION time_zone = '+00:00'");
  await connection.query(
    "SET SESSION sql_mode = IF(FIND_IN_SET('STRICT_TRANS_TABLES', @@SESSION.sql_mode) OR FIND_IN_SET('STRICT_ALL_TABLES', @@SESSION.sql_mode), @@SESSION.sql_mode, CONCAT_WS(',', NULLIF(@@SESSION.sql_mode, ''), 'STRICT_TRANS_TABLES'))"
  );

  const [rows] = await connection.query<RowDataPacket[]>(
    "SELECT DATABASE() AS databaseName, VERSION() AS serverVersion, @@SESSION.time_zone AS timeZone, @@SESSION.sql_mode AS sqlMode, @@SESSION.collation_connection AS connectionCollation"
  );
  const session = rows[0];
  const strictMode = typeof session?.sqlMode === "string"
    && (session.sqlMode.includes("STRICT_TRANS_TABLES") || session.sqlMode.includes("STRICT_ALL_TABLES"));

  if (
    session?.databaseName !== process.env.SWCARE_MYSQL_DATABASE
    || session?.timeZone !== "+00:00"
    || session?.connectionCollation !== "utf8mb4_0900_bin"
    || !strictMode
  ) {
    throw new Error("The MySQL connection does not satisfy the SWCare session contract.");
  }
}

export async function withRuntimeConnection<T>(
  role: RuntimeDatabaseRole,
  action: (connection: PoolConnection) => Promise<T>
): Promise<T> {
  const connection = await poolFor(role).getConnection();
  let configured = false;
  try {
    await configureConnection(connection);
    configured = true;
    return await action(connection);
  } catch (error) {
    if (!configured) connection.destroy();
    throw error;
  } finally {
    if (configured) connection.release();
  }
}

export async function callRuntimeProcedure(
  role: RuntimeDatabaseRole,
  procedure: string,
  parameters: readonly MysqlValue[]
): Promise<MysqlProcedureRow[][]> {
  if (!(proceduresByRole[role] as readonly string[]).includes(procedure)) {
    throw new Error(`Procedure ${procedure} is not granted to the ${role} runtime pool.`);
  }

  const placeholders = parameters.map(() => "?").join(", ");
  const statement = `CALL \`${procedure}\`(${placeholders})`;

  return withRuntimeConnection(role, async (connection) => {
    const [packet] = await connection.execute<ProcedureCallPacket>(statement, [...parameters]);
    return readProcedureResultSets(packet);
  });
}

export async function listOpenSlots(filters: OpenSlotFilters = {}): Promise<OpenSlotRecord[]> {
  const mode = filters.mode ?? "IN_PERSON";
  const limit = filters.limit ?? 100;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Open-slot query limit must be an integer from 1 to 100.");
  }
  if (mode === "ONLINE" && (filters.city !== undefined || filters.locationCode !== undefined)) {
    throw new Error("Online open-slot search cannot include a city or location.");
  }
  const resultSets = await callRuntimeProcedure("patient", "app_patient_open_slots", [
    filters.city ?? null,
    filters.date ?? null,
    filters.after ? `${filters.after}:00` : null,
    filters.doctorName ?? null,
    filters.specialty ?? null,
    mode,
    filters.locationCode ?? null
  ]);
  return (resultSets[0] ?? []).slice(0, limit).map((row) => {
    if (typeof row.slotId !== "string" || typeof row.startsAt !== "string") {
      throw new Error("MySQL open-slot response is missing its slot ID or start time.");
    }
    return { SLOT_CODE: row.slotId, STARTS_AT: row.startsAt };
  });
}

export async function checkRuntimePool(role: RuntimeDatabaseRole): Promise<{
  database: string;
  serverVersion: string;
  timeZone: string;
  collation: string;
  strict: boolean;
}> {
  return withRuntimeConnection(role, async (connection) => {
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT DATABASE() AS databaseName, VERSION() AS serverVersion, @@SESSION.time_zone AS timeZone, @@SESSION.sql_mode AS sqlMode, @@SESSION.collation_connection AS connectionCollation"
    );
    const row = rows[0];
    if (
      typeof row?.databaseName !== "string"
      || typeof row?.serverVersion !== "string"
      || typeof row?.timeZone !== "string"
      || typeof row?.connectionCollation !== "string"
      || typeof row?.sqlMode !== "string"
    ) {
      throw new Error("MySQL returned incomplete runtime session metadata.");
    }

    return {
      database: row.databaseName,
      serverVersion: row.serverVersion,
      timeZone: row.timeZone,
      collation: row.connectionCollation,
      strict: row.sqlMode.includes("STRICT_TRANS_TABLES") || row.sqlMode.includes("STRICT_ALL_TABLES")
    };
  });
}

export async function closeRuntimePools(): Promise<void> {
  const openPools = mysqlPoolRoles
    .map((role) => pools[role])
    .filter((pool): pool is Pool => pool !== undefined);
  await Promise.all(openPools.map((pool) => pool.end()));
  for (const role of mysqlPoolRoles) delete pools[role];
}
