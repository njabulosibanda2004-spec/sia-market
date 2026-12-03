import { appRoles, getSession, type AppRole, type SessionUser, type UserRole } from "./local-auth";

const databaseKey = "sia_db";
const userTableByRole: Record<UserRole, UserTableName> = {
  customer: "users_customers",
  company: "users_companies",
  landlord: "users_landlords",
  driver: "users_drivers",
  admin: "users_admin",
};
const userRoles: UserRole[] = [...appRoles, "admin"];
const dataTableNames = [
  "products",
  "orders",
  "payments",
  "properties",
  "tenants",
  "deliveries",
  "trips",
] as const;
const passwordIterations = 310_000;

type UserTableName =
  | "users_customers"
  | "users_companies"
  | "users_landlords"
  | "users_drivers"
  | "users_admin";
type DataTableName = (typeof dataTableNames)[number];
type StoredUser = SessionUser & { createdAt: string; passwordHash: string };
type LoginAttempt = { email: string; failedAttempts: number; lockedUntil: number | null };
type Database = {
  version: 1;
  mainAdminId: string | null;
  login_attempts: LoginAttempt[];
  users_customers: StoredUser[];
  users_companies: StoredUser[];
  users_landlords: StoredUser[];
  users_drivers: StoredUser[];
  users_admin: StoredUser[];
} & Record<DataTableName, LocalRecord[]>;

export type PublicUser = SessionUser & { createdAt: string };
export type LocalRecord = Record<string, unknown> & { id?: string };
export type DashboardSection = { title: string; rows: LocalRecord[] };

function requireBrowserStorage(): void {
  if (typeof window === "undefined" || !window.localStorage) {
    throw new Error("This app needs browser localStorage enabled.");
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error("Password hashing requires HTTPS or localhost in a supported browser.");
  }
}

function createEmptyDatabase(): Database {
  return {
    version: 1,
    mainAdminId: null,
    login_attempts: [],
    users_customers: [],
    users_companies: [],
    users_landlords: [],
    users_drivers: [],
    users_admin: [],
    products: [],
    orders: [],
    payments: [],
    properties: [],
    tenants: [],
    deliveries: [],
    trips: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readDatabase(): Database {
  requireBrowserStorage();
  const serialized = window.localStorage.getItem(databaseKey);
  if (!serialized) return createEmptyDatabase();

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("The local sia_db data is unreadable. Clear this browser's SIA MARKET storage to continue.");
  }
  if (!isRecord(parsed)) {
    throw new Error("The local sia_db data has an invalid format.");
  }

  const database = { ...createEmptyDatabase(), ...parsed } as Database;
  const tableNames: Array<UserTableName | DataTableName | "login_attempts"> = [
    "login_attempts",
    ...Object.values(userTableByRole),
    ...dataTableNames,
  ];
  for (const tableName of tableNames) {
    if (!Array.isArray(database[tableName])) {
      throw new Error(`The local sia_db table "${tableName}" has an invalid format.`);
    }
  }
  if (database.mainAdminId !== null && typeof database.mainAdminId !== "string") {
    throw new Error("The Main Admin marker in sia_db has an invalid format.");
  }
  return database;
}

function writeDatabase(database: Database): void {
  requireBrowserStorage();
  window.localStorage.setItem(databaseKey, JSON.stringify(database));
}

function createId(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

async function hashPassword(password: string): Promise<string> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    toArrayBuffer(new TextEncoder().encode(password)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: toArrayBuffer(salt), iterations: passwordIterations },
    key,
    256,
  );
  return `pbkdf2_sha256$${passwordIterations}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`;
}

