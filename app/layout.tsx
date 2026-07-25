import type { Metadata } from "next";
import { DM_Sans, Libre_Franklin } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const display = Libre_Franklin({
  variable: "--font-display",
  subsets: ["latin"],
});

const sans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  const base = new URL(
    host
      ? `${protocol}://${host}`
      : "https://cbmc-ticket-studio.openai.site",
  );
  const imageUrl = new URL("/og.png", base).toString();

  return {
    title: "CBMC Life Fellowship Retreat",
    description:
      "Register for the CBMC Life Fellowship Retreat, save a personal QR ticket, and check in at the door.",
    openGraph: {
      title: "CBMC Life Fellowship Retreat",
      description: "Register. Save your ticket. We’ll see you at Pepperdine.",
      type: "website",
      images: [{ url: imageUrl, width: 1732, height: 908 }],
    },
    twitter: {
      card: "summary_large_image",
      title: "CBMC Life Fellowship Retreat",
      description: "Register. Save your ticket. We’ll see you at Pepperdine.",
      images: [imageUrl],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
