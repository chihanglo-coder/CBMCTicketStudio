import { env } from "cloudflare:workers";
import {
  getChatGPTUser,
  requireChatGPTUser,
  type ChatGPTUser,
} from "@/app/chatgpt-auth";

type AdminAuthorization =
  | { status: "allowed"; user: ChatGPTUser }
  | { status: "not-configured"; user: ChatGPTUser }
  | { status: "forbidden"; user: ChatGPTUser };

function configuredAdminEmails() {
  const runtimeEnv = env as unknown as { ADMIN_EMAILS?: string };
  return (runtimeEnv.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export async function requireAdminPage(
  returnTo: string,
): Promise<AdminAuthorization> {
  const user = await requireChatGPTUser(returnTo);
  const emails = configuredAdminEmails();
  if (emails.length === 0) return { status: "not-configured", user };
  if (!emails.includes(user.email.toLowerCase())) {
    return { status: "forbidden", user };
  }
  return { status: "allowed", user };
}

export async function getAdminApiAuthorization(): Promise<AdminAuthorization | null> {
  const user = await getChatGPTUser();
  if (!user) return null;
  const emails = configuredAdminEmails();
  if (emails.length === 0) return { status: "not-configured", user };
  if (!emails.includes(user.email.toLowerCase())) {
    return { status: "forbidden", user };
  }
  return { status: "allowed", user };
}
