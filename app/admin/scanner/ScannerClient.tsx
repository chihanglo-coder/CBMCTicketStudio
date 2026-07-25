"use client";

import QrScanner from "qr-scanner";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { RegistrationRecord } from "@/lib/event-data";

type ScanResult =
  | {
      kind: "success" | "already";
      registration: RegistrationRecord;
      message: string;
    }
  | { kind: "error"; message: string };

function extractCode(value: string) {
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    return (
      url.searchParams.get("token") ??
      url.pathname.split("/").filter(Boolean).at(-1) ??
      trimmed
    );
  } catch {
    return trimmed.startsWith("CBMC:") ? trimmed.slice(5) : trimmed;
  }
}

export default function ScannerClient({ adminName }: { adminName: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const processingRef = useRef(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);

  useEffect(() => {
    return () => {
      scannerRef.current?.destroy();
      scannerRef.current = null;
    };
  }, []);

  async function startScanner() {
    if (!videoRef.current || starting) return;
    setStarting(true);
    setResult(null);

    try {
      if (!scannerRef.current) {
        scannerRef.current = new QrScanner(
          videoRef.current,
          (scan) => {
            void handleCode(scan.data);
          },
          {
            preferredCamera: "environment",
            maxScansPerSecond: 6,
            highlightScanRegion: true,
            returnDetailedScanResult: true,
            onDecodeError: () => undefined,
          },
        );
      }
      await scannerRef.current.start();
      setCameraActive(true);
    } catch {
      setResult({
        kind: "error",
        message:
          "Camera access was not available. Allow camera permission, use HTTPS, or enter a ticket ID below.",
      });
      setCameraActive(false);
    }
    setStarting(false);
  }

  function stopScanner() {
    scannerRef.current?.stop();
    setCameraActive(false);
  }

  async function handleCode(rawCode: string) {
    if (processingRef.current) return;
    processingRef.current = true;
    stopScanner();
    const code = extractCode(rawCode);

    try {
      const response = await fetch("/api/admin/check-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, checkedIn: true }),
      });
      const payload = (await response.json()) as {
        error?: string;
        registration?: RegistrationRecord;
        alreadyCheckedIn?: boolean;
      };
      if (!response.ok || !payload.registration) {
        setResult({
          kind: "error",
          message: payload.error ?? "This QR code is not a valid retreat ticket.",
        });
      } else {
        setResult({
          kind: payload.alreadyCheckedIn ? "already" : "success",
          registration: payload.registration,
          message: payload.alreadyCheckedIn
            ? "This guest was already checked in."
            : "Check-in complete.",
        });
      }
    } catch {
      setResult({
        kind: "error",
        message: "Check-in could not reach the server. Please try again.",
      });
    }
    processingRef.current = false;
  }

  async function submitManual() {
    if (!manualCode.trim()) return;
    await handleCode(manualCode);
    setManualCode("");
  }

  async function scanNext() {
    setResult(null);
    await startScanner();
  }

  return (
    <main className="scanner-page">
      <header className="scanner-header">
        <Link href="/admin">← Attendance dashboard</Link>
        <span>{adminName}</span>
      </header>

      <section className="scanner-layout">
        <div className="scanner-copy">
          <p className="eyebrow">
            <span />
            Door check-in
          </p>
          <h1>
            Scan.
            <br />
            <em>Welcome.</em>
            <br />
            Repeat.
          </h1>
          <p>
            Point the rear camera at the QR code on each guest’s ticket. A
            successful scan records their arrival immediately.
          </p>
          <div className="scanner-counts">
            <span>
              <i />
              Live attendance
            </span>
            <span>Camera requires HTTPS</span>
          </div>
        </div>

        <div className="scanner-card">
          <div className={`camera-frame ${cameraActive ? "active" : ""}`}>
            <video ref={videoRef} muted playsInline />
            <div className="camera-guides" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            {!cameraActive && !result && (
              <div className="camera-placeholder">
                <span>⌗</span>
                <strong>Camera is off</strong>
                <p>Start the scanner when you’re ready to check in guests.</p>
              </div>
            )}
            {result && (
              <div className={`scan-result ${result.kind}`}>
                <span>{result.kind === "success" ? "✓" : result.kind === "already" ? "!" : "×"}</span>
                <strong>{result.message}</strong>
                {"registration" in result && (
                  <>
                    <h2>
                      {result.registration.firstName}{" "}
                      {result.registration.lastName}
                    </h2>
                    <p>
                      {result.registration.organization ||
                        result.registration.email}
                    </p>
                    <code>{result.registration.ticketId}</code>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="scanner-controls">
            {result ? (
              <button className="start-camera" type="button" onClick={scanNext}>
                Scan next guest <span>→</span>
              </button>
            ) : cameraActive ? (
              <button className="stop-camera" type="button" onClick={stopScanner}>
                Pause scanner
              </button>
            ) : (
              <button
                className="start-camera"
                disabled={starting}
                type="button"
                onClick={startScanner}
              >
                {starting ? "Starting camera…" : "Start QR scanner"}
                <span>⌗</span>
              </button>
            )}
          </div>

          <div className="manual-checkin">
            <span>or enter the ticket ID</span>
            <div>
              <input
                placeholder="CBMC-XXXXXXXX"
                value={manualCode}
                onChange={(codeEvent) => setManualCode(codeEvent.target.value)}
                onKeyDown={(keyEvent) => {
                  if (keyEvent.key === "Enter") void submitManual();
                }}
              />
              <button type="button" onClick={submitManual}>
                Check in
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
