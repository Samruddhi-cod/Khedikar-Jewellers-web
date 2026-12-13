"use client";
import { useRouter } from "next/navigation";
import { api, Input, Submit, useForm } from "../forms";
import { RATE_KEYS, RATE_LABELS } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";
import { Notice } from "../ui";

export function RatesForm({ current, fresh, updatedAt }: { current: Record<string, number>; fresh: boolean; updatedAt: string | null }) {
  const router = useRouter();
  const f = useForm({ action: (v) => api("/api/admin/rates", "POST", v), onDone: () => router.refresh(), success: "Rates saved and live on the website" });
  return (
    <form onSubmit={f.submit} className="card h-fit space-y-4 p-6" noValidate>
      <h2 className="h-display text-xl">Enter today&apos;s rates</h2>
      {updatedAt && (fresh ? <Notice kind="ok">Rates were updated today ({formatDateTime(updatedAt)}).</Notice> : <Notice>Rates were last entered {formatDateTime(updatedAt)}. Customers are being told to confirm with the shop.</Notice>)}
      {RATE_KEYS.map((k) => (
        <Input key={k} label={`${RATE_LABELS[k].en} (₹ ${RATE_LABELS[k].unit})`} name={k} inputMode="decimal" defaultValue={current[k] ?? ""} error={f.fields[k]} />
      ))}
      <Input label="Note for customers (optional)" name="note" maxLength={120} placeholder="e.g. Rate may change after 2 pm" error={f.fields.note} />
      {f.error && Object.keys(f.fields).length === 0 && <p className="err">{f.error}</p>}
      <Submit busy={f.busy}>Save rates</Submit>
      <p className="text-xs text-muted">Leave a field empty to keep that metal&apos;s rate unchanged. Every save is recorded in the history.</p>
    </form>
  );
}
