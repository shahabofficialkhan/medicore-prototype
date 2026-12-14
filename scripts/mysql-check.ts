import { checkRuntimePool, closeRuntimePools, listOpenSlots } from "../lib/mysql-client.ts";
import { runtimeDatabaseRoles } from "../lib/mysql-config.ts";

try {
  for (const role of runtimeDatabaseRoles) {
    const session = await checkRuntimePool(role);
    console.log(`${role}: ${session.database} on MySQL ${session.serverVersion}, UTC=${session.timeZone}, collation=${session.collation}, strict=${session.strict}`);
  }
  const slots = await listOpenSlots({ limit: 1 });
  console.log(`patient: v_open_slot returned ${slots.length} row(s)`);
} finally {
  await closeRuntimePools();
}
