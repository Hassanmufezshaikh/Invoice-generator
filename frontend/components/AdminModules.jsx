"use client";

import React, { useEffect, useState } from "react";
import { API_BASE, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { setModulesState } from "@/lib/modules";
import { useToast } from "@/components/fx/Toaster";
import { adminStyles as s } from "@/assets/dummyStyles";

// Admin: switch whole feature modules on or off for everyone. Turning one off
// hides its pages, links and API; its data stays and comes back when it's on.
export default function AdminModules() {
  const toast = useToast();
  const [state, setState] = useState(null); // { modules, labels, updatedAt, updatedBy }
  const [saving, setSaving] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`${API_BASE}/api/admin/modules`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j?.success) setState(j.data);
        else setError(true);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle(name) {
    const next = !state.modules[name];
    setSaving(name);
    try {
      const res = await apiFetch(`${API_BASE}/api/admin/modules`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [name]: next }),
      });
      const j = await res.json();
      if (!res.ok || !j?.success) throw new Error();
      setState((st) => ({ ...st, ...j.data }));
      setModulesState(j.data.modules);
      toast({ message: `${state.labels[name].split(" (")[0]} is now ${next ? "on" : "off"}.`, tone: "success" });
    } catch {
      toast({ message: "Couldn't save. Try again.", tone: "error" });
    } finally {
      setSaving("");
    }
  }

  return (
    <div className="max-w-[760px]">
      <header className={s.header}>
        <h1 className={s.title}>Admin</h1>
        <p className={s.subtitle}>
          Switch whole modules on or off for every account. When a module is off its pages, links and API disappear.
          Nothing is deleted: turning it back on brings everything back.
        </p>
      </header>

      {error && <p className="paper p-6 m-0">Couldn&apos;t load the settings. Reload the page to try again.</p>}
      {!state && !error && <div className="paper h-[240px] animate-pulse" aria-busy="true" />}

      {state && (
        <section className="paper p-2 sm:p-3" aria-label="Modules">
          {Object.keys(state.modules).map((name) => {
            const on = state.modules[name];
            const [title, detail] = String(state.labels[name] || name).split(" (");
            return (
              <div key={name} className={s.row}>
                <div className="min-w-0">
                  <p className={s.rowTitle}>{title}</p>
                  {detail && <p className={s.rowSub}>{detail.replace(/\)$/, "")}</p>}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${title}: ${on ? "on" : "off"}`}
                  disabled={saving === name}
                  onClick={() => toggle(name)}
                  className={`${s.switch} ${on ? s.switchOn : s.switchOff}`}
                >
                  <span className={`${s.knob} ${on ? s.knobOn : ""}`} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </section>
      )}
      {state?.updatedAt && (
        <p className={s.note}>
          Last changed {formatDate(String(state.updatedAt).slice(0, 10))}
          {state.updatedBy ? ` by ${state.updatedBy}` : ""}.
        </p>
      )}
      <p className={s.note}>Admins are the accounts listed in the server&apos;s ADMIN_EMAILS setting.</p>
    </div>
  );
}
