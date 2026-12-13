"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiClientError } from "@/lib/client";
import { useToast } from "../toast";

/** Runs an admin mutation: toast on success/failure, then refreshes the server-rendered data. */
export function useAct() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function run<T>(fn: () => Promise<T>, success?: string): Promise<T | undefined> {
    setBusy(true);
    try {
      const r = await fn();
      if (success) toast.success(success);
      router.refresh();
      return r;
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }
  return { run, busy };
}

export function AdminTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="h-display text-3xl">{title}</h1>{sub && <p className="text-muted">{sub}</p>}</div>
      {children}
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="card p-10 text-center text-muted">{text}</div>;
}

export function ConfirmButton({ label, confirm, onConfirm, className = "btn-danger btn-sm", disabled }: { label: string; confirm: string; onConfirm: () => void; className?: string; disabled?: boolean }) {
  return <button disabled={disabled} className={`btn ${className}`} onClick={() => { if (window.confirm(confirm)) onConfirm(); }}>{label}</button>;
}

export function ImageUploader({ value, onChange, label = "Image" }: { value: string | null; onChange: (url: string | null) => void; label?: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", f);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Upload failed");
      onChange(d.url);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        {value && /* eslint-disable-next-line @next/next/no-img-element */ <img src={value} alt="" className="h-16 w-16 rounded-lg border border-line object-cover" />}
        <label className="btn btn-ghost btn-sm cursor-pointer">
          {busy ? "Uploading…" : value ? "Replace" : "Upload (JPG/PNG/WebP, ≤5 MB)"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {value && <button type="button" className="text-sm font-semibold text-bad" onClick={() => onChange(null)}>Remove</button>}
      </div>
    </div>
  );
}
