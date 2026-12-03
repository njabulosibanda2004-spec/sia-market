import { appRoles, getSession, type AppRole, type SessionUser, type UserRole } from "./local-auth";

const databaseName = "sia_db";
const databaseVersion = 1;
const userStoreNames: Record<UserRole, string> = {
  customer: "users_customers",
  company: "users_companies",
  landlord: "users_landlords",
  driver: "users_drivers",
  admin: "users_admin",
};
const dataStoreNames = [
  "products",
  "orders",
  "payments",
  "properties",
  "tenants",
  "deliveries",
  "trips",
] as const;
const passwordIterations = 310_000;
let databasePromise: Promise<IDBDatabase> | null = null;

export type PublicUser = SessionUser & { createdAt: string };
export type LocalRecord = Record<string, unknown> & { id?: string };
export type DashboardSection = { title: string; rows: LocalRecord[] };

type StoredUser = PublicUser & { passwordHash: string };
type AdminAttempt = { name: string; failedAttempts: number; lockedUntil: number | null };
type MetaRecord = { key: string; value: boolean };

function requireBrowserDatabase(): void {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    throw new Error("This app needs a browser with IndexedDB enabled.");
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error("Password hashing requires HTTPS or localhost in a supported browser.");
  }
}

function openDatabase(): Promise<IDBDatabase> {
  requireBrowserDatabase();
  if (databasePromise) return databasePromise;

  const pendingDatabase = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(databaseName, databaseVersion);
    request.onupgradeneeded = () => {
      const database = request.result;
      for (const role of appRoles) {
        const storeName = userStoreNames[role];
        if (!database.objectStoreNames.contains(storeName)) {
          const store = database.createObjectStore(storeName, { keyPath: "id" });
          store.createIndex("name", "name", { unique: true });
        }
      }

      if (!database.objectStoreNames.contains(userStoreNames.admin)) {
        database.createObjectStore(userStoreNames.admin, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("admin_login_attempts")) {
        database.createObjectStore("admin_login_attempts", { keyPath: "name" });
      }
      if (!database.objectStoreNames.contains("meta")) {
        database.createObjectStore("meta", { keyPath: "key" });
      }
      for (const storeName of dataStoreNames) {
        if (!database.objectStoreNames.contains(storeName)) {
          const store = database.createObjectStore(storeName, { keyPath: "id" });
          store.createIndex("user_id", "user_id", { unique: false });
        }
      }
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        databasePromise = null;
      };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error("Could not open the local database."));
    request.onblocked = () => reject(new Error("Close other SIA MARKET tabs to upgrade the local database."));
  });
  const cachedDatabase = pendingDatabase.catch((error: unknown) => {
    databasePromise = null;
    throw error;
  });
  databasePromise = cachedDatabase;
  return cachedDatabase;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("The local database request failed."));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("The local database transaction was cancelled."));
    transaction.onerror = () => reject(transaction.error ?? new Error("The local database transaction failed."));
  });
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

function toPublicUser(user: StoredUser): PublicUser {
  return { id: user.id, name: user.name, role: user.role, createdAt: user.createdAt };
}

function requireAdminSession(): SessionUser {
  const session = getSession();
  if (!session || session.role !== "admin") {
    throw new Error("Only the signed-in Admin can manage accounts.");
  }
  return session;
}

async function getStoredUser(role: UserRole, name: string): Promise<StoredUser | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readonly");
  const store = transaction.objectStore(userStoreNames[role]);
  const request = role === "admin"
    ? store.get("admin")
    : store.index("name").get(name);
  const [user] = await Promise.all([
    requestResult(request as IDBRequest<StoredUser | undefined>),
    transactionDone(transaction),
  ]);
  if (role === "admin" && user?.name !== name) return undefined;
  return user;
}

async function getStoredUserById(role: UserRole, id: string): Promise<StoredUser | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readonly");
  const request = transaction.objectStore(userStoreNames[role]).get(id) as IDBRequest<StoredUser | undefined>;
  const [user] = await Promise.all([requestResult(request), transactionDone(transaction)]);
  return user;
}

async function getRows(storeName: string): Promise<LocalRecord[]> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const request = transaction.objectStore(storeName).getAll() as IDBRequest<LocalRecord[]>;
  const [rows] = await Promise.all([requestResult(request), transactionDone(transaction)]);
  return rows.sort((left, right) => {
    const leftDate = typeof left.created_at === "string" ? left.created_at : "";
    const rightDate = typeof right.created_at === "string" ? right.created_at : "";
    return rightDate.localeCompare(leftDate);
  }).slice(0, 100);
}

