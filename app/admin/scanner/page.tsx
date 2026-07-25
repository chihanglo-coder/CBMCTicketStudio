import AdminAccess from "../AdminAccess";
import ScannerClient from "./ScannerClient";
import { requireAdminPage } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const authorization = await requireAdminPage("/admin/scanner");
  if (authorization.status !== "allowed") {
    return (
      <AdminAccess status={authorization.status} user={authorization.user} />
    );
  }

  return <ScannerClient adminName={authorization.user.displayName} />;
}
