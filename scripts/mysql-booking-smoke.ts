import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { callRuntimeProcedure, closeRuntimePools, listOpenSlots } from "../lib/mysql-client.ts";

function firstBookingRow(resultSets: Record<string, unknown>[][]): Record<string, unknown> {
  const row = resultSets[0]?.[0];
  if (!row) throw new Error("book_slot returned no committed booking row.");
  return row;
}

async function expectProcedureDenial(action: () => Promise<unknown>, message: string): Promise<void> {
  try {
    await action();
  } catch (error) {
    if (error instanceof Error && error.message.includes(message)) return;
    throw error;
  }
  throw new Error(`Expected MySQL to reject the operation with ${message}.`);
}

try {
  const [slot] = await listOpenSlots({ limit: 1 });
  assert(slot, "the fresh demo schema must contain at least one open slot");
  assert.match(slot.STARTS_AT, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{1,6})?$/);

  const reference = `APP-${randomUUID()}`;
  const parameters = [reference, slot.SLOT_CODE, "P01", "P01", null] as const;
  const saved = firstBookingRow(await callRuntimeProcedure("patient", "book_slot", parameters));
  assert.equal(saved.BOOKING_REFERENCE, reference);
  assert.equal(saved.SLOT_CODE, slot.SLOT_CODE);
  assert.equal(saved.OUTCOME, "CONFIRMED");

  const replay = firstBookingRow(await callRuntimeProcedure("patient", "book_slot", parameters));
  assert.equal(replay.BOOKING_REFERENCE, reference);
  assert.equal(replay.SLOT_CODE, slot.SLOT_CODE);

  await expectProcedureDenial(
    () => callRuntimeProcedure("patient", "book_slot", [reference, slot.SLOT_CODE, "P02", "P01", null]),
    "C07"
  );
  await expectProcedureDenial(
    () => callRuntimeProcedure("patient", "book_slot", [`APP-${randomUUID()}`, slot.SLOT_CODE, "P02", "P02", null]),
    "SLOT_UNAVAILABLE"
  );

  const stays = await callRuntimeProcedure("desk", "branch_stays", ["R01", "B01", "P01"]);
  assert.equal(stays.length, 2, "branch_stays must return both movements and capacity result sets");

  console.log("PASS restricted patient pool: open-slot read, committed booking, authorized replay, cross-patient denial, duplicate-slot denial");
  console.log("LIMIT: direct fictional fixture actor IDs were used; end-user login/session authentication is not covered.");
} finally {
  await closeRuntimePools();
}
