import EventLanding from "./EventLanding";
import { getEvent, getRegistrationCount } from "@/lib/event-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [event, registeredCount] = await Promise.all([
    getEvent(),
    getRegistrationCount(),
  ]);

  return <EventLanding event={event} registeredCount={registeredCount} />;
}
