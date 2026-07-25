import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  organizer: text("organizer").notNull(),
  description: text("description").notNull(),
  eventDate: text("event_date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  timezone: text("timezone").notNull(),
  venue: text("venue").notNull(),
  address: text("address").notNull(),
  arrivalNotes: text("arrival_notes").notNull(),
  capacity: integer("capacity").notNull(),
  registrationOpen: integer("registration_open", { mode: "boolean" })
    .notNull()
    .default(true),
  updatedAt: text("updated_at").notNull(),
});

export const registrations = sqliteTable(
  "registrations",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id),
    ticketId: text("ticket_id").notNull(),
    qrToken: text("qr_token").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    organization: text("organization"),
    dietaryNotes: text("dietary_notes"),
    registeredAt: text("registered_at").notNull(),
    checkedInAt: text("checked_in_at"),
    checkedInBy: text("checked_in_by"),
  },
  (table) => [
    uniqueIndex("registrations_ticket_id_idx").on(table.ticketId),
    uniqueIndex("registrations_qr_token_idx").on(table.qrToken),
    uniqueIndex("registrations_event_email_idx").on(table.eventId, table.email),
  ],
);
