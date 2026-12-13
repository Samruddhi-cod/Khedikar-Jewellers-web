"use client";
import { useRouter } from "next/navigation";
import { api, Input, Submit, Textarea, useForm } from "./forms";
import { useToast } from "./toast";

type Profile = { name: string; phone: string; address: string; city: string; pincode: string };

export function AccountForms({ profile }: { profile: Profile }) {
  const router = useRouter();
  const p = useForm({ action: (v) => api("/api/me", "PUT", v), onDone: () => router.refresh(), success: "Profile saved" });
  const pw = useForm({ action: (v) => api("/api/me/password", "PUT", { current: v.current, next: v.next }), success: "Password changed" });
  return (
    <>
      <form onSubmit={p.submit} className="card space-y-4 p-6" noValidate>
        <h2 className="h-display text-xl">My profile</h2>
        <Input label="Full name" name="name" defaultValue={profile.name} required error={p.fields.name} />
        <Input label="Phone" name="phone" type="tel" defaultValue={profile.phone} error={p.fields.phone} />
        <Textarea label="Address" name="address" defaultValue={profile.address} error={p.fields.address} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="City" name="city" defaultValue={profile.city} error={p.fields.city} />
          <Input label="Pincode" name="pincode" inputMode="numeric" defaultValue={profile.pincode} error={p.fields.pincode} />
        </div>
        <Submit busy={p.busy}>Save profile</Submit>
      </form>
      <form onSubmit={(e) => { pw.submit(e); }} className="card space-y-4 p-6" noValidate>
        <h2 className="h-display text-xl">Change password</h2>
        <Input label="Current password" name="current" type="password" autoComplete="current-password" required error={pw.fields.current} />
        <Input label="New password" name="next" type="password" autoComplete="new-password" required error={pw.fields.next} help="At least 8 characters, with a letter and a number." />
        <Submit busy={pw.busy} className="btn-ghost">Update password</Submit>
      </form>
    </>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const toast = useToast();
  return (
    <button className="btn btn-ghost w-full" onClick={async () => { await api("/api/auth/logout", "POST"); toast.success("Logged out"); router.push("/"); router.refresh(); }}>Log out</button>
  );
}
