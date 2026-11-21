import { type IntakeRequest } from "../../../lib/intake.ts";
import { schedulingIntake } from "../../../lib/live-intake.ts";

export const runtime = "nodejs";

function isIntakeRequest(value: unknown): value is IntakeRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Record<string, unknown>;
  return typeof request.message === "string" && request.message.trim().length > 0;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "A JSON body is required." } },
      { status: 400 }
    );
  }

  if (!isIntakeRequest(body)) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "A message string is required." } },
      { status: 400 }
    );
  }

  const result = await schedulingIntake({
    message: body.message.trim(),
    areaPreference: typeof body.areaPreference === "string" ? body.areaPreference.trim() : undefined,
    simulated: Boolean(body.simulated)
  });

  return Response.json(result);
}
