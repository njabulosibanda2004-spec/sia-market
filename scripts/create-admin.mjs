import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { unlinkSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const passwordLength = (value) => Array.from(value).length;
const hasLetter = (value) => /\p{L}/u.test(value);
const hasNumber = (value) => /\p{N}/u.test(value);
const hasSymbol = (value) => /[^\p{L}\p{N}\s]/u.test(value);

async function readHiddenPassword(prompt) {
  const input = process.stdin;
  if (!input.isTTY) {
    throw new Error("Admin setup requires an interactive terminal for password entry.");
  }

  process.stdout.write(prompt);
  input.setRawMode(true);
  input.setEncoding("utf8");
  input.resume();

  return new Promise((resolve, reject) => {
    let password = "";
    const cleanup = () => {
      input.off("data", onData);
      input.setRawMode(false);
      process.stdout.write("\n");
    };
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Admin setup was cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(password);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = Array.from(password).slice(0, -1).join("");
        } else if (character >= " " && character !== "\u007f") {
          password += character;
        }
      }
    };
    input.on("data", onData);
  });
}

async function getPassword() {
  for (;;) {
    const password = await readHiddenPassword("Admin password (input hidden): ");
    if (
      passwordLength(password) < 10 ||
      Buffer.byteLength(password, "utf8") > 72 ||
      !hasLetter(password) ||
      !hasNumber(password) ||
      !hasSymbol(password)
    ) {
      process.stdout.write(
        "Use 10-72 UTF-8 bytes, including a letter, a number, and a symbol.\n",
      );
      continue;
    }

    const confirmation = await readHiddenPassword("Confirm admin password: ");
    if (password !== confirmation) {
      process.stdout.write("Passwords did not match. Please try again.\n");
      continue;
    }
    return password;
  }
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DATABASE_URL in the environment before creating the first admin.");
  }

  const pool = new Pool({ connectionString });
  let created = false;

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_accounts (
        id UUID PRIMARY KEY,
        email TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role = 'admin'),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS admin_accounts_email_lower_unique
      ON admin_accounts (lower(email))
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_login_attempts (
        email TEXT PRIMARY KEY,
        failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
        locked_until TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const existingAdmin = await pool.query(
      "SELECT 1 FROM admin_accounts WHERE role = 'admin' LIMIT 1",
    );
    if (existingAdmin.rowCount > 0) {
      throw new Error("An admin account already exists; this setup can only be used once.");
    }

    const readline = createInterface({ input: process.stdin, output: process.stdout });
    const email = (await readline.question("Admin email: ")).trim().toLowerCase();
    readline.close();
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error("Enter a valid admin email address.");
    }

    const password = await getPassword();
    const passwordHash = await bcrypt.hash(password, 12);
    const client = await pool.connect();
    let transactionOpen = false;

    try {
      await client.query("BEGIN");
      transactionOpen = true;
      await client.query("SELECT pg_advisory_xact_lock($1::bigint)", ["731049281"]);

      const finalAdminCheck = await client.query(
        "SELECT 1 FROM admin_accounts WHERE role = 'admin' LIMIT 1",
      );
      if (finalAdminCheck.rowCount > 0) {
        throw new Error("An admin account was created while setup was in progress.");
      }

      await client.query(
        `INSERT INTO admin_accounts (id, email, password_hash, role)
         VALUES ($1, $2, $3, 'admin')`,
        [randomUUID(), email, passwordHash],
      );
      await client.query("COMMIT");
      transactionOpen = false;
      created = true;
    } catch (error) {
      if (transactionOpen) {
        await client.query("ROLLBACK");
      }
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }

  if (created) {
    unlinkSync(fileURLToPath(import.meta.url));
    process.stdout.write("Admin account created. The one-time setup script was deleted.\n");
  }
}

main().catch((error) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Admin setup failed."}\n`,
  );
  process.exitCode = 1;
});
