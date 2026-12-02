import { SignJWT, jwtVerify } from "jose";

const sessionIssuer = "sia-market-admin";
const sessionAudience = "sia-market";

export type AdminSession = {
  id: string;
  role: "admin";
};

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET must be configured to use admin authentication.");
  }

  const encoded = new TextEncoder().encode(secret);
  if (encoded.byteLength < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }

  return encoded;
}

export async function createAdminToken(adminId: string): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuer(sessionIssuer)
    .setAudience(sessionAudience)
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(token: string): Promise<AdminSession | null> {
  const secret = getJwtSecret();
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer: sessionIssuer,
      audience: sessionAudience,
    });
    if (payload.role !== "admin" || typeof payload.sub !== "string") {
      return null;
    }
    return { id: payload.sub, role: "admin" };
  } catch {
    return null;
  }
}
