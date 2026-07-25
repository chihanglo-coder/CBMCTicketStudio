import PublicHeader from "../PublicHeader";
import RegistrationForm from "./RegistrationForm";
import { getEvent, getRegistrationCount } from "@/lib/event-data";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const [event, registeredCount] = await Promise.all([
    getEvent(),
    getRegistrationCount(),
  ]);

  return (
    <main className="public-shell">
      <PublicHeader />
      <RegistrationForm event={event} registeredCount={registeredCount} />
    </main>
  );
}
