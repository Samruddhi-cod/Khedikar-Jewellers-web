"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { formatDateTime } from "@/lib/dates";
import { useAct } from "./ui";

type E = { id: string; type: string; status: string; createdAt: string; name: string; phone: string; email: string | null; message: string; product: string | null; registered: string | null; adminNote: string; lines: string[]; wa: string | null };

export function EnquiryRow({ e }: { e: E }) {
  const [status, setStatus] = useState(e.status);
  const [note, setNote] = useState(e.adminNote);
  const { run, busy } = useAct();
  return (
    <div className={`card p-5 ${e.status === "NEW" ? "border-gold-500" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><span className="badge mr-2 bg-tissue text-velvet-800">{e.type}</span><b className="text-velvet-800">{e.name}</b> <span className="text-sm text-muted">· {formatDateTime(e.createdAt)}</span></div>
        <div className="flex gap-3 text-sm font-semibold"><a href={`tel:${e.phone}`} className="text-velvet-700 underline">{e.phone}</a>{e.wa && <a href={e.wa} target="_blank" rel="noopener noreferrer" className="text-ok underline">WhatsApp</a>}</div>
      </div>
      {e.email && <p className="text-sm text-muted">{e.email}</p>}
      {e.registered && <p className="text-sm text-muted">Registered customer: {e.registered}</p>}
      {e.product && <p className="mt-1 text-sm"><b>Product:</b> {e.product}</p>}
      <p className="mt-2 whitespace-pre-line">{e.message}</p>
      {e.lines.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{e.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor={`es-${e.id}`}>Status</label>
          <select id={`es-${e.id}`} className="field !w-44" value={status} onChange={(x) => setStatus(x.target.value)}>
            {["NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select></div>
        <div className="min-w-48 flex-1"><label className="label" htmlFor={`en-${e.id}`}>Internal note</label><input id={`en-${e.id}`} className="field" value={note} onChange={(x) => setNote(x.target.value)} maxLength={1000} /></div>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => api(`/api/admin/enquiries/${e.id}`, "PATCH", { status, adminNote: note }), "Enquiry updated")}>Save</button>
      </div>
    </div>
  );
}
