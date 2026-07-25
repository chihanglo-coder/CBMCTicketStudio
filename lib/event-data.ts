import { getD1 } from "@/db";

export const EVENT_ID = "cbmc-life-retreat-2026-07-25";

export type EventRecord = {
  id: string;
  name: string;
  organizer: string;
  description: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  timezone: string;
  venue: string;
  address: string;
  arrivalNotes: string;
  capacity: number;
  registrationOpen: number;
  updatedAt: string;
};

export type RegistrationRecord = {
  id: string;
  eventId: string;
  ticketId: string;
  qrToken: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  organization: string | null;
  dietaryNotes: string | null;
  registeredAt: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
};

export type RegistrationInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  organization?: string;
  dietaryNotes?: string;
};

export type EventUpdate = Pick<
  EventRecord,
  | "name"
  | "organizer"
  | "description"
  | "eventDate"
  | "startTime"
  | "endTime"
  | "venue"
  | "address"
  | "arrivalNotes"
  | "capacity"
> & {
  registrationOpen: boolean;
};

const eventSelect = `
  SELECT
    id,
    name,
    organizer,
    description,
    event_date AS eventDate,
    start_time AS startTime,
    end_time AS endTime,
    timezone,
    venue,
    address,
    arrival_notes AS arrivalNotes,
    capacity,
    registration_open AS registrationOpen,
    updated_at AS updatedAt
  FROM events
`;

const registrationSelect = `
  SELECT
    id,
    event_id AS eventId,
    ticket_id AS ticketId,
    qr_token AS qrToken,
    first_name AS firstName,
    last_name AS lastName,
    email,
    phone,
    organization,
    dietary_notes AS dietaryNotes,
    registered_at AS registeredAt,
    checked_in_at AS checkedInAt,
    checked_in_by AS checkedInBy
  FROM registrations
`;

let initialization: Promise<void> | null = null;

