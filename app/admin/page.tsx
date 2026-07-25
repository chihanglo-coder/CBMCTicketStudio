import AdminAccess from "./AdminAccess";
import AdminDashboard from "./AdminDashboard";
import { requireAdminPage } from "@/lib/admin-auth";
import { getEvent, listRegistrations } from "@/lib/event-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authorization = await requireAdminPage("/admin");
  if (authorization.status !== "allowed") {
    return (
      <AdminAccess status={authorization.status} user={authorization.user} />
    );
  }

  const [event, registrations] = await Promise.all([
    getEvent(),
    listRegistrations(),
  ]);

  return (
    <AdminDashboard
      admin={authorization.user}
      initialEvent={event}
      initialRegistrations={registrations}
    />
  );
}
