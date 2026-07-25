# CBMC Retreat Registration

A mobile-friendly registration, ticketing, and attendance app for the CBMC Life
Fellowship Retreat at Pepperdine University on July 25, 2026.

## Guest experience

- View event date, time, location, and available capacity
- Register with contact, organization, dietary, and accessibility information
- Receive a personal ticket with a private QR check-in code
- Add the event to Apple Calendar, Google Calendar, or another calendar app
- Download the ticket QR as an image or share the ticket link
- See whether the ticket has already been checked in

## Admin experience

- Sign in with ChatGPT and restrict access to an email allowlist
- See registered, checked-in, and not-arrived totals
- Search and filter the guest list
- Check guests in manually or with the phone camera
- Detect an already-used ticket and undo an accidental check-in
- Export registrations and attendance as CSV
- Update event details, capacity, and registration availability

## Routes

- `/` — public event page
- `/register` — guest registration
- `/ticket/:ticketId/:secret` — personal QR ticket
- `/admin` — protected attendee dashboard
- `/admin/scanner` — protected camera and manual scanner

## Local development

Requires Node.js 22.13 or newer.

```bash
pnpm install
cp .env.example .env
pnpm run dev
```

Set `ADMIN_EMAILS` to the comma-separated email addresses allowed to manage the
event:

```env
ADMIN_EMAILS=organizer@example.com
```

The local development server creates and seeds a local D1 database automatically.
The production app expects the Cloudflare D1 binding named `DB`.

Run the production build with:

```bash
pnpm run build
```

## Deployment

The app targets the bundled Vinext/Cloudflare Worker runtime. Before publishing:

1. Enable Sites for the workspace.
2. Bind a production D1 database as `DB`.
3. Set `ADMIN_EMAILS` to the real administrator email address or addresses.
4. Deploy over HTTPS so mobile camera permissions work reliably.

## Wallet integration

The current ticket works in any modern phone browser and includes calendar
downloads. Native Apple Wallet and Google Wallet passes require separate issuer
credentials:

- Apple Wallet requires an Apple Pass Type ID certificate, signed `.pkpass`
  files, device registration, an update service, and push notifications.
- Google Wallet requires a Wallet issuer account, Google Cloud service account,
  signed save links, and the Wallet REST API for updates.

Keep those credentials on the server. Once they are available, the personal
ticket ID and secret QR token can be used as the stable pass identity so event
changes propagate to the wallet pass.
