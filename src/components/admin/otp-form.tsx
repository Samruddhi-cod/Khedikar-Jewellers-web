"use client";
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/client";

const LEN = 6;

/** Six-box code entry with auto-advance, paste support, resend countdown and clear status messages. */
export function OtpForm({ resendIn, canResend, expiresInitially }: { resendIn: number; canResend: boolean; expiresInitially: number }) {
  const router = useRouter();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [busy, setBusy] = useState<"verify" | "resend" | "back" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  /** Set when the sign-in can't continue (too many tries / session ended) — only "back to login" makes sense. */
  const [ended, setEnded] = useState(false);
  const [cooldown, setCooldown] = useState(resendIn);
  const [resendAllowed, setResendAllowed] = useState(canResend);
  const [expiresIn, setExpiresIn] = useState(expiresInitially);

  // Put the cursor in the first empty box on load and whenever a check/resend finishes
  // (the boxes are disabled while busy, which drops focus).
  useEffect(() => {
    if (busy || success || ended) return;
    const i = digits.findIndex((d) => !d);
    boxes.current[i === -1 ? LEN - 1 : i]?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, success, ended]);
  useEffect(() => {
    const t = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
      setExpiresIn((e) => (e > 0 ? e - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const code = digits.join("");
  const locked = busy !== null || success || ended;

  function put(i: number, value: string) {
    const d = value.replace(/\D/g, "");
    if (!d) return;
    // Typing several digits at once (e.g. SMS/email autofill) fills forward.
    const next = [...digits];
    let j = i;
    for (const ch of d) {
      if (j >= LEN) break;
      next[j++] = ch;
    }
    setDigits(next);
    setError(null);
    boxes.current[Math.min(j, LEN - 1)]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  }

  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) next[i] = "";
      else if (i > 0) { next[i - 1] = ""; boxes.current[i - 1]?.focus(); }
      setDigits(next);
    } else if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < LEN - 1) boxes.current[i + 1]?.focus();
    else if (e.key === "Enter" && code.length === LEN) void verify(code);
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const d = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LEN);
    if (!d) return;
    e.preventDefault();
    const next = Array(LEN).fill("").map((_, k) => d[k] ?? "");
    setDigits(next);
    setError(null);
    boxes.current[Math.min(d.length, LEN - 1)]?.focus();
    if (d.length === LEN) void verify(d);
  }

  async function verify(value: string) {
    if (value.length !== LEN || busy) return;
    setBusy("verify"); setError(null); setInfo(null);
    try {
      await api("/api/admin/auth/otp/verify", "POST", { code: value });
      setSuccess(true);
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Network problem. Please try again.";
      setError(msg);
      if (err instanceof ApiClientError && err.status === 401) setEnded(true);
      setDigits(Array(LEN).fill(""));
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    setBusy("resend"); setError(null); setInfo(null);
    try {
      const r = await api<{ resendIn: number }>("/api/admin/auth/otp/resend", "POST");
      setCooldown(r.resendIn);
      setExpiresIn(5 * 60);
      setDigits(Array(LEN).fill(""));
      setInfo("A new code has been sent. Earlier codes no longer work.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        if (err.status === 401 || err.status === 503) setEnded(true);
        if (err.status === 429 && /log in again/i.test(err.message)) setResendAllowed(false);
      } else setError("Network problem. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function backToLogin() {
    setBusy("back");
    try { await api("/api/admin/auth/logout", "POST"); } catch { /* still go back */ }
    router.replace("/admin/login");
    router.refresh();
  }

  const mm = Math.floor(expiresIn / 60), ss = String(expiresIn % 60).padStart(2, "0");

  return (
    <form onSubmit={(e) => { e.preventDefault(); void verify(code); }} className="space-y-5" noValidate>
      <fieldset disabled={locked}>
        <legend className="sr-only">6-digit sign-in code</legend>
        <div className="flex justify-between gap-2 sm:gap-3" onPaste={onPaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { boxes.current[i] = el; }}
              value={d}
              onChange={(e) => put(i, e.target.value)}
              onKeyDown={(e) => onKey(i, e)}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              pattern="\d*"
              maxLength={LEN}
              aria-label={`Digit ${i + 1}`}
              aria-invalid={!!error && !success}
              className={`h-14 w-full min-w-0 rounded-xl border-2 bg-white text-center font-mono text-2xl font-bold text-velvet-800 outline-none transition sm:h-16 sm:text-3xl ${
                success ? "border-ok" : error ? "border-bad/70" : d ? "border-gold-500" : "border-line"
              } focus:border-velvet-600 focus:ring-4 focus:ring-velvet-600/15 disabled:opacity-60`}
            />
          ))}
        </div>
      </fieldset>

      <p className={`text-center text-sm ${expiresIn > 0 ? "text-muted" : "font-semibold text-bad"}`} aria-live="polite">
        {success ? "" : expiresIn > 0 ? <>Code expires in <b>{mm}:{ss}</b></> : "This code has expired — request a new one."}
      </p>

      <div aria-live="assertive" className="min-h-6">
        {success && <p className="rounded-lg bg-ok/10 px-3 py-2 text-sm font-semibold text-ok">Verified — opening the admin panel…</p>}
        {error && <p className="err rounded-lg bg-bad/5 px-3 py-2" role="alert">{error}</p>}
        {info && !error && <p className="rounded-lg bg-tissue px-3 py-2 text-sm text-velvet-800">{info}</p>}
      </div>

      {!ended && (
        <button type="submit" className="btn btn-primary w-full" disabled={locked || code.length !== LEN}>
          {busy === "verify" && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
          {busy === "verify" ? "Verifying…" : success ? "Verified" : "Verify code"}
        </button>
      )}

      <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-line pt-4 text-sm sm:flex-row">
        <button type="button" onClick={backToLogin} disabled={busy !== null || success} className="font-semibold text-velvet-700 hover:underline disabled:opacity-50">
          ← Back to login
        </button>
        {!ended && resendAllowed && (
          <button
            type="button"
            onClick={resend}
            disabled={locked || cooldown > 0}
            className="inline-flex items-center gap-2 font-semibold text-velvet-700 hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
          >
            {busy === "resend" && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
            {busy === "resend" ? "Sending…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        )}
      </div>
      <p className="text-center text-xs text-muted">Didn&apos;t get it? Check spam/promotions. The code works once and only in this browser.</p>
    </form>
  );
}
