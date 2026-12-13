"use client";
import { api } from "@/lib/client";
import { formatDateTime } from "@/lib/dates";
import { ConfirmButton, useAct } from "./ui";

type M = { id: string; name: string; phone: string | null; email: string | null; message: string; isRead: boolean; createdAt: string };

export function MessageRow({ m }: { m: M }) {
  const { run, busy } = useAct();
  return (
    <div className={`card p-5 ${m.isRead ? "" : "border-gold-500"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><b className="text-velvet-800">{m.name}</b> {!m.isRead && <span className="badge bg-gold-500 text-velvet-950">New</span>} <span className="text-sm text-muted">· {formatDateTime(m.createdAt)}</span></div>
        <div className="flex gap-3 text-sm font-semibold">
          {m.phone && <a href={`tel:${m.phone}`} className="text-velvet-700 underline">{m.phone}</a>}
          {m.email && <a href={`mailto:${m.email}`} className="text-velvet-700 underline">{m.email}</a>}
        </div>
      </div>
      <p className="mt-2 whitespace-pre-line">{m.message}</p>
      <div className="mt-3 flex gap-2">
        <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => api(`/api/admin/messages/${m.id}`, "PATCH", { isRead: !m.isRead }))}>{m.isRead ? "Mark unread" : "Mark read"}</button>
        <ConfirmButton label="Delete" disabled={busy} confirm="Delete this message?" onConfirm={() => run(() => api(`/api/admin/messages/${m.id}`, "DELETE"), "Deleted")} />
      </div>
    </div>
  );
}
