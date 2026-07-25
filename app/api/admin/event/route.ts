import { NextResponse } from "next/server";
import { getAdminApiAuthorization } from "@/lib/admin-auth";
import { updateEvent, type EventUpdate } from "@/lib/event-data";

export async function PATCH(request: Request) {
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

  let body: EventUpdate;
  try {
    body = (await request.json()) as EventUpdate;
  } catch {
    return NextResponse.json({ error: "Invalid event data." }, { status: 400 });
  }

  if (
    !body.name?.trim() ||
    !body.organizer?.trim() ||
    !body.eventDate ||
    !body.startTime ||
    !body.endTime ||
    !body.venue?.trim() ||
    !body.address?.trim() ||
    !Number.isInteger(body.capacity) ||
    body.capacity < 1 ||
    body.capacity > 10000
  ) {
    return NextResponse.json(
      { error: "Complete the required event fields and use a valid capacity." },
      { status: 400 },
    );
  }

  try {
    const event = await updateEvent(body);
    return NextResponse.json({ event });
  } catch (error) {
    console.error("Event update failed", error);
    return NextResponse.json(
      { error: "Event changes could not be published." },
      { status: 500 },
    );
  }
}
