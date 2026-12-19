"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Volume2 } from "lucide-react";
import { RequestCard } from "@/components/driver/request-card";
import { Button } from "@/components/ui/button";
import { nextIncomingRequest } from "@/features/booking/workflow";
import type { BookingDetail } from "@/types";

export function DriverRequestAlerts({ requests, online, disabled, error, onRespond }: {
  requests: BookingDetail[]; online: boolean; disabled: boolean; error: string | null;
  onRespond: (request: BookingDetail, action: "accept" | "reject") => Promise<boolean>;
}) {
  const [reference, setReference] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundError, setSoundError] = useState<string | null>(null);
  const context = useRef<AudioContext | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);
  const request = online ? nextIncomingRequest(requests, reference) : null;
  const requestReference = request?.reference ?? null;

  useEffect(() => {
    setReference(requestReference);
    if (requestReference) heading.current?.focus();
  }, [requestReference]);

  useEffect(() => {
    const audio = context.current;
    if (!soundEnabled || !requestReference || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 660;
    gain.gain.value = 0;
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    const pulse = () => {
      const now = audio.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
      gain.gain.linearRampToValueAtTime(0, now + 0.25);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.4);
      gain.gain.linearRampToValueAtTime(0, now + 0.65);
    };
    pulse();
    const timer = window.setInterval(pulse, 1600);
    return () => {
      window.clearInterval(timer);
      oscillator.stop();
      oscillator.disconnect();
      gain.disconnect();
    };
  }, [soundEnabled, requestReference]);

  useEffect(() => {
    const audio = context.current;
    if (!soundEnabled || !audio) return;
    const changed = () => {
      if (audio.state !== "running") {
        setSoundEnabled(false);
        setSoundError("Your browser paused request sound. Click Enable request sound to resume.");
      }
    };
    audio.addEventListener("statechange", changed);
    return () => audio.removeEventListener("statechange", changed);
  }, [soundEnabled]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const audio = context.current;
      context.current = null;
      if (audio && audio.state !== "closed")
        void audio.close().catch((cause: unknown) => console.error("Could not close request audio.", cause));
    };
  }, []);

  const enableSound = async () => {
    try {
      if (typeof window.AudioContext !== "function") throw new Error("This browser does not support request sound. The visual popup still works.");
      if (!context.current || context.current.state === "closed") context.current = new AudioContext();
      await context.current.resume();
      if (!alive.current) return;
      if (context.current.state !== "running") throw new Error("Sound is blocked. Allow audio for this website and click Enable request sound again.");
      setSoundError(null);
      heading.current?.focus();
      setSoundEnabled(true);
    } catch (cause) {
      if (alive.current) setSoundError(cause instanceof Error ? cause.message : "Could not enable request sound.");
    }
  };

  const soundButton = <Button variant="outline" disabled={!online || soundEnabled} onClick={enableSound}>
    <Volume2 className="h-4 w-4" />{soundEnabled ? "Request sound enabled" : "Enable request sound"}
  </Button>;

  return <>
    <div className="mb-5 space-y-2">
      {soundButton}
      <p className="text-xs text-muted">Enable sound once per dashboard visit. Incoming requests ring until successfully accepted or declined, or withdrawn. Keep this page open; browser/device settings can pause audio.</p>
      {soundError && !request && <p role="alert" className="text-sm text-danger">{soundError}</p>}
    </div>
    {request && <div className="fixed inset-0 z-50 grid place-items-center bg-navy/60 p-4">
      <section role="alertdialog" aria-modal="true" aria-labelledby="incoming-request-title" aria-describedby="incoming-request-description"
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
        onKeyDown={(event) => {
          if (event.key === "Escape") { event.preventDefault(); return; }
          if (event.key !== "Tab") return;
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
          const first = buttons[0], last = buttons[buttons.length - 1];
          if (!first || !last) { event.preventDefault(); return; }
          if (event.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) {
            event.preventDefault(); last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault(); first.focus();
          }
        }}>
        <h2 ref={heading} tabIndex={-1} id="incoming-request-title" className="flex items-center gap-2 text-lg font-semibold outline-none"><BellRing className="h-5 w-5 text-accent" />Incoming booking request</h2>
        <p id="incoming-request-description" className="text-sm text-muted">Accept or decline this request to continue. {requests.length > 1 && `${requests.length - 1} more requests are waiting.`}</p>
        {soundButton}
        {soundError && <p role="alert" className="text-sm text-danger">{soundError}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <RequestCard request={request} disabled={disabled}
          onAccept={() => { heading.current?.focus(); void onRespond(request, "accept"); }}
          onReject={() => { heading.current?.focus(); void onRespond(request, "reject"); }} />
      </section>
    </div>}
  </>;
}
