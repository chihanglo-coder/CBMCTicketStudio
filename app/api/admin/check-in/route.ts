import { NextResponse } from "next/server";
import { getAdminApiAuthorization } from "@/lib/admin-auth";
import { RegistrationError, setCheckIn } from "@/lib/event-data";

export async function POST(request: Request) {
  const authorization = await getAdminApiAuthorization();
  if (!authorization) {
    return NextResponse.json({ error: "Sign in is required." }, { status: 401 });
  }
  if (authorization.status === "not-configured") {
    return NextResponse.json(
      { error: "Administrator access is not configured." },
      { status: 503 },
    );
  }
  if (authorization.status === "forbidden") {
    return NextResponse.json(
      { error: "This account is not an administrator." },
      { status: 403 },
    );
  }

  let body: { code?: string; checkedIn?: boolean };
  try {
    body = (await request.json()) as { code?: string; checkedIn?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid check-in." }, { status: 400 });
  }

  const code = body.code?.trim();
  if (!code || code.length > 300) {
    return NextResponse.json(
      { error: "Enter or scan a valid ticket." },
      { status: 400 },
    );
  }

  try {
    const result = await setCheckIn(
      extractCode(code),
      body.checkedIn !== false,
      authorization.user.email,
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof RegistrationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Check-in failed", error);
    return NextResponse.json(
      { error: "Check-in is temporarily unavailable." },
      { status: 500 },
    );
  }
}

function extractCode(value: string) {
  try {
    const url = new URL(value);
    return (
      url.searchParams.get("token") ??
      url.pathname.split("/").filter(Boolean).at(-1) ??
      value
    );
  } catch {
    return value.startsWith("CBMC:") ? value.slice(5) : value;
  }
}
