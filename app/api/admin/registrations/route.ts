import { NextResponse } from "next/server";
import { getAdminApiAuthorization } from "@/lib/admin-auth";
import { listRegistrations } from "@/lib/event-data";

export async function GET() {
  const authorization = await getAdminApiAuthorization();
  if (!authorization) {
    return NextResponse.json({ error: "Sign in is required." }, { status: 401 });
  }
  if (authorization.status !== "allowed") {
    return NextResponse.json(
      { error: "Administrator access is required." },
      { status: authorization.status === "not-configured" ? 503 : 403 },
    );
  }

  return NextResponse.json({ registrations: await listRegistrations() });
}
