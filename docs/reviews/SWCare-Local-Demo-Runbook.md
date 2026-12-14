# SWCare local MySQL demo runbook

This is a fictional local demonstration only. It uses a private MySQL 26.7 sandbox with networking disabled, the reviewed MySQL installation contract, restricted runtime roles, and no SQLite fallback. Do not use real patient information or expose the MySQL socket.

## Current demonstration

- Application branch: `feature/swcare-submission-ready`
- Local application URL: `http://127.0.0.1:3410/patient`
- Private MySQL sandbox: `/tmp/swcare.nQspkHB0`
- Private owner-only configuration directory: `/tmp/swcare-demo-private`
- Runtime settings: `/tmp/swcare-demo-private/mysql-runtime.env` (mode `0600`)
- Local-only provisioner settings: `/tmp/swcare-demo-private/mysql-provisioner.env` (mode `0600`)
- Fictional sign-in details: `/tmp/swcare-demo-private/patient-login.txt` (mode `0600`)

The fictional account already has one saved demonstration appointment. Read the sign-in file locally when needed; never paste its password into GitHub, source files, screenshots, recordings, or shared chat.

## Start the application

The current Next.js dev server and isolated MySQL sandbox are already running. If the application server has stopped, run:

```sh
cd /tmp/swcare-submission-ready
set -a
. /tmp/swcare-demo-private/mysql-runtime.env
set +a
npm run dev -- --hostname 127.0.0.1 --port 3410
```

Keep that terminal open. Open `http://127.0.0.1:3410/patient`, then use **My appointments and profile** to sign in. The separate directories are available at `/doctors` and `/hospitals`. In this MySQL setup, self-registration is disabled.

## Stop and restart

Stop Next.js with Ctrl+C. Stop the private database without touching any installed MySQL service:

```sh
cd /tmp/swcare-submission-ready/database/mysql
./sandbox.sh stop /tmp/swcare.nQspkHB0
```

To restart that same private sandbox:

```sh
cd /tmp/swcare-submission-ready/database/mysql
./sandbox.sh start /tmp/swcare.nQspkHB0
```

Then repeat the application start commands above. This sandbox uses temporary local storage and is not a durable backup.

## Provision another fictional patient

Use the approved local CLI from a real interactive terminal. It prompts for the password without echo and stores no plaintext credential:

```sh
cd /tmp/swcare-submission-ready
node --env-file=/tmp/swcare-demo-private/mysql-provisioner.env --conditions=react-server scripts/provision-demo-patient.ts
```

The provisioner is not a web runtime identity and must not be added to the application runtime environment.

## MySQL Workbench

Create a local socket connection. Use socket path `/tmp/swcare.nQspkHB0/mysql.sock`, user `root` with an empty password, and no TCP hostname/port. The sandbox is configured with `skip_networking=1`; do not expose or forward a database port.

For read-only inspection, select the demo schema shown in the private runtime file, then run:

```sql
SELECT COUNT(*) AS patient_bookings FROM APPOINTMENT;
SELECT BOOKING_REFERENCE, OUTCOME, PATIENT_CODE, SLOT_CODE
FROM APPOINTMENT
ORDER BY BOOKING_REFERENCE;
```

These queries are for local coursework/demo inspection only. Do not save an account dump or private environment file in the repository.

## Verified patient journey

On the local MySQL application, browser checks covered sign-in, actual doctor and hospital directories, doctor and hospital profiles, current open Lahore slots, saved booking confirmation, booking history after navigation/reload, same-reference replay and status-only reference recovery. A different request attempting the already-booked slot received HTTP `409 SLOT_UNAVAILABLE`. The saved appointment was independently checked in the isolated MySQL schema. All providers, locations, and patient data are fictional.

The live seed currently has recorded Lahore in-person schedules and one online schedule. No additional-city data, fee, credential, or provider qualification was invented. The booking operation is confirmed only after the database transaction has committed.

## Limits

Staff login, authenticated receptionist check-in, treating-doctor completion, hospital reports through staff authorization, and staff dashboards are not enabled in MySQL mode. Do not use the SQLite demonstration role switch as MySQL staff authentication. Public deployment, external MySQL, clinical release, payments, and real patient use are not supported.
