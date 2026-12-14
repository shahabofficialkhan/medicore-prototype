import { isAbsolute } from "node:path";

export const runtimeDatabaseRoles = ["patient", "doctor", "desk", "admin"] as const;
export const mysqlPoolRoles = [...runtimeDatabaseRoles, "staff_auth", "patient_provisioner"] as const;

export type RuntimeDatabaseRole = (typeof mysqlPoolRoles)[number];

export type MysqlRuntimeConfig = {
  socketPath: string;
  database: string;
  user: string;
  password: string;
};

export type MysqlEnvironment = Readonly<Record<string, string | undefined>>;

export function readMysqlRuntimeConfig(
  role: RuntimeDatabaseRole,
  environment: MysqlEnvironment = process.env
): MysqlRuntimeConfig {
  if (environment.SWCARE_DB_DRIVER !== "mysql") {
    throw new Error("SWCARE_DB_DRIVER must be set to mysql to use the MySQL adapter.");
  }

  const socketPath = environment.SWCARE_MYSQL_SOCKET;
  const database = environment.SWCARE_MYSQL_DATABASE;
  const prefix = `SWCARE_MYSQL_${role.toUpperCase()}`;
  const user = environment[`${prefix}_USER`];
  const password = environment[`${prefix}_PASSWORD`];

  if (!socketPath || !isAbsolute(socketPath)) {
    throw new Error("SWCARE_MYSQL_SOCKET must be an absolute private-socket path.");
  }
  if (!database || !/^[A-Za-z][A-Za-z0-9_]{0,62}$/.test(database)) {
    throw new Error("SWCARE_MYSQL_DATABASE must be a valid isolated schema name.");
  }
  if (!user || !password) {
    throw new Error(`Both ${prefix}_USER and ${prefix}_PASSWORD are required.`);
  }

  return { socketPath, database, user, password };
}
