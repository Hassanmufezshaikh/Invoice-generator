"use client";

// Tiny sound effects made with the Web Audio API (no audio files).
// Off until the person turns them on; the choice is kept in localStorage.
const KEY = "pti_sound";
const listeners = new Set();
let ctx = null;

export function isSoundOn() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundOn(on) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn(on));
  if (on) play("tick");
}

export function onSoundChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(ac, { freq, to, start = 0, dur = 0.12, type = "sine", gain = 0.18 }) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const SOUNDS = {
  // soft click for small confirmations
  tick: (ac) => tone(ac, { freq: 880, to: 660, dur: 0.06, type: "triangle", gain: 0.08 }),
  // the stamp landing
  thud: (ac) => tone(ac, { freq: 160, to: 60, dur: 0.18, type: "sine", gain: 0.35 }),
  // paid: a bright two-note pop
  pop: (ac) => {
    tone(ac, { freq: 660, to: 990, dur: 0.12, type: "triangle", gain: 0.14 });
    tone(ac, { freq: 990, to: 1320, start: 0.09, dur: 0.16, type: "triangle", gain: 0.12 });
  },
  // something was removed
  whoosh: (ac) => tone(ac, { freq: 520, to: 180, dur: 0.2, type: "sine", gain: 0.1 }),
};

export function play(name) {
  if (!isSoundOn()) return;
  const ac = audio();
  const fn = SOUNDS[name];
  if (ac && fn) {
    try {
      fn(ac);
    } catch {
      /* ignore */
    }
  }
}
