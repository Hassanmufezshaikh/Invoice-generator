"use client";

import React, { useState } from "react";
import { Lock, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { joinWaitlist } from "@/lib/recovery";
import { useToast } from "@/components/fx/Toaster";
import { getPaidStyles as s } from "@/assets/dummyStyles";

// Shown where a recovery-pack feature is locked, and on the public pages.
// There is no checkout yet: people join the waitlist / pre-order list, which
// is how we measure whether to add payments.
//
// status: "available" (free pack unused) | "locked" | "waitlist" (just the form)
export default function UpgradeCard({ status = "locked", onUnlock, feature = "recovery_pack", source = "app", compact = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [joined, setJoined] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const address = (user?.email || email).trim();
    if (!address) return;
    setSending(true);
    const r = await joinWaitlist({ email: address, feature, source });
    setSending(false);
    if (r.ok) {
      setJoined(true);
      toast({ message: "You're on the list. We'll email you when it's ready.", tone: "success" });
    } else {
      toast({ message: r.message || "That didn't go through. Try again in a minute.", tone: "error" });
    }
  }

  async function unlock() {
    if (!onUnlock) return;
    setUnlocking(true);
    const r = await onUnlock();
    setUnlocking(false);
    if (r?.ok) toast({ message: "Recovery pack unlocked for this invoice.", tone: "success" });
    else if (!r?.needsUpgrade) toast({ message: "That didn't work. Check your connection and try again.", tone: "error" });
  }

  if (status === "available") {
    return (
      <div className={s.locked}>
        <p className="m-0 font-bold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-ultra" aria-hidden="true" /> Your free recovery pack
        </p>
        <p className="m-0 mt-1 text-ink-soft">
          Interest under the MSMED Act, the final notice, a printable demand notice and the filing pack for the MSME ODR portal. Free for one invoice.
        </p>
        <button type="button" onClick={unlock} disabled={unlocking} className={`${s.primaryButton} mt-3`}>
          {unlocking ? "Unlocking…" : "Use it on this invoice"}
        </button>
      </div>
    );
  }

  return (
    <div className={s.locked}>
      {status === "locked" && (
        <>
          <p className="m-0 font-bold flex items-center gap-1.5">
            <Lock className="w-4 h-4" aria-hidden="true" /> Recovery pack: ₹299 per invoice
          </p>
          {!compact && (
            <p className="m-0 mt-1 text-ink-soft">
              You&apos;ve used your free pack. Paid packs and Pro (₹399/month, unlimited) are coming soon. Pre-order to get the launch price.
            </p>
          )}
        </>
      )}
      {joined ? (
        <p className="m-0 mt-2 font-bold text-stamp-paid-ink">You&apos;re on the list. Thank you!</p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
          {!user?.email && (
            <>
              <label htmlFor={`wl-${source}`} className="sr-only">Email</label>
              <input
                id={`wl-${source}`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                className={`${s.input} flex-1 min-w-[180px]`}
              />
            </>
          )}
          <button type="submit" disabled={sending} className={s.primaryButton}>
            {sending ? "Joining…" : status === "locked" ? "Pre-order / join waitlist" : "Join the waitlist"}
          </button>
        </form>
      )}
    </div>
  );
}
