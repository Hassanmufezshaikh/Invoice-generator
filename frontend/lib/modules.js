"use client";

import { useEffect, useSyncExternalStore } from "react";
import { API_BASE, apiFetch } from "@/lib/api";
import { MODULE_DEFAULTS } from "@/lib/moduleDefaults";

// Which feature modules an admin has switched on (GET /api/modules), shared by
// every component on the page. `null` until the first answer arrives, so
// gated links and pages wait instead of flashing.
let state = null;
let inflight = null;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function loadModules(force = false) {
  if (inflight && !force) return inflight;
  inflight = apiFetch(`${API_BASE}/api/modules`)
    .then((r) => r.json())
    .then((j) => j?.data?.modules || { ...MODULE_DEFAULTS })
    .catch(() => ({ ...MODULE_DEFAULTS }))
    .then((m) => {
      state = m;
      emit();
      return m;
    });
  return inflight;
}

// After the admin page saves, so links update without a reload.
export function setModulesState(modules) {
  state = { ...modules };
  emit();
}

export function useModules() {
  const modules = useSyncExternalStore(subscribe, () => state, () => null);
  useEffect(() => {
    if (!state) loadModules();
  }, []);
  return { modules, loading: modules === null, isOn: (name) => Boolean(modules?.[name]) };
}
