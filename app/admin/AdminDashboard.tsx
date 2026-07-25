"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ChatGPTUser } from "../chatgpt-auth";
import type {
  EventRecord,
  EventUpdate,
  RegistrationRecord,
} from "@/lib/event-data";

type ViewFilter = "all" | "checked-in" | "not-arrived";

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function csvCell(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export default function AdminDashboard({
  admin,
  initialEvent,
  initialRegistrations,
}: {
  admin: ChatGPTUser;
  initialEvent: EventRecord;
  initialRegistrations: RegistrationRecord[];
}) {
  const [event, setEvent] = useState(initialEvent);
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ViewFilter>("all");
  const [activePanel, setActivePanel] = useState<"attendees" | "event">(
    "attendees",
  );
  const [savingEvent, setSavingEvent] = useState(false);
  const [notice, setNotice] = useState("");

  const checkedInCount = registrations.filter(
    (registration) => registration.checkedInAt,
  ).length;
  const filteredRegistrations = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return registrations.filter((registration) => {
      if (filter === "checked-in" && !registration.checkedInAt) return false;
      if (filter === "not-arrived" && registration.checkedInAt) return false;
      if (!normalized) return true;
      return [
        registration.firstName,
        registration.lastName,
        registration.email,
        registration.organization,
        registration.ticketId,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalized));
    });
  }, [filter, query, registrations]);

  async function updateCheckIn(
    registration: RegistrationRecord,
    checkedIn: boolean,
  ) {
    setNotice("");
    const response = await fetch("/api/admin/check-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: registration.ticketId, checkedIn }),
    });
    const result = (await response.json()) as {
      error?: string;
      registration?: RegistrationRecord;
    };
    if (!response.ok || !result.registration) {
      setNotice(result.error ?? "Attendance could not be updated.");
      return;
    }
    setRegistrations((current) =>
      current.map((row) =>
        row.id === result.registration!.id ? result.registration! : row,
      ),
    );
    setNotice(
      checkedIn
        ? `${result.registration.firstName} checked in.`
        : `${result.registration.firstName} returned to not arrived.`,
    );
  }

  async function saveEvent() {
    setSavingEvent(true);
    setNotice("");
    const payload: EventUpdate = {
      name: event.name,
      organizer: event.organizer,
      description: event.description,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      address: event.address,
      arrivalNotes: event.arrivalNotes,
      capacity: Number(event.capacity),
      registrationOpen: Boolean(event.registrationOpen),
    };
    const response = await fetch("/api/admin/event", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = (await response.json()) as {
      error?: string;
      event?: EventRecord;
    };
    if (response.ok && result.event) {
      setEvent(result.event);
      setNotice("Event details published.");
    } else {
      setNotice(result.error ?? "Event details could not be saved.");
    }
    setSavingEvent(false);
  }

  function exportCsv() {
    const header = [
      "Ticket ID",
      "First name",
      "Last name",
      "Email",
      "Phone",
      "Organization",
      "Dietary or accessibility needs",
      "Registered at",
      "Checked in at",
      "Checked in by",
    ];
    const rows = registrations.map((registration) => [
      registration.ticketId,
      registration.firstName,
      registration.lastName,
      registration.email,
      registration.phone,
      registration.organization,
      registration.dietaryNotes,
      registration.registeredAt,
      registration.checkedInAt,
      registration.checkedInBy,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "cbmc-life-retreat-registrations.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand admin-brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>
            <strong>CBMC</strong>
            <small>Event Admin</small>
          </span>
        </Link>
        <nav aria-label="Admin navigation">
          <button
            className={activePanel === "attendees" ? "active" : ""}
            type="button"
            onClick={() => setActivePanel("attendees")}
          >
            <span>◎</span>
            Attendees
          </button>
          <Link href="/admin/scanner">
            <span>⌗</span>
            QR check-in
          </Link>
          <button
            className={activePanel === "event" ? "active" : ""}
            type="button"
            onClick={() => setActivePanel("event")}
          >
            <span>✎</span>
            Event settings
          </button>
          <Link href="/">
            <span>↗</span>
            Public page
          </Link>
        </nav>
        <div className="admin-user">
          <span>{admin.displayName.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{admin.displayName}</strong>
            <small>{admin.email}</small>
          </div>
          <a
            href="/signout-with-chatgpt?return_to=%2F"
            title="Sign out"
            aria-label="Sign out"
          >
            ↗
          </a>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="kicker">CBMC Life Fellowship Retreat</p>
            <h1>
              {activePanel === "attendees" ? "Attendance" : "Event settings"}
            </h1>
          </div>
          <Link className="scan-button" href="/admin/scanner">
            <span>⌗</span>
            Open scanner
          </Link>
        </header>

        {notice && (
          <p className="admin-notice" role="status">
            {notice}
          </p>
        )}

        {activePanel === "attendees" ? (
          <>
            <div className="admin-stats">
              <article>
                <span>Registered</span>
                <strong>{registrations.length}</strong>
                <small>of {event.capacity} capacity</small>
              </article>
              <article>
                <span>Checked in</span>
                <strong>{checkedInCount}</strong>
                <small>
                  {registrations.length
                    ? `${Math.round((checkedInCount / registrations.length) * 100)}% arrival rate`
                    : "Waiting for arrivals"}
                </small>
              </article>
              <article>
                <span>Not arrived</span>
                <strong>{registrations.length - checkedInCount}</strong>
                <small>Remaining guests</small>
              </article>
            </div>

            <div className="attendee-tools">
              <label>
                <span aria-hidden="true">⌕</span>
                <input
                  placeholder="Search name, email, company, or ticket…"
                  value={query}
                  onChange={(queryEvent) => setQuery(queryEvent.target.value)}
                />
              </label>
              <div className="attendance-filters" aria-label="Filter attendees">
                {[
                  ["all", "All"],
                  ["checked-in", "Checked in"],
                  ["not-arrived", "Not arrived"],
                ].map(([value, label]) => (
                  <button
                    className={filter === value ? "active" : ""}
                    key={value}
                    type="button"
                    onClick={() => setFilter(value as ViewFilter)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button className="csv-button" type="button" onClick={exportCsv}>
                ↓ CSV
              </button>
            </div>

            <div className="attendee-table-wrap">
              <table className="attendee-table">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Organization</th>
                    <th>Ticket</th>
                    <th>Registered</th>
                    <th>Status</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {filteredRegistrations.map((registration) => (
                    <tr key={registration.id}>
                      <td>
                        <span className="guest-avatar">
                          {registration.firstName.slice(0, 1)}
                          {registration.lastName.slice(0, 1)}
                        </span>
                        <div>
                          <strong>
                            {registration.firstName} {registration.lastName}
                          </strong>
                          <small>{registration.email}</small>
                        </div>
                      </td>
                      <td>{registration.organization || "—"}</td>
                      <td>
                        <code>{registration.ticketId}</code>
                      </td>
                      <td>{formatDateTime(registration.registeredAt)}</td>
                      <td>
                        <span
                          className={`row-status ${
                            registration.checkedInAt ? "arrived" : ""
                          }`}
                        >
                          <i />
                          {registration.checkedInAt
                            ? `Arrived ${formatDateTime(registration.checkedInAt)}`
                            : "Not arrived"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() =>
                            updateCheckIn(
                              registration,
                              !registration.checkedInAt,
                            )
                          }
                        >
                          {registration.checkedInAt ? "Undo" : "Check in"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredRegistrations.length === 0 && (
                <div className="empty-attendees">
                  <span>○</span>
                  <strong>No attendees match this view.</strong>
                  <p>New registrations will appear here automatically.</p>
                </div>
              )}
            </div>
          </>
        ) : (
          <section className="event-settings-panel">
            <div>
              <p className="kicker">Public event page</p>
              <h2>Keep every ticket in sync.</h2>
              <p>
                Changes here appear on the public registration page and on
                every attendee’s ticket when they reopen it.
              </p>
            </div>
            <div className="event-settings-form">
              <label className="full-field">
                <span>Event name</span>
                <input
                  value={event.name}
                  onChange={(fieldEvent) =>
                    setEvent({ ...event, name: fieldEvent.target.value })
                  }
                />
              </label>
              <label>
                <span>Organizer</span>
                <input
                  value={event.organizer}
                  onChange={(fieldEvent) =>
                    setEvent({ ...event, organizer: fieldEvent.target.value })
                  }
                />
              </label>
              <label>
                <span>Capacity</span>
                <input
                  min={1}
                  type="number"
                  value={event.capacity}
                  onChange={(fieldEvent) =>
                    setEvent({
                      ...event,
                      capacity: Number(fieldEvent.target.value),
                    })
                  }
                />
              </label>
              <label className="full-field">
                <span>Description</span>
                <textarea
                  rows={3}
                  value={event.description}
                  onChange={(fieldEvent) =>
                    setEvent({ ...event, description: fieldEvent.target.value })
                  }
                />
              </label>
              <label>
                <span>Date</span>
                <input
                  type="date"
                  value={event.eventDate}
                  onChange={(fieldEvent) =>
                    setEvent({ ...event, eventDate: fieldEvent.target.value })
                  }
                />
              </label>
              <div className="time-fields">
                <label>
                  <span>Starts</span>
                  <input
                    type="time"
                    value={event.startTime}
                    onChange={(fieldEvent) =>
                      setEvent({ ...event, startTime: fieldEvent.target.value })
                    }
                  />
                </label>
                <label>
                  <span>Ends</span>
                  <input
                    type="time"
                    value={event.endTime}
                    onChange={(fieldEvent) =>
                      setEvent({ ...event, endTime: fieldEvent.target.value })
                    }
                  />
                </label>
              </div>
              <label className="full-field">
                <span>Venue</span>
                <input
                  value={event.venue}
                  onChange={(fieldEvent) =>
                    setEvent({ ...event, venue: fieldEvent.target.value })
                  }
                />
              </label>
              <label className="full-field">
                <span>Address</span>
                <input
                  value={event.address}
                  onChange={(fieldEvent) =>
                    setEvent({ ...event, address: fieldEvent.target.value })
                  }
                />
              </label>
              <label className="full-field">
                <span>Arrival note</span>
                <textarea
                  rows={3}
                  value={event.arrivalNotes}
                  onChange={(fieldEvent) =>
                    setEvent({
                      ...event,
                      arrivalNotes: fieldEvent.target.value,
                    })
                  }
                />
              </label>
              <label className="registration-switch full-field">
                <input
                  checked={Boolean(event.registrationOpen)}
                  type="checkbox"
                  onChange={(fieldEvent) =>
                    setEvent({
                      ...event,
                      registrationOpen: fieldEvent.target.checked ? 1 : 0,
                    })
                  }
                />
                <span>
                  <strong>Registration is open</strong>
                  <small>Turn this off to stop accepting new registrations.</small>
                </span>
              </label>
              <button
                className="save-event-button"
                disabled={savingEvent}
                type="button"
                onClick={saveEvent}
              >
                {savingEvent ? "Publishing…" : "Publish event changes"}
              </button>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
