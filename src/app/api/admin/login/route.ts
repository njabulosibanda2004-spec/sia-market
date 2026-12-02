import { createAdminSession, verifyAdminCredentials } from "@/lib/admin-auth";

const invalidCredentials = { error: "Invalid email or password" };

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost?.split(",")[0].trim() ?? request.headers.get("host");
  if (!host) {
    return false;
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (
    !request.headers.get("content-type")?.toLowerCase().startsWith("application/json") ||
    !isSameOrigin(request)
  ) {
    return Response.json(invalidCredentials, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("email" in body) ||
    !("password" in body) ||
    typeof body.email !== "string" ||
    typeof body.password !== "string" ||
    body.email.length > 254 ||
    body.password.length > 1024
  ) {
    return Response.json(invalidCredentials, { status: 401 });
  }

  const email = body.email.trim().toLowerCase();
  if (!email || !body.password) {
    return Response.json(invalidCredentials, { status: 401 });
  }

  const admin = await verifyAdminCredentials(email, body.password);
  if (!admin) {
    return Response.json(invalidCredentials, { status: 401 });
  }

  await createAdminSession(admin.id);
  return Response.json({ ok: true });
}
