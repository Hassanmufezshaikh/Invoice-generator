"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { navbarStyles as s } from "@/assets/dummyStyles";
import { SignedOut, useAuth } from "@/context/AuthContext";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { isSignedIn } = useAuth();
  const router = useRouter();

  // Signed-in people go straight to their dashboard from the landing and auth pages.
  useEffect(() => {
    if (isSignedIn) {
      const pathname = window.location.pathname || "/";
      if (pathname === "/login" || pathname === "/signup" || pathname.startsWith("/auth") || pathname === "/") {
        router.replace("/app/dashboard");
      }
    }
  }, [isSignedIn, router]);

  return (
    <header className={s.header}>
      <div className={s.container}>
        <Link href="/" className="flex items-center gap-2.5 rounded-lg">
          <img src="/logo.png" alt="" className="w-9 h-9 object-contain" />
          <span className="font-display font-extrabold text-lg">PromptToInvoice</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main">
          <Link href="/#how" className={s.navLink}>How it works</Link>
          <Link href="/#features" className={s.navLink}>Features</Link>
          <Link href="/#pricing" className={s.navLink}>Pricing</Link>
          <Link href="/blog" className={s.navLink}>Blog</Link>
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <SignedOut>
            <Link href="/login" className={s.signIn}>Sign in</Link>
            <Link href="/signup" className={s.signUp}>Start free</Link>
          </SignedOut>
          {isSignedIn && (
            <Link href="/app/dashboard" className={s.signUp}>Open dashboard</Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="md:hidden w-11 h-11 rounded-xl flex items-center justify-center hover:bg-paper"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="md:hidden pop-in border-t border-line bg-desk px-4 py-4 flex flex-col gap-1">
          <Link href="/#how" onClick={() => setOpen(false)} className={s.mobileLink}>How it works</Link>
          <Link href="/#features" onClick={() => setOpen(false)} className={s.mobileLink}>Features</Link>
          <Link href="/#pricing" onClick={() => setOpen(false)} className={s.mobileLink}>Pricing</Link>
          <Link href="/blog" onClick={() => setOpen(false)} className={s.mobileLink}>Blog</Link>
          <div className="flex gap-2 pt-3">
            <SignedOut>
              <Link href="/login" className={`${s.signIn} flex-1 justify-center`}>Sign in</Link>
              <Link href="/signup" className={`${s.signUp} flex-1 justify-center`}>Start free</Link>
            </SignedOut>
            {isSignedIn && (
              <Link href="/app/dashboard" className={`${s.signUp} flex-1 justify-center`}>Open dashboard</Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
