"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, Input, Submit, useForm } from "./forms";
import { safeNext } from "@/lib/safe-next";


export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const f = useForm({
    action: (v) => api(`/api/auth/${mode}`, "POST", v),
    onDone: () => { router.push(safeNext(next, "/account")); router.refresh(); },
    success: mode === "login" ? "Welcome back" : "Account created — welcome!",
  });
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <form onSubmit={f.submit} className="space-y-4" noValidate>
      {mode === "register" && <Input label="Full name" name="name" required autoComplete="name" error={f.fields.name} />}
      <Input label="Email" name="email" type="email" required autoComplete="email" error={f.fields.email} />
      {mode === "register" && <Input label="Phone (optional)" name="phone" type="tel" autoComplete="tel" error={f.fields.phone} />}
      <Input label="Password" name="password" type="password" required autoComplete={mode === "login" ? "current-password" : "new-password"} error={f.fields.password}
        help={mode === "register" ? "At least 8 characters, with a letter and a number." : undefined} />
      {f.error && Object.keys(f.fields).length === 0 && <p className="err" role="alert">{f.error}</p>}
      <Submit busy={f.busy}>{mode === "login" ? "Log in" : "Create account"}</Submit>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? <>New here? <Link href={`/register${q}`} className="font-semibold text-velvet-700 underline">Create an account</Link></> : <>Already registered? <Link href={`/login${q}`} className="font-semibold text-velvet-700 underline">Log in</Link></>}
      </p>
    </form>
  );
}