async function passwordMatches(password: string, encodedHash: string): Promise<boolean> {
  const [algorithm, iterationsText, saltText, expectedText] = encodedHash.split("$");
  const iterations = Number(iterationsText);
  if (
    algorithm !== "pbkdf2_sha256" ||
    !Number.isInteger(iterations) ||
    iterations < 100_000 ||
    iterations > 1_000_000 ||
    !saltText ||
    !expectedText
  ) {
    return false;
  }

  let salt: Uint8Array;
  let expected: Uint8Array;
  try {
    salt = fromBase64(saltText);
    expected = fromBase64(expectedText);
  } catch {
    return false;
  }
  if (salt.length !== 16 || expected.length !== 32) return false;

  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    toArrayBuffer(new TextEncoder().encode(password)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const result = new Uint8Array(await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: toArrayBuffer(salt), iterations },
    key,
    expected.length * 8,
  ));
  if (result.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < result.length; index += 1) {
    difference |= result[index] ^ expected[index];
  }
  return difference === 0;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validateCredentials(name: string, email: string, password: string): {
  name: string;
  email: string;
} {
  const normalizedName = name.trim();
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedName || normalizedName.length > 100) {
    throw new Error("Full Name must be between 1 and 100 characters.");
  }
  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new Error("Enter a valid email address.");
  }
  if (password.length < 10 || password.length > 256) {
    throw new Error("Password must be between 10 and 256 characters.");
  }
  return { name: normalizedName, email: normalizedEmail };
}

function findUserByEmail(database: Database, email: string): StoredUser | undefined {
  for (const role of userRoles) {
    const user = database[userTableByRole[role]].find(
      (account) => normalizeEmail(account.email) === email,
    );
    if (user) return user;
  }
  return undefined;
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isMainAdmin: user.isMainAdmin,
    createdAt: user.createdAt,
  };
}

function requireMainAdmin(): SessionUser {
  const session = getSession();
  if (!session || session.role !== "admin" || !session.isMainAdmin) {
    throw new Error("Only the Main Admin can manage accounts.");
  }
  return session;
}

export async function registerAccount(
  role: UserRole,
  name: string,
  email: string,
  password: string,
): Promise<PublicUser> {
  requireBrowserStorage();
  if (!userRoles.includes(role)) {
    throw new Error("Choose a valid account role.");
  }
  const credentials = validateCredentials(name, email, password);
  if (
    role === "admin" &&
    (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password))
  ) {
    throw new Error("Main Admin password must include a letter, a number, and a symbol.");
  }
  const passwordHash = await hashPassword(password);
  const database = readDatabase();

  if (findUserByEmail(database, credentials.email)) {
    throw new Error("An account with this email already exists.");
  }
  if (role === "admin" && database.mainAdminId) {
    throw new Error("The Main Admin account already exists. Choose another role.");
  }

  const user: StoredUser = {
    id: createId(),
    name: credentials.name,
    email: credentials.email,
    role,
    isMainAdmin: role === "admin" && database.mainAdminId === null,
    createdAt: new Date().toISOString(),
    passwordHash,
  };
  database[userTableByRole[role]].push(user);
  if (user.isMainAdmin) database.mainAdminId = user.id;
  writeDatabase(database);
  return toPublicUser(user);
}

export async function authenticateAccount(
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || normalizedEmail.length > 254 || !password || password.length > 256) {
    return null;
  }

  const database = readDatabase();
  const attempt = database.login_attempts.find((entry) => entry.email === normalizedEmail);
  if (attempt?.lockedUntil && attempt.lockedUntil > Date.now()) return null;

  const user = findUserByEmail(database, normalizedEmail);
  const valid = Boolean(user && await passwordMatches(password, user.passwordHash));
  if (valid && user) {
    database.login_attempts = database.login_attempts.filter(
      (entry) => entry.email !== normalizedEmail,
    );
    writeDatabase(database);
    return toPublicUser(user);
  }

  const now = Date.now();
  const previousFailures = attempt?.lockedUntil && attempt.lockedUntil <= now
    ? 0
    : attempt?.failedAttempts ?? 0;
  const failedAttempts = previousFailures + 1;
  database.login_attempts = database.login_attempts.filter(
    (entry) => entry.email !== normalizedEmail,
  );
  database.login_attempts.push({
    email: normalizedEmail,
    failedAttempts,
    lockedUntil: failedAttempts >= 5 ? now + 15 * 60 * 1000 : null,
  });
  writeDatabase(database);
  return null;
}

