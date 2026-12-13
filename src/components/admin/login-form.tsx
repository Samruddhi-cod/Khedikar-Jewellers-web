"use client";
import { useRouter } from "next/navigation";
import { api, Input, Submit, useForm } from "../forms";

/** Step 1 of admin sign-in. A correct password sends an emailed code and moves to the code page. */
export function AdminLoginForm() {
  const router = useRouter();
  const f = useForm({ action: (v) => api("/api/admin/auth/login", "POST", v), onDone: () => router.push("/admin/login/verify") });
  return (
    <form onSubmit={f.submit} className="space-y-4" noValidate>
      <Input label="Email" name="email" type="email" required autoComplete="username" />
      <Input label="Password" name="password" type="password" required autoComplete="current-password" />
      {f.error && <p className="err" role="alert">{f.error}</p>}
      <Submit busy={f.busy}>Continue</Submit>
      <p className="text-xs text-muted">We&apos;ll email a 6-digit code to the admin address to finish signing in.</p>
    </form>
  );
}