function validateAccount(name: string, password: string): string {
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 80) {
    throw new Error("Name must be between 1 and 80 characters.");
  }
  if (password.length < 10 || password.length > 256) {
    throw new Error("Password must be between 10 and 256 characters.");
  }
  return normalizedName;
}

export async function getAdminState(): Promise<{ exists: boolean }> {
  const database = await openDatabase();
  const transaction = database.transaction([userStoreNames.admin, "meta"], "readonly");
  const accountRequest = transaction.objectStore(userStoreNames.admin).get("admin") as IDBRequest<StoredUser | undefined>;
  const metaRequest = transaction.objectStore("meta").get("admin_created") as IDBRequest<MetaRecord | undefined>;
  const [account, marker] = await Promise.all([
    requestResult(accountRequest),
    requestResult(metaRequest),
    transactionDone(transaction),
  ]);
  return { exists: Boolean(account || marker?.value) };
}

export async function createFirstAdmin(name: string, password: string): Promise<PublicUser | null> {
  const normalizedName = validateAccount(name, password);
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error("Use at least 10 characters with a letter, a number, and a symbol.");
  }
  if ((await getAdminState()).exists) return null;

  const user: StoredUser = {
    id: "admin",
    name: normalizedName,
    role: "admin",
    createdAt: new Date().toISOString(),
    passwordHash: await hashPassword(password),
  };
  const database = await openDatabase();
  const transaction = database.transaction([userStoreNames.admin, "meta"], "readwrite");
  const finished = transactionDone(transaction);
  transaction.objectStore(userStoreNames.admin).add(user);
  transaction.objectStore("meta").put({ key: "admin_created", value: true } satisfies MetaRecord);

  try {
    await finished;
    return toPublicUser(user);
  } catch (error) {
    if ((await getAdminState()).exists) return null;
    throw error;
  }
}

export async function authenticateAccount(
  role: AppRole,
  name: string,
  password: string,
): Promise<PublicUser | null> {
  const normalizedName = name.trim();
  if (!normalizedName || !password) return null;
  const user = await getStoredUser(role, normalizedName);
  if (!user || !(await passwordMatches(password, user.passwordHash))) return null;
  return toPublicUser(user);
}

async function readAdminAttempt(name: string): Promise<AdminAttempt | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction("admin_login_attempts", "readonly");
  const request = transaction.objectStore("admin_login_attempts").get(name) as IDBRequest<AdminAttempt | undefined>;
  const [attempt] = await Promise.all([requestResult(request), transactionDone(transaction)]);
  return attempt;
}

async function writeAdminAttempt(attempt: AdminAttempt | null, name: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction("admin_login_attempts", "readwrite");
  const store = transaction.objectStore("admin_login_attempts");
  if (attempt) store.put(attempt);
  else store.delete(name);
  await transactionDone(transaction);
}

export async function authenticateAdmin(name: string, password: string): Promise<PublicUser | null> {
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 80 || !password || password.length > 256) return null;
  const previousAttempt = await readAdminAttempt(normalizedName);
  if (previousAttempt?.lockedUntil && previousAttempt.lockedUntil > Date.now()) return null;

  const user = await getStoredUser("admin", normalizedName);
  const valid = Boolean(user && await passwordMatches(password, user.passwordHash));
  if (valid && user) {
    await writeAdminAttempt(null, normalizedName);
    return toPublicUser(user);
  }

  const now = Date.now();
  const oldCount = previousAttempt?.lockedUntil && previousAttempt.lockedUntil <= now
    ? 0
    : previousAttempt?.failedAttempts ?? 0;
  const failedAttempts = oldCount + 1;
  await writeAdminAttempt({
    name: normalizedName,
    failedAttempts,
    lockedUntil: failedAttempts >= 5 ? now + 15 * 60 * 1000 : null,
  }, normalizedName);
  return null;
}

export async function listAccounts(): Promise<PublicUser[]> {
  requireAdminSession();
  const database = await openDatabase();
  const roles: UserRole[] = ["admin", ...appRoles];
  const transactions = roles.map((role) => database.transaction(userStoreNames[role], "readonly"));
  const requests = transactions.map((transaction, index) =>
    requestResult(transaction.objectStore(userStoreNames[roles[index]]).getAll() as IDBRequest<StoredUser[]>),
  );
  const rows = await Promise.all([
    ...requests,
    ...transactions.map((transaction) => transactionDone(transaction)),
  ]);
  return (rows.slice(0, roles.length) as StoredUser[][])
    .flat()
    .map(toPublicUser)
    .sort((left, right) => left.role.localeCompare(right.role) || left.name.localeCompare(right.name));
}

