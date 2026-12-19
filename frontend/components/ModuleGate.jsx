"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useModules } from "@/lib/modules";

// Renders children only while the module is switched on (or, with
// module="admin", only for admins). Otherwise the page reads as not found.
export default function ModuleGate({ module, children }) {
  const { modules, loading } = useModules();
  const { user, isLoaded } = useAuth();

  if (module === "admin") {
    if (!isLoaded) return <Skeleton />;
    return user?.isAdmin ? children : <NotAvailable />;
  }
  if (loading) return <Skeleton />;
  return modules[module] ? children : <NotAvailable />;
}

function Skeleton() {
  return <div className="paper max-w-[860px] h-[420px] animate-pulse" aria-busy="true" />;
}

function NotAvailable() {
  return (
    <div className="paper max-w-[560px] p-8">
      <h1 className="m-0 font-display font-bold text-2xl">Page not found</h1>
      <p className="m-0 mt-2 text-ink-soft">This page doesn&apos;t exist or isn&apos;t available on this account.</p>
      <Link href="/app/dashboard" className="inline-block mt-4 font-bold text-ultra hover:underline">
        Back to the dashboard
      </Link>
    </div>
  );
}
