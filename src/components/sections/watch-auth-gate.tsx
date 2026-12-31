"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, type User } from "firebase/auth";
import { getAuthInstance } from "@/lib/firebase";

export function WatchAuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const auth = getAuthInstance();
    if (!auth) {
      setChecking(false);
      return;
    }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setChecking(false);
    });
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const auth = getAuthInstance();
    if (!auth) {
      setError("Sign-in is not configured yet.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError("Could not sign in. Check the email and password.");
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <section className="fixed inset-0 z-[90] grid place-items-center bg-[#17131f] bg-cover bg-center px-4" style={{ backgroundImage: "url(https://pub-ec215c62cdcd4adab55bb1f5a972d743.r2.dev/login/login-bg.jpg)" }}>
        <div className="absolute inset-0 bg-black/35" />
        <p className="relative rounded-full bg-black/35 px-5 py-2 text-sm text-amber-50 backdrop-blur">Loading…</p>
      </section>
    );
  }

  if (user) return <>{children}</>;

  return (
    <section className="fixed inset-0 z-[90] overflow-y-auto bg-[#17131f] bg-cover bg-center" style={{ backgroundImage: "url(https://pub-ec215c62cdcd4adab55bb1f5a972d743.r2.dev/login/login-bg.jpg)" }}>
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/45" />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md items-center px-4 py-8 sm:px-6">
        <div className="w-full rounded-[2rem] border border-white/25 bg-[#211a2d]/72 px-6 py-8 text-center shadow-2xl shadow-black/50 backdrop-blur-md sm:px-9 sm:py-10">
          <p className="text-[11px] uppercase tracking-[0.35em] text-amber-100/80">two story</p>
          <div className="mx-auto mt-4 h-px w-16 bg-amber-200/50" />
          <h1 className="mt-5 font-serif text-4xl leading-tight text-amber-50">Hi, it is us</h1>
          <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-amber-50/80">Only Misha and Nicol here. Come in.</p>
          <form onSubmit={onSubmit} className="mt-8 space-y-4 text-left">
            <label className="block">
              <span className="mb-2 block text-xs uppercase tracking-[0.18em] text-amber-100/75">Email</span>
              <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" className="w-full rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-base text-white outline-none transition placeholder:text-white/45 focus:border-amber-200/80 focus:bg-white/15 focus:ring-2 focus:ring-amber-200/25" />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs uppercase tracking-[0.18em] text-amber-100/75">Password</span>
              <input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" className="w-full rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-base text-white outline-none transition placeholder:text-white/45 focus:border-amber-200/80 focus:bg-white/15 focus:ring-2 focus:ring-amber-200/25" />
            </label>
            {error ? <p role="alert" className="rounded-2xl border border-red-200/30 bg-red-950/45 px-4 py-3 text-center text-sm text-red-100">{error}</p> : null}
            <button type="submit" disabled={busy} className="w-full rounded-full bg-amber-100 px-5 py-3.5 text-sm font-semibold text-[#2b2118] shadow-lg shadow-black/25 transition hover:bg-white disabled:cursor-wait disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="mt-6 text-xs text-amber-50/60">Our little corner of the world</p>
        </div>
      </div>
    </section>
  );
}
