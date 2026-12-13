"use client";
import { useRouter } from "next/navigation";
import { api, Input, Submit, useForm } from "../forms";

export function AdminLoginForm() {
  const router = useRouter();
  const f = useForm({ action: (v) => api("/api/admin/auth/login", "POST", v), onDone: () => { router.push("/admin"); router.refresh(); } });
  return (
    <form onSubmit={f.submit} className="space-y-4" noValidate>
      <Input label="Email" name="email" type="email" required autoComplete="username" />
      <Input label="Password" name="password" type="password" required autoComplete="current-password" />
      {f.error && <p className="err" role="alert">{f.error}</p>}
      <Submit busy={f.busy}>Sign in</Submit>
    </form>
  );
}
