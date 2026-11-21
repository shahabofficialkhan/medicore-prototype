import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { draftProviderProfile } from "../lib/provider-drafting.ts";
import {
  authenticate, dashboardProfiles, endProviderSession, getProviderActor, getPublishedProfile,
  listPublishedProfiles, registerProvider, saveProviderProfile, startProviderSession, takeDraftCredit
} from "../lib/provider-store.ts";

const directory = mkdtempSync(join(tmpdir(), "medicore-providers-"));
process.env.MEDICORE_DATABASE_PATH = join(directory, "providers.sqlite");
after(() => rmSync(directory, { recursive: true, force: true }));

test("owners edit their own drafts and only an admin updates the public snapshot", async () => {
  const doctor = await registerProvider("doctor@example.invalid", "prototype-example-password", "doctor");
  const hospital = await registerProvider("hospital@example.invalid", "prototype-example-password", "hospital");
  const admin = { id: "admin", role: "admin" } as const;
  assert.ok(doctor && hospital);
  const { id } = dashboardProfiles(doctor)[0];
  const [hospitalProfile] = dashboardProfiles(hospital);
  assert.ok(hospitalProfile);
  assert.notEqual(hospitalProfile.id, id);
  assert.deepEqual(dashboardProfiles(hospital).map(profile => profile.id), [hospitalProfile.id]);
  const fields = {
    name: "Example Doctor", area: "Johar Town", specialty: "General Practice",
    description: "Original profile", theme: "teal", photo: ""
  } as const;

  assert.equal(saveProviderProfile(hospital, id, fields, false), false);
  assert.equal(saveProviderProfile(doctor, id, fields, true), true);
  assert.equal(getPublishedProfile(id), null);
  assert.deepEqual(listPublishedProfiles("doctor"), []);
  assert.equal(saveProviderProfile(admin, id, fields, true), true);
  assert.equal(getPublishedProfile(id)?.description, "Original profile");
  assert.deepEqual(listPublishedProfiles("doctor").map(profile => profile.id), [id]);

  const pending = { ...fields, name: "Pending doctor name", description: "Pending edit" };
  assert.equal(saveProviderProfile(doctor, id, pending, false), true);
  assert.equal(dashboardProfiles(doctor)[0].description, "Pending edit");
  assert.equal(getPublishedProfile(id)?.description, "Original profile");
  assert.equal(listPublishedProfiles("doctor")[0].name, "Example Doctor");
  assert.equal(saveProviderProfile(admin, id, pending, true), true);
  assert.equal(getPublishedProfile(id)?.description, "Pending edit");
  assert.equal(listPublishedProfiles("doctor")[0].name, "Pending doctor name");
});

test("provider sessions require a valid sign-in and end on logout", async () => {
  const email = "session-doctor@example.invalid";
  const password = "prototype-example-password";
  const doctor = await registerProvider(email, password, "doctor");
  assert.ok(doctor);

  assert.equal(getProviderActor(undefined), null);
  assert.equal(await authenticate(email, "incorrect-example-password"), null);
  const signedIn = await authenticate(email, password);
  assert.deepEqual(signedIn, doctor);
  assert.ok(signedIn);

  const token = startProviderSession(signedIn);
  const sessionActor = getProviderActor(token);
  assert.equal(sessionActor?.id, doctor.id);
  assert.equal(sessionActor?.role, "doctor");
  endProviderSession(token);
  assert.equal(getProviderActor(token), null);
});

test("AI request budget limits each account and the whole prototype", () => {
  for (let actor = 1; actor <= 8; actor++) {
    const account = { id: `test-${actor}`, role: "doctor" } as const;
    for (let request = 1; request <= 5; request++) assert.equal(takeDraftCredit(account), true);
    assert.equal(takeDraftCredit(account), false);
  }
  assert.equal(takeDraftCredit({ id: "test-9", role: "hospital" }), false);
});

test("OpenAI uses a structured request, validates its response and can fall back", async context => {
  const originalKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "mock-key-for-local-test";
  context.after(() => {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  });

  const draft = { name: "Example Clinic", area: "Johar Town", specialty: "General Practice", description: "Afternoon appointments." };
  const notes = `Name: ${draft.name}\nArea: ${draft.area}\nServices: ${draft.specialty}\nAbout: ${draft.description}`;
  const fetchMock = context.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(options.body as string);
    assert.equal(body.store, false);
    assert.equal(body.text.format.strict, true);
    return Response.json({
      status: "completed",
      output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(draft) }] }]
    });
  });
  assert.deepEqual(await draftProviderProfile(notes, "hospital", true), { mode: "openai", draft });
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.deepEqual(await draftProviderProfile(notes, "hospital", false), { mode: "local", draft });
  assert.equal(fetchMock.mock.callCount(), 1);
  fetchMock.mock.mockImplementation(async () => Response.json({ status: "incomplete" }));
  assert.deepEqual(await draftProviderProfile(notes, "hospital", true), { mode: "local", draft });
  assert.equal(fetchMock.mock.callCount(), 2);
});
