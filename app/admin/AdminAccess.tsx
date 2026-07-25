import Link from "next/link";
import type { ChatGPTUser } from "../chatgpt-auth";

export default function AdminAccess({
  status,
  user,
}: {
  status: "not-configured" | "forbidden";
  user: ChatGPTUser;
}) {
  return (
    <main className="admin-access-page">
      <div className="admin-access-card">
        <span className="admin-access-icon" aria-hidden="true">
          {status === "not-configured" ? "!" : "×"}
        </span>
        <p className="kicker">Admin portal</p>
        <h1>
          {status === "not-configured"
            ? "Add an administrator email first."
            : "This account is not an administrator."}
        </h1>
        <p>
          {status === "not-configured"
            ? "Set ADMIN_EMAILS to the comma-separated email addresses that may manage registrations and check in guests."
            : `${user.email} is signed in, but it is not included in the administrator allowlist.`}
        </p>
        <div>
          <Link href="/">Return to the event</Link>
          <a href="/signout-with-chatgpt?return_to=%2Fadmin">Use another account</a>
        </div>
      </div>
    </main>
  );
}
