"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>("login");
  const [errorMessage, setErrorMessage] = useState(() =>
    searchParams.get("authError") === "confirmation"
      ? "We couldn’t confirm your email. Please try signing in or request a new confirmation email."
      : "",
  );
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const supabaseConfigured = isSupabaseConfigured();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const formData = new FormData(event.currentTarget);
    const emailValue = formData.get("email");
    const passwordValue = formData.get("password");
    if (typeof emailValue !== "string" || typeof passwordValue !== "string") {
      setErrorMessage("Enter a valid email address and password.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setErrorMessage("Supabase isn’t configured. Add your project URL and publishable key to .env.local, then restart the app.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailValue.trim(),
          password: passwordValue,
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        router.replace("/");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: emailValue.trim(),
        password: passwordValue,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.session) {
        router.replace("/");
        router.refresh();
        return;
      }

      setSuccessMessage("Account created. Check your inbox to confirm your email, then sign in.");
      setMode("login");
    } catch (error) {
      console.error("Supabase authentication request failed.", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Authentication failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-76px)] items-center justify-center px-5 py-16">
      <section className="w-full max-w-md rounded-3xl border border-[#ece9f1] bg-white p-8 shadow-card sm:p-10">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3efff] text-xl text-accent">✦</span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {mode === "login" ? "Welcome back" : "Get started"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-ink">
            {mode === "login" ? "Sign in to Captionly" : "Create your account"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            {mode === "login"
              ? "Sign in to see your remaining free caption credits."
              : "Create an account and start with 15 free credits."}
          </p>
        </div>

        {!supabaseConfigured && (
          <p role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
            Supabase isn’t configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>, then restart the app.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#363340]">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#e7e4ec] px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-[#aaa6b1] focus:border-[#a994f5] focus:ring-4 focus:ring-[#f0ecff]"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[#363340]">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={6}
              required
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-[#e7e4ec] px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-[#aaa6b1] focus:border-[#a994f5] focus:ring-4 focus:ring-[#f0ecff]"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm leading-5 text-red-700">
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm leading-5 text-green-700">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full justify-center rounded-xl bg-[#7357e8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#6245d7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {mode === "login" ? "New to Captionly?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className="font-semibold text-accent hover:underline"
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
        <Link href="/" className="mt-5 block text-center text-xs text-[#918d99] transition hover:text-ink">
          Back to Captionly
        </Link>
      </section>
    </main>
  );
}
