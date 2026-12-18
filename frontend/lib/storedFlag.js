"use client";

import { useCallback, useSyncExternalStore } from "react";

// A boolean kept in localStorage that every component reading it stays in step
// with. It is false on the server and for the first paint, then the stored value.
const listeners = new Set();

function read(key) {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function subscribe(fn) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

// Set a flag from outside a component; readers update at once.
export function setStoredFlag(key, value) {
  try {
    localStorage.setItem(key, value ? "true" : "false");
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
}

export function useStoredFlag(key) {
  const value = useSyncExternalStore(subscribe, () => read(key), () => false);
  const setValue = useCallback(
    (next) => {
      setStoredFlag(key, typeof next === "function" ? next(read(key)) : next);
    },
    [key]
  );
  return [value, setValue];
}
