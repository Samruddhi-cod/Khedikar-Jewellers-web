"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/client";
import { Input, Submit } from "../forms";
import { useToast } from "../toast";
import { RATE_KEYS, RATE_LABELS } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";
import { Notice } from "../ui";

export function RatesForm({ current, fresh, updatedAt }: { current: Record<string, number>; fresh: boolean; updatedAt: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  /** True when the server flagged unusual rates and is waiting for the admin to confirm. */
  const [needsConfirm, setNeedsConfirm] = useState(false);

  async function save(confirmWarnings: boolean) {
    const form = formRef.current;
    if (!form) return;
    const values = { ...Object.fromEntries(new FormData(form)), confirmWarnings };
    setBusy(true); setError(null);
    try {
      await api("/api/admin/rates", "POST", values);
      setFields({}); setNeedsConfirm(false);
      toast.success("Rates saved and live on the website");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFields(err.fields);
        setError(err.message);
        setNeedsConfirm(err.status === 409);
        if (err.status !== 409) toast.error(err.message);
      } else {
        setError("Network problem. Please try again.");
        toast.error("Network problem. Please try again.");
      }
    } finally { setBusy(false); }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void save(false);
  }

  /** Editing any box after a warning means the admin is correcting it — go back to a normal save. */
  function onEdit() {
    if (needsConfirm) { setNeedsConfirm(false); setError(null); }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} onInput={onEdit} className="card h-fit space-y-4 p-6" noValidate>
      <h2 className="h-display text-xl">Enter today&apos;s rates</h2>
      {updatedAt && (fresh ? <Notice kind="ok">Rates were updated today ({formatDateTime(updatedAt)}).</Notice> : <Notice>Rates were last entered {formatDateTime(updatedAt)}. Customers are being told to confirm with the shop.</Notice>)}
      {RATE_KEYS.map((k) => (
        <Input key={k} label={`${RATE_LABELS[k].en} (₹ ${RATE_LABELS[k].unit})`} name={k} inputMode="decimal" defaultValue={current[k] ?? ""} error={fields[k]} />
      ))}
      <Input label="Note for customers (optional)" name="note" maxLength={120} placeholder="e.g. Rate may change after 2 pm" error={fields.note} />

      {needsConfirm ? (
        <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4" role="alert">
          <p className="font-semibold text-amber-900">Some rates look unusual — see the notes under each box.</p>
          <p className="text-sm text-amber-900">Correct them and press <b>Save rates</b>, or, if they really are today&apos;s rates, save them as entered.</p>
          <div className="flex flex-wrap gap-3">
            <Submit busy={busy}>Save rates</Submit>
            <button type="button" className="btn btn-ghost border border-amber-400" disabled={busy} onClick={() => void save(true)}>
              These are correct — save anyway
            </button>
          </div>
        </div>
      ) : (
        <>
          {error && Object.keys(fields).length === 0 && <p className="err">{error}</p>}
          <Submit busy={busy}>Save rates</Submit>
        </>
      )}
      <p className="text-xs text-muted">Gold is per 10 g, silver per kg. Leave a field empty to keep that metal&apos;s rate unchanged. Every save is recorded in the history.</p>
    </form>
  );
}
