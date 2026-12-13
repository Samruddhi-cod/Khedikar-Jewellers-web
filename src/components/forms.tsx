"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { api, ApiClientError } from "@/lib/client";
import { useToast } from "./toast";

/** Generic form state: collects values from FormData, posts JSON, maps server field errors back onto inputs. */
export function useForm<T = unknown>(opts: {
  action: (values: Record<string, FormDataEntryValue>) => Promise<T>;
  onDone?: (r: T) => void;
  success?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true); setError(null); setFields({});
    try {
      const r = await opts.action(values);
      if (opts.success) toast.success(opts.success);
      opts.onDone?.(r);
    } catch (err) {
      if (err instanceof ApiClientError) { setFields(err.fields); setError(err.message); toast.error(err.message); }
      else { setError("Network problem. Please try again."); toast.error("Network problem. Please try again."); }
    } finally { setBusy(false); }
  }
  return { submit, busy, fields, error };
}

export function Field({ label, name, error, help, children }: { label: string; name: string; error?: string; help?: string; children?: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {children}
      {help && !error && <p className="help">{help}</p>}
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}

export function Input(p: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; error?: string; help?: string }) {
  const { label, error, help, ...rest } = p;
  return (
    <Field label={label} name={p.name} error={error} help={help}>
      <input id={p.name} className="field" aria-invalid={!!error} {...rest} />
    </Field>
  );
}

export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; name: string; error?: string; help?: string }) {
  const { label, error, help, ...rest } = p;
  return (
    <Field label={label} name={p.name} error={error} help={help}>
      <textarea id={p.name} className="field min-h-28" aria-invalid={!!error} {...rest} />
    </Field>
  );
}

export function Submit({ busy, children, className = "btn-primary" }: { busy: boolean; children: ReactNode; className?: string }) {
  return (
    <button className={`btn ${className}`} disabled={busy} type="submit">
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {busy ? "Please wait…" : children}
    </button>
  );
}

export { api };
