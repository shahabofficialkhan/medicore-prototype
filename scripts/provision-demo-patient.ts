import { createInterface } from "node:readline/promises";
import { stdin, stderr } from "node:process";
import { createPasswordProof } from "../lib/mysql-credentials.ts";
import {
  normalizeDemoPatientDetails,
  provisionDemoPatient
} from "../lib/mysql-patient-provisioning.ts";
import { readMysqlRuntimeConfig } from "../lib/mysql-config.ts";
import { closeRuntimePools } from "../lib/mysql-client.ts";

function ask(question: string): Promise<string> {
  const terminal = createInterface({ input: stdin, output: stderr });
  return terminal.question(question).finally(() => terminal.close());
}

function askSecret(question: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    return Promise.reject(new Error("Run patient provisioning directly from an interactive terminal."));
  }

  return new Promise((resolve, reject) => {
    let value = "";
    let finished = false;
    const finish = (error?: Error) => {
      if (finished) return;
      finished = true;
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stderr.write("\n");
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          finish(new Error("Password entry cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else if (character >= " " && character !== "\u007f") {
          value += character;
        }
      }
    };

    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
    stderr.write(question);
  });
}

async function main(): Promise<void> {
  if (process.env.SWCARE_DB_DRIVER !== "mysql") {
    throw new Error("Set SWCARE_DB_DRIVER=mysql in the private provisioning environment.");
  }
  readMysqlRuntimeConfig("patient_provisioner");

  const login = await ask("Exact, case-sensitive account login: ");
  const givenName = await ask("Fictional given name: ");
  const familyName = await ask("Fictional family name: ");
  const birthDate = await ask("Date of birth (YYYY-MM-DD): ");
  const gender = await ask("Gender (optional): ");
  const contactEmail = await ask("Fictional contact email (optional): ");
  const contactPhone = await ask("Fictional contact phone (optional): ");
  const street = await ask("Fictional street address (optional): ");
  const city = await ask("City (optional): ");
  const postalDetails = await ask("Postal details (optional): ");

  const identity = normalizeDemoPatientDetails({
    login,
    givenName,
    familyName,
    birthDate,
    gender,
    contactEmail,
    contactPhone,
    street,
    city,
    postalDetails
  });

  let credentialProof: Buffer;
  let password = "";
  let confirmation = "";
  try {
    password = await askSecret("Password (hidden): ");
    confirmation = await askSecret("Confirm password (hidden): ");
    if (!password || password !== confirmation) {
      throw new Error("Password entries must match and cannot be empty.");
    }
    credentialProof = await createPasswordProof(password);
  } finally {
    password = "";
    confirmation = "";
  }
  try {
    await provisionDemoPatient({ ...identity, credentialProof });
  } finally {
    credentialProof.fill(0);
  }
  console.log("Created a fictional patient account. The password was not displayed or saved.");
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? `Patient provisioning failed: ${error.message}` : "Patient provisioning failed.");
  process.exitCode = 1;
} finally {
  await closeRuntimePools();
}
