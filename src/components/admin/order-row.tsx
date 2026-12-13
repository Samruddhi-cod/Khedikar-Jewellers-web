"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { formatDateTime } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { useAct } from "./ui";

type O = { id: string; orderNumber: string; status: string; total: number; createdAt: string; paid: boolean; adminNote: string; customer: string; ship: string; customerNote: string | null; items: string[] };
const STATUSES = ["PENDING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "READY", "COMPLETED", "CANCELLED", "PAYMENT_FAILED"];

export function OrderRow({ o }: { o: O }) {
  const [status, setStatus] = useState(o.status);
  const [note, setNote] = useState(o.adminNote);
  const { run, busy } = useAct();
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><b className="text-velvet-800">{o.orderNumber}</b> <span className="text-sm text-muted">· {formatDateTime(o.createdAt)} · {o.paid ? "payment verified" : "not paid"}</span></div>
        <b className="text-lg">{inr(o.total)}</b>
      </div>
      <p className="mt-2 text-sm"><b>Customer:</b> {o.customer}</p>
      <p className="text-sm"><b>Ship to:</b> {o.ship}</p>
      {o.customerNote && <p className="text-sm"><b>Customer note:</b> {o.customerNote}</p>}
      <ul className="mt-2 list-disc pl-5 text-sm">{o.items.map((i, n) => <li key={n}>{i}</li>)}</ul>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor={`s-${o.id}`}>Status</label>
          <select id={`s-${o.id}`} className="field !w-48" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></div>
        <div className="min-w-48 flex-1"><label className="label" htmlFor={`n-${o.id}`}>Internal note</label><input id={`n-${o.id}`} className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></div>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => api(`/api/admin/orders/${o.id}`, "PATCH", { status, adminNote: note }), "Order updated")}>Update</button>
      </div>
    </div>
  );
}
