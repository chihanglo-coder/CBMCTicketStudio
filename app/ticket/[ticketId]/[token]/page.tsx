import { headers } from "next/headers";
import { notFound } from "next/navigation";
import TicketPass from "../../TicketPass";
import { getEvent, getRegistrationByTicket } from "@/lib/event-data";

export const dynamic = "force-dynamic";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ ticketId: string; token: string }>;
}) {
  const { ticketId, token } = await params;
  const [event, registration] = await Promise.all([
    getEvent(),
    getRegistrationByTicket(ticketId, token),
  ]);
  if (!registration) notFound();

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${protocol}://${host}` : "https://cbmc-ticket-studio.openai.site";
  const ticketUrl = `${origin}/ticket/${encodeURIComponent(
    registration.ticketId,
  )}/${encodeURIComponent(registration.qrToken)}`;

  return (
    <TicketPass
      event={event}
      registration={registration}
      ticketUrl={ticketUrl}
    />
  );
}
