"use client";

import QRCode from "qrcode";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { EventRecord, RegistrationRecord } from "@/lib/event-data";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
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

function escapeIcs(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDate(date: string, time: string) {
  return `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
}

function downloadFile(contents: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function TicketPass({
  event,
  registration,
  ticketUrl,
}: {
  event: EventRecord;
  registration: RegistrationRecord;
  ticketUrl: string;
}) {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!qrRef.current) return;
    QRCode.toCanvas(qrRef.current, ticketUrl, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#102f2b", light: "#f7f2e8" },
    }).catch(() => undefined);
  }, [ticketUrl]);

  function downloadCalendar() {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//CBMC Life//Retreat Ticket//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${registration.ticketId}@cbmclife`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${event.timezone}:${toIcsDate(event.eventDate, event.startTime)}`,
      `DTEND;TZID=${event.timezone}:${toIcsDate(event.eventDate, event.endTime)}`,
      `SUMMARY:${escapeIcs(event.name)}`,
      `LOCATION:${escapeIcs(`${event.venue}, ${event.address}`)}`,
      `DESCRIPTION:${escapeIcs(`${event.arrivalNotes}\nTicket: ${registration.ticketId}`)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT60M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcs(event.name)} begins in one hour`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    downloadFile(
      ics,
      "cbmc-life-fellowship-retreat.ics",
      "text/calendar;charset=utf-8",
    );
  }

  function downloadQr() {
    const canvas = qrRef.current;
    if (!canvas) return;
    const anchor = document.createElement("a");
    anchor.download = `${registration.ticketId}-qr.png`;
    anchor.href = canvas.toDataURL("image/png");
    anchor.click();
  }

  async function shareTicket() {
    const shareData = {
      title: `${event.name} ticket`,
      text: `${registration.firstName} ${registration.lastName} · ${event.name}`,
      url: ticketUrl,
    };
    if (navigator.share) {
      await navigator.share(shareData).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(ticketUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="ticket-page">
      <header className="ticket-page-header">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>
            <strong>CBMC</strong>
            <small>Life Retreat</small>
          </span>
        </Link>
        <span className="ticket-status">
          <i />
          {registration.checkedInAt ? "Checked in" : "Registration confirmed"}
        </span>
      </header>

      <section className="ticket-confirmation">
        <div className="ticket-message">
          <p className="eyebrow">
            <span />
            You’re registered
          </p>
          <h1>
            We’ll see you
            <br />
            <em>at the retreat.</em>
          </h1>
          <p>
            Save this page or download the QR code. The welcome team will scan
            it when you arrive.
          </p>
          <div className="ticket-page-actions">
            <button type="button" onClick={downloadCalendar}>
              <span>＋</span>
              Add to calendar
            </button>
            <button type="button" onClick={shareTicket}>
              <span>↗</span>
              {copied ? "Link copied" : "Share ticket"}
            </button>
          </div>
        </div>

        <article className="personal-ticket">
          <div className="personal-ticket-top">
            <span>{event.organizer}</span>
            <span>ADMIT ONE</span>
          </div>
          <div className="personal-ticket-title">
            <p>Fellowship · Formation · Renewal</p>
            <h2>{event.name}</h2>
          </div>
          <dl>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(event.eventDate)}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>
                {formatTime(event.startTime)}–{formatTime(event.endTime)}
              </dd>
            </div>
            <div>
              <dt>Place</dt>
              <dd>{event.venue}</dd>
            </div>
          </dl>
          <div className="personal-ticket-cut">
            <span />
            <i />
            <span />
          </div>
          <div className="personal-ticket-qr">
            <button
              className="ticket-qr-button"
              type="button"
              onClick={downloadQr}
              title="Download QR code"
            >
              <canvas ref={qrRef} aria-label="Personal check-in QR code" />
            </button>
            <div>
              <span>Guest</span>
              <strong>
                {registration.firstName} {registration.lastName}
              </strong>
              <span>Ticket ID</span>
              <code>{registration.ticketId}</code>
              <small>Tap QR to download</small>
            </div>
          </div>
        </article>
      </section>

      <section className="ticket-help">
        <div>
          <span>01</span>
          <strong>Keep this ticket</strong>
          <p>Bookmark the page, share it to yourself, or save the QR image.</p>
        </div>
        <div>
          <span>02</span>
          <strong>Arrive 15 minutes early</strong>
          <p>{event.arrivalNotes}</p>
        </div>
        <div>
          <span>03</span>
          <strong>Show the QR code</strong>
          <p>An administrator will scan it and confirm your arrival.</p>
        </div>
      </section>
    </main>
  );
}