export function ensureDatabase() {
  if (!initialization) {
    initialization = initializeDatabase().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

async function initializeDatabase() {
  const d1 = getD1();
  await d1.batch([
    d1.prepare(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        organizer TEXT NOT NULL,
        description TEXT NOT NULL,
        event_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        timezone TEXT NOT NULL,
        venue TEXT NOT NULL,
        address TEXT NOT NULL,
        arrival_notes TEXT NOT NULL,
        capacity INTEGER NOT NULL,
        registration_open INTEGER DEFAULT 1 NOT NULL,
        updated_at TEXT NOT NULL
      )
    `),
    d1.prepare(`
      CREATE TABLE IF NOT EXISTS registrations (
        id TEXT PRIMARY KEY NOT NULL,
        event_id TEXT NOT NULL,
        ticket_id TEXT NOT NULL,
        qr_token TEXT NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        organization TEXT,
        dietary_notes TEXT,
        registered_at TEXT NOT NULL,
        checked_in_at TEXT,
        checked_in_by TEXT,
        FOREIGN KEY (event_id) REFERENCES events(id)
      )
    `),
    d1.prepare(
      "CREATE UNIQUE INDEX IF NOT EXISTS registrations_ticket_id_idx ON registrations (ticket_id)",
    ),
    d1.prepare(
      "CREATE UNIQUE INDEX IF NOT EXISTS registrations_qr_token_idx ON registrations (qr_token)",
    ),
    d1.prepare(
      "CREATE UNIQUE INDEX IF NOT EXISTS registrations_event_email_idx ON registrations (event_id, email)",
    ),
  ]);

  const now = new Date().toISOString();
  await d1
    .prepare(`
      INSERT OR IGNORE INTO events (
        id,
        name,
        organizer,
        description,
        event_date,
        start_time,
        end_time,
        timezone,
        venue,
        address,
        arrival_notes,
        capacity,
        registration_open,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(
      EVENT_ID,
      "CBMC Life Fellowship Retreat",
      "CBMC Life",
      "A day set apart for fellowship, formation, and renewal with the CBMC Life community.",
      "2026-07-25",
      "09:30",
      "16:30",
      "America/Los_Angeles",
      "Pepperdine University · Malibu Campus",
      "24255 Pacific Coast Highway, Malibu, CA 90263",
      "Please arrive 15 minutes early. Parking is available on campus.",
      250,
      1,
      now,
    )
    .run();
}

export async function getEvent(): Promise<EventRecord> {
  await ensureDatabase();
  const event = await getD1()
    .prepare(`${eventSelect} WHERE id = ?`)
    .bind(EVENT_ID)
    .first<EventRecord>();
  if (!event) throw new Error("Event is unavailable.");
  return event;
}

export async function getRegistrationCount(): Promise<number> {
  await ensureDatabase();
  const row = await getD1()
    .prepare(
      "SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?",
    )
    .bind(EVENT_ID)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

export async function createRegistration(input: RegistrationInput) {
  await ensureDatabase();
  const d1 = getD1();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await d1
    .prepare(`${registrationSelect} WHERE event_id = ? AND email = ?`)
    .bind(EVENT_ID, normalizedEmail)
    .first<RegistrationRecord>();
  if (existing) return { registration: existing, created: false };

  const event = await getEvent();
  if (!event.registrationOpen) {
    throw new RegistrationError("Registration is currently closed.", 409);
  }

  const count = await getRegistrationCount();
  if (count >= event.capacity) {
    throw new RegistrationError("This event has reached capacity.", 409);
  }

  const id = crypto.randomUUID();
  const ticketId = `CBMC-${randomCode(8)}`;
  const qrToken = `${crypto.randomUUID().replaceAll("-", "")}${randomCode(12).toLowerCase()}`;
  const registeredAt = new Date().toISOString();

  try {
    await d1
      .prepare(`
        INSERT INTO registrations (
          id,
          event_id,
          ticket_id,
          qr_token,
          first_name,
          last_name,
          email,
          phone,
          organization,
          dietary_notes,
          registered_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        id,
        EVENT_ID,
        ticketId,
        qrToken,
        input.firstName.trim(),
        input.lastName.trim(),
        normalizedEmail,
        input.phone?.trim() || null,
        input.organization?.trim() || null,
        input.dietaryNotes?.trim() || null,
        registeredAt,
      )
      .run();
  } catch (error) {
    const racedExisting = await d1
      .prepare(`${registrationSelect} WHERE event_id = ? AND email = ?`)
      .bind(EVENT_ID, normalizedEmail)
      .first<RegistrationRecord>();
    if (racedExisting) {
      return { registration: racedExisting, created: false };
    }
    throw error;
  }

  const registration = await d1
    .prepare(`${registrationSelect} WHERE id = ?`)
    .bind(id)
    .first<RegistrationRecord>();
  if (!registration) throw new Error("Registration could not be loaded.");
  return { registration, created: true };
}

export async function getRegistrationByTicket(
  ticketId: string,
  qrToken: string,
): Promise<RegistrationRecord | null> {
  await ensureDatabase();
  const registration =
    (await getD1()
      .prepare(`${registrationSelect} WHERE qr_token = ? AND event_id = ?`)
      .bind(qrToken, EVENT_ID)
      .first<RegistrationRecord>()) ?? null;
  if (!registration) return null;
  return registration.ticketId.toUpperCase() === ticketId.toUpperCase()
    ? registration
    : null;
}

export async function listRegistrations(): Promise<RegistrationRecord[]> {
  await ensureDatabase();
  const result = await getD1()
    .prepare(
      `${registrationSelect} WHERE event_id = ? ORDER BY registered_at DESC`,
    )
    .bind(EVENT_ID)
    .all<RegistrationRecord>();
  return result.results;
}

export async function setCheckIn(
  code: string,
  checkedIn: boolean,
  adminEmail: string,
) {
  await ensureDatabase();
  const d1 = getD1();
  const normalized = code.trim();
  const registration = await d1
    .prepare(
      `${registrationSelect} WHERE event_id = ? AND (qr_token = ? OR UPPER(ticket_id) = UPPER(?))`,
    )
    .bind(EVENT_ID, normalized, normalized)
    .first<RegistrationRecord>();

  if (!registration) {
    throw new RegistrationError("No registration matches this ticket.", 404);
  }

  if (checkedIn && registration.checkedInAt) {
    return { registration, changed: false, alreadyCheckedIn: true };
  }

  const checkedInAt = checkedIn ? new Date().toISOString() : null;
  await d1
    .prepare(
      "UPDATE registrations SET checked_in_at = ?, checked_in_by = ? WHERE id = ?",
    )
    .bind(checkedInAt, checkedIn ? adminEmail : null, registration.id)
    .run();

  const updated = await d1
    .prepare(`${registrationSelect} WHERE id = ?`)
    .bind(registration.id)
    .first<RegistrationRecord>();
  if (!updated) throw new Error("Check-in could not be loaded.");
  return { registration: updated, changed: true, alreadyCheckedIn: false };
}

export async function updateEvent(input: EventUpdate): Promise<EventRecord> {
  await ensureDatabase();
  const updatedAt = new Date().toISOString();
  await getD1()
    .prepare(`
      UPDATE events
      SET
        name = ?,
        organizer = ?,
        description = ?,
        event_date = ?,
        start_time = ?,
        end_time = ?,
        venue = ?,
        address = ?,
        arrival_notes = ?,
        capacity = ?,
        registration_open = ?,
        updated_at = ?
      WHERE id = ?
    `)
    .bind(
      input.name.trim(),
      input.organizer.trim(),
      input.description.trim(),
      input.eventDate,
      input.startTime,
      input.endTime,
      input.venue.trim(),
      input.address.trim(),
      input.arrivalNotes.trim(),
      input.capacity,
      input.registrationOpen ? 1 : 0,
      updatedAt,
      EVENT_ID,
    )
    .run();
  return getEvent();
}

export class RegistrationError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function randomCode(length: number) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}