export async function createAccount(
  role: AppRole,
  name: string,
  password: string,
): Promise<PublicUser> {
  requireAdminSession();
  if (!appRoles.includes(role)) {
    throw new Error("Admin accounts cannot be created from the account manager.");
  }
  const normalizedName = validateAccount(name, password);
  const user: StoredUser = {
    id: createId(),
    name: normalizedName,
    role,
    createdAt: new Date().toISOString(),
    passwordHash: await hashPassword(password),
  };
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readwrite");
  const finished = transactionDone(transaction);
  transaction.objectStore(userStoreNames[role]).add(user);
  try {
    await finished;
  } catch (error) {
    if (error instanceof DOMException && error.name === "ConstraintError") {
      throw new Error("An account with that exact name already exists for this role.");
    }
    throw error;
  }
  return toPublicUser(user);
}

export async function renameAccount(role: UserRole, id: string, name: string): Promise<void> {
  requireAdminSession();
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 80) {
    throw new Error("Name must be between 1 and 80 characters.");
  }
  const user = await getStoredUserById(role, id);
  if (!user) throw new Error("The account no longer exists.");
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readwrite");
  const finished = transactionDone(transaction);
  transaction.objectStore(userStoreNames[role]).put({ ...user, name: normalizedName });
  try {
    await finished;
  } catch (error) {
    if (error instanceof DOMException && error.name === "ConstraintError") {
      throw new Error("An account with that exact name already exists for this role.");
    }
    throw error;
  }
}

export async function resetAccountPassword(
  role: UserRole,
  id: string,
  password: string,
): Promise<void> {
  requireAdminSession();
  if (password.length < 10 || password.length > 256) {
    throw new Error("Password must be between 10 and 256 characters.");
  }
  const user = await getStoredUserById(role, id);
  if (!user) throw new Error("The account no longer exists.");
  const passwordHash = await hashPassword(password);
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readwrite");
  const finished = transactionDone(transaction);
  transaction.objectStore(userStoreNames[role]).put({
    ...user,
    passwordHash,
  });
  await finished;
  if (role === "admin") {
    await writeAdminAttempt(null, user.name);
  }
}

export async function deleteAccount(role: UserRole, id: string): Promise<void> {
  requireAdminSession();
  if (role === "admin" || id === "admin") {
    throw new Error("The only Admin account cannot be deleted.");
  }
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readwrite");
  const finished = transactionDone(transaction);
  transaction.objectStore(userStoreNames[role]).delete(id);
  await finished;
}

function belongsToUser(row: LocalRecord, userId: string): boolean {
  return row.user_id === userId;
}

async function sectionRows(
  title: string,
  storeName: string,
  filter: (row: LocalRecord) => boolean = () => true,
): Promise<DashboardSection> {
  const rows = await getRows(storeName);
  return { title, rows: rows.filter(filter) };
}

async function publicAccountsForRole(role: AppRole): Promise<LocalRecord[]> {
  const database = await openDatabase();
  const transaction = database.transaction(userStoreNames[role], "readonly");
  const request = transaction.objectStore(userStoreNames[role]).getAll() as IDBRequest<StoredUser[]>;
  const [users] = await Promise.all([requestResult(request), transactionDone(transaction)]);
  return users.map((user) => ({
    id: user.id,
    name: user.name,
    role: user.role,
    created_at: user.createdAt,
  }));
}

export async function getDashboardSections(role: AppRole, userId: string): Promise<DashboardSection[]> {
  const session = getSession();
  if (!session || session.role !== role || session.id !== userId) {
    throw new Error("Your session is not authorized for this app.");
  }

  switch (role) {
    case "customer":
      return Promise.all([
        sectionRows("Marketplace products", "products"),
        sectionRows("Your orders", "orders", (row) => belongsToUser(row, userId)),
        sectionRows("Your payments", "payments", (row) => belongsToUser(row, userId)),
      ]);
    case "company":
      return Promise.all([
        sectionRows("All customer orders", "orders"),
        sectionRows("Your products", "products", (row) => belongsToUser(row, userId)),
        publicAccountsForRole("driver").then((rows) => ({ title: "Drivers", rows })),
        publicAccountsForRole("landlord").then((rows) => ({ title: "Landlords", rows })),
      ]);
    case "landlord":
      return Promise.all([
        sectionRows("Your properties", "properties", (row) => belongsToUser(row, userId)),
        sectionRows("Your tenants", "tenants", (row) => belongsToUser(row, userId)),
        sectionRows(
          "Your rent payments",
          "payments",
          (row) => row.landlord_id === userId && row.category === "rent",
        ),
      ]);
    case "driver":
      return Promise.all([
        sectionRows("Your deliveries", "deliveries", (row) => belongsToUser(row, userId)),
        sectionRows("Your trips and earnings", "trips", (row) => belongsToUser(row, userId)),
      ]);
  }
}
