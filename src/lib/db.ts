import "server-only";

import { Pool } from "pg";

const globalForAdminDb = globalThis as typeof globalThis & {
  adminDbPool?: Pool;
};

export function getDatabase(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL must be configured to use admin authentication.");
  }

  if (!globalForAdminDb.adminDbPool) {
    globalForAdminDb.adminDbPool = new Pool({ connectionString });
  }

  return globalForAdminDb.adminDbPool;
}