export async function listAccounts(): Promise<PublicUser[]> {
  requireMainAdmin();
  const database = readDatabase();
  return userRoles
    .flatMap((role) => database[userTableByRole[role]])
    .map(toPublicUser)
    .sort((left, right) => left.role.localeCompare(right.role) || left.email.localeCompare(right.email));
}

export async function renameAccount(role: UserRole, id: string, name: string): Promise<void> {
  requireMainAdmin();
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 100) {
    throw new Error("Full Name must be between 1 and 100 characters.");
  }
  const database = readDatabase();
  const user = database[userTableByRole[role]].find((account) => account.id === id);
  if (!user) throw new Error("The account no longer exists.");
  user.name = normalizedName;
  writeDatabase(database);
}

export async function resetAccountPassword(
  role: UserRole,
  id: string,
  password: string,
): Promise<void> {
  requireMainAdmin();
  if (password.length < 10 || password.length > 256) {
    throw new Error("Password must be between 10 and 256 characters.");
  }
  const passwordHash = await hashPassword(password);
  const database = readDatabase();
  const user = database[userTableByRole[role]].find((account) => account.id === id);
  if (!user) throw new Error("The account no longer exists.");
  user.passwordHash = passwordHash;
  if (role === "admin") {
    database.login_attempts = database.login_attempts.filter((entry) => entry.email !== user.email);
  }
  writeDatabase(database);
}

export async function deleteAccount(role: UserRole, id: string): Promise<void> {
  requireMainAdmin();
  if (role === "admin") {
    throw new Error("The Main Admin account cannot be deleted.");
  }
  const database = readDatabase();
  database[userTableByRole[role]] = database[userTableByRole[role]].filter(
    (account) => account.id !== id,
  );
  writeDatabase(database);
}

function rowsForTable(database: Database, tableName: DataTableName): LocalRecord[] {
  return database[tableName].slice().sort((left, right) => {
    const leftDate = typeof left.created_at === "string" ? left.created_at : "";
    const rightDate = typeof right.created_at === "string" ? right.created_at : "";
    return rightDate.localeCompare(leftDate);
  }).slice(0, 100);
}

function belongsToUser(row: LocalRecord, userId: string): boolean {
  return row.user_id === userId;
}

function section(
  title: string,
  rows: LocalRecord[],
  filter: (row: LocalRecord) => boolean = () => true,
): DashboardSection {
  return { title, rows: rows.filter(filter) };
}

function publicAccountsForRole(database: Database, role: AppRole): LocalRecord[] {
  return database[userTableByRole[role]].map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.createdAt,
  }));
}

export async function getDashboardSections(role: AppRole, userId: string): Promise<DashboardSection[]> {
  const session = getSession();
  if (!session || session.role !== role || session.id !== userId) {
    throw new Error("Your session is not authorized for this app.");
  }
  const database = readDatabase();

  switch (role) {
    case "customer":
      return [
        section("Marketplace products", rowsForTable(database, "products")),
        section("Your orders", rowsForTable(database, "orders"), (row) => belongsToUser(row, userId)),
        section("Your payments", rowsForTable(database, "payments"), (row) => belongsToUser(row, userId)),
      ];
    case "company":
      return [
        section("All customer orders", rowsForTable(database, "orders")),
        section("Your products", rowsForTable(database, "products"), (row) => belongsToUser(row, userId)),
        section("Drivers", publicAccountsForRole(database, "driver")),
        section("Landlords", publicAccountsForRole(database, "landlord")),
      ];
    case "landlord":
      return [
        section("Your properties", rowsForTable(database, "properties"), (row) => belongsToUser(row, userId)),
        section("Your tenants", rowsForTable(database, "tenants"), (row) => belongsToUser(row, userId)),
        section(
          "Your rent payments",
          rowsForTable(database, "payments"),
          (row) => row.landlord_id === userId && row.category === "rent",
        ),
      ];
    case "driver":
      return [
        section("Your deliveries", rowsForTable(database, "deliveries"), (row) => belongsToUser(row, userId)),
        section("Your trips and earnings", rowsForTable(database, "trips"), (row) => belongsToUser(row, userId)),
      ];
  }
}
