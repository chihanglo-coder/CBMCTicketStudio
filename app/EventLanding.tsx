import Link from "next/link";
import PublicHeader from "./PublicHeader";
import type { EventRecord } from "@/lib/event-data";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2026, 0, 1, hours, minutes));
}

export default function EventLanding({
  event,
  registeredCount,
}: {
  event: EventRecord;
  registeredCount: number;
}) {
  const spotsRemaining = Math.max(event.capacity - registeredCount, 0);

  return (
    <main className="public-shell">
      <PublicHeader />

      <section className="event-hero">
        <div className="event-hero-copy">
          <p className="eyebrow">
            <span />
            You’re invited
          </p>
          <h1>
            A day to step
            <br />
            <em>away, together.</em>
          </h1>
          <p className="event-intro">{event.description}</p>
          <div className="hero-actions">
            <Link
              className={`register-cta ${!event.registrationOpen ? "disabled" : ""}`}
              href={event.registrationOpen ? "/register" : "#details"}
              aria-disabled={!event.registrationOpen}
            >
              {event.registrationOpen ? "Register for the retreat" : "Registration closed"}
              <span aria-hidden="true">→</span>
            </Link>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${event.venue}, ${event.address}`,
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              Get directions
            </a>
          </div>
          <p className="availability">
            <i />
            {spotsRemaining > 0
              ? `${spotsRemaining} places currently available`
              : "Join the organizer’s waitlist"}
          </p>
        </div>

        <article className="event-invite-card" aria-label="Retreat invitation">
          <div className="invite-top">
            <span>{event.organizer}</span>
            <span>RETREAT · 2026</span>
          </div>
          <div className="invite-date">
            <small>July</small>
            <strong>25</strong>
            <i>Saturday</i>
          </div>
          <div className="invite-title">
            <p>Fellowship · Formation · Renewal</p>
            <h2>{event.name}</h2>
          </div>
          <div className="invite-footer">
            <span>
              <small>Time</small>
              {formatTime(event.startTime)}–{formatTime(event.endTime)}
            </span>
            <span>
              <small>Place</small>
              Pepperdine · Malibu
            </span>
          </div>
        </article>
      </section>

      <section className="event-facts" id="details">
        <div className="facts-heading">
          <p className="kicker">Retreat details</p>
          <h2>Everything you need for the day.</h2>
        </div>
        <div className="facts-grid">
          <article>
            <span>01</span>
            <p>Date</p>
            <h3>{formatDate(event.eventDate)}</h3>
          </article>
          <article>
            <span>02</span>
            <p>Time</p>
            <h3>
              {formatTime(event.startTime)}–{formatTime(event.endTime)}
            </h3>
            <small>Pacific Time</small>
          </article>
          <article>
            <span>03</span>
            <p>Location</p>
            <h3>{event.venue}</h3>
            <small>{event.address}</small>
          </article>
          <article>
            <span>04</span>
            <p>Arrival</p>
            <h3>Come ready to connect.</h3>
            <small>{event.arrivalNotes}</small>
          </article>
        </div>
      </section>

      <section className="registration-callout">
        <div>
          <p className="kicker">Save your place</p>
          <h2>Your personal QR ticket is one minute away.</h2>
        </div>
        <div>
          <p>
            Register once, save your ticket to your phone, and show its QR code
            when you arrive. The check-in team will scan it at the door.
          </p>
          <Link href="/register">
            Start registration <span>→</span>
          </Link>
        </div>
      </section>

      <footer className="public-footer">
        <span>CBMC Life · Fellowship Retreat</span>
        <Link href="/admin">Organizer access</Link>
      </footer>
    </main>
  );
}
