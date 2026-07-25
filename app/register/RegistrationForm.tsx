"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { EventRecord } from "@/lib/event-data";

type FormState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organization: string;
  dietaryNotes: string;
  website: string;
};

const initialState: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  organization: "",
  dietaryNotes: "",
  website: "",
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export default function RegistrationForm({
  event,
  registeredCount,
}: {
  event: EventRecord;
  registeredCount: number;
}) {
  const [form, setForm] = useState(initialState);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function updateField(key: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  }

  async function submitRegistration(eventObject: FormEvent<HTMLFormElement>) {
    eventObject.preventDefault();
    if (!consent || submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = (await response.json()) as {
        error?: string;
        ticketUrl?: string;
      };
      if (!response.ok || !result.ticketUrl) {
        throw new Error(result.error ?? "Registration could not be completed.");
      }
      window.location.assign(result.ticketUrl);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Registration could not be completed.",
      );
      setSubmitting(false);
    }
  }

  const remaining = Math.max(event.capacity - registeredCount, 0);

  return (
    <section className="registration-layout">
      <aside className="registration-summary">
        <Link href="/" className="back-link">
          ← Event overview
        </Link>
        <p className="eyebrow">
          <span />
          Registration
        </p>
        <h1>Reserve your place.</h1>
        <p>
          Complete the form and we’ll create your personal QR ticket
          immediately.
        </p>
        <article>
          <span>{event.organizer}</span>
          <h2>{event.name}</h2>
          <dl>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(event.eventDate)}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>9:30 AM–4:30 PM PT</dd>
            </div>
            <div>
              <dt>Place</dt>
              <dd>Pepperdine University · Malibu</dd>
            </div>
          </dl>
          <small>{remaining} places currently available</small>
        </article>
      </aside>

      <form className="registration-form" onSubmit={submitRegistration}>
        <div className="registration-form-heading">
          <p className="kicker">Attendee information</p>
          <h2>Who should we welcome?</h2>
          <p>Fields marked with * are required.</p>
        </div>

        <div className="register-field-grid">
          <label>
            <span>First name *</span>
            <input
              autoComplete="given-name"
              required
              value={form.firstName}
              onChange={(fieldEvent) =>
                updateField("firstName", fieldEvent.target.value)
              }
            />
          </label>
          <label>
            <span>Last name *</span>
            <input
              autoComplete="family-name"
              required
              value={form.lastName}
              onChange={(fieldEvent) =>
                updateField("lastName", fieldEvent.target.value)
              }
            />
          </label>
          <label className="full-field">
            <span>Email address *</span>
            <input
              autoComplete="email"
              inputMode="email"
              required
              type="email"
              value={form.email}
              onChange={(fieldEvent) =>
                updateField("email", fieldEvent.target.value)
              }
            />
            <small>Your ticket link is tied to this email.</small>
          </label>
          <label>
            <span>Mobile phone</span>
            <input
              autoComplete="tel"
              inputMode="tel"
              type="tel"
              value={form.phone}
              onChange={(fieldEvent) =>
                updateField("phone", fieldEvent.target.value)
              }
            />
          </label>
          <label>
            <span>Company or organization</span>
            <input
              autoComplete="organization"
              value={form.organization}
              onChange={(fieldEvent) =>
                updateField("organization", fieldEvent.target.value)
              }
            />
          </label>
          <label className="full-field">
            <span>Dietary or accessibility needs</span>
            <textarea
              rows={4}
              placeholder="Optional — share anything that will help us host you well."
              value={form.dietaryNotes}
              onChange={(fieldEvent) =>
                updateField("dietaryNotes", fieldEvent.target.value)
              }
            />
          </label>
          <label className="honeypot" aria-hidden="true">
            Website
            <input
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(fieldEvent) =>
                updateField("website", fieldEvent.target.value)
              }
            />
          </label>
        </div>

        <label className="consent-row">
          <input
            checked={consent}
            required
            type="checkbox"
            onChange={(fieldEvent) => setConsent(fieldEvent.target.checked)}
          />
          <span>
            I agree that CBMC Life may use this information to manage the event
            and contact me about this retreat.
          </span>
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="submit-registration"
          disabled={!consent || submitting || !event.registrationOpen}
          type="submit"
        >
          {submitting ? "Creating your ticket…" : "Complete registration"}
          <span aria-hidden="true">{submitting ? "·" : "→"}</span>
        </button>
        <p className="privacy-note">
          Your information is visible only to authorized retreat administrators.
        </p>
      </form>
    </section>
  );
}
