"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isSoundOn, onSoundChange, setSoundOn } from "@/lib/sound";

export default function SoundToggle({ className = "" }) {
  // Off on the server and for the first paint; then follows localStorage.
  const on = useSyncExternalStore(onSoundChange, isSoundOn, () => false);

  return (
    <button
      type="button"
      onClick={() => setSoundOn(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn sound effects off" : "Turn sound effects on"}
      title={on ? "Sound effects on" : "Sound effects off"}
      className={`w-10 h-10 rounded-xl flex items-center justify-center text-ink-soft hover:text-ink hover:bg-desk ${className}`}
    >
      {on ? <Volume2 className="w-5 h-5" aria-hidden="true" /> : <VolumeX className="w-5 h-5" aria-hidden="true" />}
    </button>
  );
}
