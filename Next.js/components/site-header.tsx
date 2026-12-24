"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function BrandMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffab75] via-[#f46ba5] to-[#7658e9] shadow-sm">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[19px] w-[19px]">
        <path
          d="M7.3 4.7h9.4a2.6 2.6 0 0 1 2.6 2.6v9.4a2.6 2.6 0 0 1-2.6 2.6H7.3a2.6 2.6 0 0 1-2.6-2.6V7.3a2.6 2.6 0 0 1 2.6-2.6Z"
          stroke="white"
          strokeWidth="1.7"
        />
        <circle cx="12" cy="12" r="3.5" stroke="white" strokeWidth="1.7" />
        <circle cx="17.3" cy="6.9" r="1" fill="white" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase) {
      setAuthError("Supabase is not configured.");
      return;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(error.message);
        return;
      }
      setEmail(null);
      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Could not sign out of Supabase.", error);
      setAuthError("Could not sign out. Please try again.");
    }
  }

  return (
    <header className="relative z-10 border-b border-[#efedf3] bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Captionly home">
          <BrandMark />
          <span className="text-[19px] font-bold tracking-[-0.06em] text-ink">
            captionly<span className="text-accent">.</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            className="rounded-full px-3 py-2 text-[13px] font-medium text-[#514e5b] transition hover:bg-[#f5f3fa] hover:text-ink sm:px-4"
          >
            Home
          </Link>
          <Link
            href="/about"
            className="rounded-full px-3 py-2 text-[13px] font-medium text-[#514e5b] transition hover:bg-[#f5f3fa] hover:text-ink sm:px-4"
          >
            About
          </Link>
          {email ? (
            <>
              <span
                title={`Signed in as ${email}`}
                className="ml-1 max-w-36 truncate rounded-full bg-[#f3efff] px-4 py-2.5 text-[13px] font-semibold text-[#6448ce] sm:ml-3"
              >
                <span className="sm:hidden">Profile</span>
                <span className="hidden sm:inline">{email}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-full px-3 py-2 text-[12px] font-semibold text-[#77747f] transition hover:bg-[#f5f3fa] hover:text-ink"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="ml-1 rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-accent sm:ml-3 sm:px-5"
            >
              Login <span className="hidden sm:inline">/ Profile</span>
            </Link>
          )}
        </nav>
        {authError && <p role="alert" className="absolute right-5 top-full mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 shadow-sm">{authError}</p>}
      </div>
    </header>
  );
}
