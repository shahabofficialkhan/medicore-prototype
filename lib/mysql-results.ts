export type MysqlProcedureRow = Record<string, unknown>;

function isResultSetHeader(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const header = value as Record<string, unknown>;
  return typeof header.affectedRows === "number"
    && typeof header.fieldCount === "number"
    && typeof header.serverStatus === "number";
}

function isProcedureRow(value: unknown): value is MysqlProcedureRow {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function readProcedureResultSets(packet: unknown): MysqlProcedureRow[][] {
  if (isResultSetHeader(packet)) return [];
  if (!Array.isArray(packet)) {
    throw new Error("MySQL returned an unexpected stored-procedure response.");
  }

  const resultSets: MysqlProcedureRow[][] = [];
  for (const result of packet) {
    if (Array.isArray(result)) {
      if (!result.every(isProcedureRow)) {
        throw new Error("MySQL returned a malformed stored-procedure result set.");
      }
      resultSets.push(result);
      continue;
    }
    if (!isResultSetHeader(result)) {
      throw new Error("MySQL returned an unexpected stored-procedure result.");
    }
  }

  return resultSets;
}
