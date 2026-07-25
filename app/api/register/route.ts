import { NextResponse } from "next/server";
import {
  createRegistration,
  RegistrationError,
  type RegistrationInput,
} from "@/lib/event-data";

type RegistrationRequest = RegistrationInput & { website?: string };

export async function POST(request: Request) {
  let body: RegistrationRequest;
  try {
    body = (await request.json()) as RegistrationRequest;
  } catch {
    return NextResponse.json({ error: "Invalid registration." }, { status: 400 });
  }

  if (body.website) {
    return NextResponse.json({ error: "Invalid registration." }, { status: 400 });
  }

  const firstName = body.firstName?.trim();
  const lastName = body.lastName?.trim();
  const email = body.email?.trim().toLowerCase();
  if (!firstName || !lastName || !email || !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please provide your name and a valid email address." },
      { status: 400 },
    );
  }
  if (
    firstName.length > 80 ||
    lastName.length > 80 ||
    email.length > 254 ||
    (body.phone?.length ?? 0) > 40 ||
    (body.organization?.length ?? 0) > 160 ||
    (body.dietaryNotes?.length ?? 0) > 1000
  ) {
    return NextResponse.json(
      { error: "One or more fields are too long." },
      { status: 400 },
    );
  }

  try {
    const result = await createRegistration({
      firstName,
      lastName,
      email,
      phone: body.phone,
      organization: body.organization,
      dietaryNotes: body.dietaryNotes,
    });
    const url = new URL(request.url);
    const ticketUrl = `/ticket/${encodeURIComponent(
      result.registration.ticketId,
    )}/${encodeURIComponent(result.registration.qrToken)}`;

    return NextResponse.json({
      created: result.created,
      ticketUrl,
      absoluteTicketUrl: new URL(ticketUrl, url.origin).toString(),
    });
  } catch (error) {
    if (error instanceof RegistrationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Registration failed", error);
    return NextResponse.json(
      { error: "Registration is temporarily unavailable. Please try again." },
      { status: 500 },
    );
  }
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
