import "server-only";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getDatabase } from "@/lib/db";
import { createAdminToken, type AdminSession, verifyAdminToken } from "@/lib/admin-token";

const sessionCookieName = "sia_admin_session";
const failedAttemptLimit = 5;
const lockoutDurationMinutes = 15;

type LoginAttempt = {
  failed_attempts: number;
  locked_until: Date | null;
};

type AdminAccount = {
  id: string;
  password_hash: string;
};

let dummyPasswordHash: Promise<string> | undefined;

async function getDummyPasswordHash(): Promise<string> {
  dummyPasswordHash ??= bcrypt.hash(randomBytes(32).toString("hex"), 12);
  return dummyPasswordHash;
}

export async function verifyAdminCredentials(
  email: string,
  password: string,
): Promise<AdminSession | null> {
  const database = getDatabase();
  const client = await database.connect();
  let transactionOpen = false;
  let clientReleased = false;

  try {
    await client.query("BEGIN");
    transactionOpen = true;

    await client.query(
      `INSERT INTO admin_login_attempts (email, failed_attempts)
       VALUES ($1, 0)
       ON CONFLICT (email) DO NOTHING`,
      [email],
    );

    const attemptResult = await client.query<LoginAttempt>(
      `SELECT failed_attempts, locked_until
       FROM admin_login_attempts
       WHERE email = $1
       FOR UPDATE`,
      [email],
    );
    const attempt = attemptResult.rows[0];
    if (!attempt) {
      throw new Error("Could not load the admin login attempt record.");
    }

    if (attempt.locked_until && attempt.locked_until.getTime() > Date.now()) {
      await client.query("COMMIT");
      transactionOpen = false;
      return null;
    }

    const accountResult = await client.query<AdminAccount>(
      `SELECT id, password_hash
       FROM admin_accounts
       WHERE lower(email) = $1 AND role = 'admin'
       LIMIT 1`,
      [email],
    );
    const account = accountResult.rows[0];
    const hash = account?.password_hash ?? (await getDummyPasswordHash());
    const passwordMatches = await bcrypt.compare(password, hash);
    const passwordIsWithinBcryptLimit =
      new TextEncoder().encode(password).byteLength <= 72;

    if (!account || !passwordMatches || !passwordIsWithinBcryptLimit) {
      const previousAttempts =
        attempt.locked_until && attempt.locked_until.getTime() <= Date.now()
          ? 0
          : attempt.failed_attempts;
      const failedAttempts = previousAttempts + 1;
      await client.query(
        `UPDATE admin_login_attempts
         SET failed_attempts = $2,
             locked_until = CASE
               WHEN $2 >= $3 THEN NOW() + ($4 * INTERVAL '1 minute')
               ELSE NULL
             END,
             updated_at = NOW()
         WHERE email = $1`,
        [email, failedAttempts, failedAttemptLimit, lockoutDurationMinutes],
      );
      await client.query("COMMIT");
      transactionOpen = false;
      return null;
    }

    await client.query("DELETE FROM admin_login_attempts WHERE email = $1", [email]);
    await client.query("COMMIT");
    transactionOpen = false;
    return { id: account.id, role: "admin" };
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        client.release(
          rollbackError instanceof Error
            ? rollbackError
            : new Error("Failed to roll back the admin login transaction."),
        );
        clientReleased = true;
        throw new AggregateError(
          [error, rollbackError],
          "Admin login transaction and rollback both failed.",
        );
      }
    }
    throw error;
  } finally {
    if (!clientReleased) {
      client.release();
    }
  }
}

export async function createAdminSession(adminId: string): Promise<void> {
  const token = await createAdminToken(adminId);
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 2 * 60 * 60,
  });
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

async function getAdminSessionFromCookie(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;
  if (!token) {
    return null;
  }

  return verifyAdminToken(token);
}

export async function getCurrentAdmin(): Promise<AdminSession | null> {
  const session = await getAdminSessionFromCookie();
  if (!session) {
    return null;
  }

  const result = await getDatabase().query(
    `SELECT id
     FROM admin_accounts
     WHERE id = $1 AND role = 'admin'
     LIMIT 1`,
    [session.id],
  );
  return result.rowCount === 1 ? session : null;
}
