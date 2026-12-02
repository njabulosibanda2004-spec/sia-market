import { clearAdminSession } from "@/lib/admin-auth";

export async function POST(): Promise<Response> {
  await clearAdminSession();
  return new Response(null, { status: 204 });
}
