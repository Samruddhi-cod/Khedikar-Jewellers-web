"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { formatDateTime } from "@/lib/dates";
import { Stars } from "../ui";
import { ConfirmButton, useAct } from "./ui";

type R = { id: string; rating: number; status: string; body: string; topic: string; itemBought: string | null; createdAt: string; author: string; replies: { id: string; body: string }[] };
const COLOR: Record<string, string> = { PENDING: "bg-amber-100 text-warn", APPROVED: "bg-green-100 text-ok", REJECTED: "bg-red-100 text-bad" };

export function ReviewRow({ r }: { r: R }) {
  const { run, busy } = useAct();
  const [reply, setReply] = useState("");
  const set = (status: string, msg: string) => run(() => api(`/api/admin/reviews/${r.id}`, "PATCH", { status }), msg);
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><b className="text-velvet-800">{r.author}</b> <span className="text-sm text-muted">· {formatDateTime(r.createdAt)} · {r.topic.toLowerCase()}{r.itemBought ? ` · ${r.itemBought}` : ""}</span></div>
        <div className="flex items-center gap-3"><Stars value={r.rating} /><span className={`badge ${COLOR[r.status]}`}>{r.status}</span></div>
      </div>
      <p className="mt-2 whitespace-pre-line">{r.body}</p>
      {r.replies.map((x) => (
        <div key={x.id} className="mt-3 flex items-start justify-between gap-3 rounded-xl bg-tissue p-3 text-sm"><span><b>Shop reply:</b> {x.body}</span>
          <ConfirmButton label="Delete" className="btn-ghost btn-sm !text-bad" confirm="Delete this reply?" onConfirm={() => run(() => api(`/api/admin/reviews/${x.id}/reply`, "DELETE"), "Reply deleted")} /></div>
      ))}
      <div className="mt-4 flex flex-wrap gap-2">
        {r.status !== "APPROVED" && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => set("APPROVED", "Review approved and published")}>Approve</button>}
        {r.status !== "REJECTED" && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => set("REJECTED", "Review rejected")}>Reject</button>}
        {r.status === "APPROVED" && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => set("PENDING", "Moved back to pending")}>Unpublish</button>}
        <ConfirmButton label="Remove" disabled={busy} confirm="Permanently remove this review?" onConfirm={() => run(() => api(`/api/admin/reviews/${r.id}`, "DELETE"), "Review removed")} />
      </div>
      <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (reply.trim().length < 2) return; await run(() => api(`/api/admin/reviews/${r.id}/reply`, "POST", { body: reply }), "Reply posted"); setReply(""); }}>
        <label className="sr-only" htmlFor={`rp-${r.id}`}>Reply</label>
        <input id={`rp-${r.id}`} className="field" placeholder="Write a public reply…" value={reply} onChange={(e) => setReply(e.target.value)} maxLength={800} />
        <button className="btn btn-ghost btn-sm" disabled={busy}>Reply</button>
      </form>
    </div>
  );
}
