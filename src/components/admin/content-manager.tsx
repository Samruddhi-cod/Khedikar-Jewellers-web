"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { ConfirmButton, ImageUploader, useAct } from "./ui";

type B = { id: string; kind: string; title: string; subtitle: string; imageUrl: string | null; linkUrl: string; sortOrder: number; isActive: boolean };
const KINDS: [string, string, string][] = [
  ["BANNER", "Homepage banner", "The first active banner replaces the homepage hero image/headline. Link = where “Shop now” goes."],
  ["PROMO", "Promotional cards", "Up to 3 cards shown below the categories on the homepage."],
  ["SHOWROOM", "Showroom photos", "Photographs shown on the Showroom page."],
  ["GALLERY", "Gallery images", "Extra images on the Showroom page gallery."],
];
const blank = (kind: string): B => ({ id: "", kind, title: "", subtitle: "", imageUrl: null, linkUrl: "", sortOrder: 0, isActive: true });

export function ContentManager({ blocks }: { blocks: B[] }) {
  const [edit, setEdit] = useState<B | null>(null);
  const { run, busy } = useAct();
  async function save() {
    if (!edit) return;
    const body = { kind: edit.kind, title: edit.title, subtitle: edit.subtitle, imageUrl: edit.imageUrl ?? "", linkUrl: edit.linkUrl, sortOrder: edit.sortOrder, isActive: edit.isActive };
    const ok = await run(() => (edit.id ? api(`/api/admin/content/${edit.id}`, "PUT", body) : api("/api/admin/content", "POST", body)), "Saved");
    if (ok) setEdit(null);
  }
  return (
    <div className="space-y-8">
      {edit && (
        <div className="card space-y-4 p-6">
          <h2 className="h-display text-xl">{edit.id ? "Edit" : "Add"} — {KINDS.find((k) => k[0] === edit.kind)?.[1]}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="bt">Title</label><input id="bt" className="field" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} maxLength={120} /></div>
            <div><label className="label" htmlFor="bl">Link (optional, e.g. /catalogue)</label><input id="bl" className="field" value={edit.linkUrl} onChange={(e) => setEdit({ ...edit, linkUrl: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="bs">Subtitle / text</label><input id="bs" className="field" value={edit.subtitle} onChange={(e) => setEdit({ ...edit, subtitle: e.target.value })} maxLength={300} /></div>
            <div><label className="label" htmlFor="bo">Sort order</label><input id="bo" type="number" className="field" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) })} /></div>
            <label className="flex items-center gap-2 pt-7 font-medium"><input type="checkbox" className="h-5 w-5 accent-velvet-700" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Visible on website</label>
          </div>
          <ImageUploader value={edit.imageUrl} onChange={(u) => setEdit({ ...edit, imageUrl: u })} />
          <div className="flex gap-2"><button className="btn btn-primary" disabled={busy} onClick={save}>Save</button><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </div>
      )}
      {KINDS.map(([kind, label, help]) => {
        const items = blocks.filter((b) => b.kind === kind);
        return (
          <section key={kind}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="h-display text-xl">{label}</h2><p className="text-sm text-muted">{help}</p></div>
              <button className="btn btn-primary btn-sm" onClick={() => setEdit(blank(kind))}>+ Add</button>
            </div>
            {items.length === 0 ? <div className="card p-5 text-sm text-muted">Nothing added yet.</div> : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((b) => (
                  <div key={b.id} className="card overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {b.imageUrl ? <img src={b.imageUrl} alt="" className="h-36 w-full object-cover" /> : <div className="grid h-36 place-items-center bg-tissue text-sm text-muted">No image</div>}
                    <div className="space-y-1 p-4">
                      <b className="text-velvet-800">{b.title || "(untitled)"}</b> {!b.isActive && <span className="badge bg-gray-200 text-gray-700">Hidden</span>}
                      <p className="text-sm text-muted">{b.subtitle}</p>
                      <div className="flex gap-2 pt-2">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEdit(b)}>Edit</button>
                        <ConfirmButton label="Delete" disabled={busy} confirm="Delete this item?" onConfirm={() => run(() => api(`/api/admin/content/${b.id}`, "DELETE"), "Deleted")} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
