"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { ConfirmButton, ImageUploader, useAct } from "./ui";

type Cat = { id: string; name: string; nameMr: string; description: string; imageUrl: string | null; sortOrder: number; isActive: boolean; count: number };
const blank: Cat = { id: "", name: "", nameMr: "", description: "", imageUrl: null, sortOrder: 0, isActive: true, count: 0 };

export function CategoryManager({ cats }: { cats: Cat[] }) {
  const [edit, setEdit] = useState<Cat | null>(null);
  const { run, busy } = useAct();

  async function save() {
    if (!edit) return;
    const body = { name: edit.name, nameMr: edit.nameMr, description: edit.description, imageUrl: edit.imageUrl ?? "", sortOrder: edit.sortOrder, isActive: edit.isActive };
    const ok = await run(() => (edit.id ? api(`/api/admin/categories/${edit.id}`, "PUT", body) : api("/api/admin/categories", "POST", body)), "Category saved");
    if (ok) setEdit(null);
  }

  return (
    <div className="space-y-5">
      <button className="btn btn-primary" onClick={() => setEdit({ ...blank, sortOrder: cats.length })}>+ Add category</button>
      {edit && (
        <div className="card space-y-4 p-6">
          <h2 className="h-display text-xl">{edit.id ? "Edit category" : "New category"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="field" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="cm">Marathi name</label><input id="cm" className="field" value={edit.nameMr} onChange={(e) => setEdit({ ...edit, nameMr: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="cd">Description</label><input id="cd" className="field" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div><label className="label" htmlFor="cs">Sort order</label><input id="cs" type="number" className="field" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) })} /></div>
            <label className="flex items-center gap-2 pt-7 font-medium"><input type="checkbox" className="h-5 w-5 accent-velvet-700" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Visible on website</label>
          </div>
          <ImageUploader label="Category image (optional — otherwise a product photo is used)" value={edit.imageUrl} onChange={(u) => setEdit({ ...edit, imageUrl: u })} />
          <div className="flex gap-2"><button className="btn btn-primary" disabled={busy} onClick={save}>Save</button><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="admin-table w-full min-w-[560px]">
          <thead><tr><th>Order</th><th>Name</th><th>Products</th><th>Status</th><th /></tr></thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c.id}>
                <td>{c.sortOrder}</td>
                <td><b className="text-velvet-800">{c.name}</b><br /><span className="text-muted">{c.nameMr}</span></td>
                <td>{c.count}</td>
                <td><span className={`badge ${c.isActive ? "bg-green-100 text-ok" : "bg-gray-200 text-gray-700"}`}>{c.isActive ? "Visible" : "Hidden"}</span></td>
                <td className="whitespace-nowrap text-right">
                  <button className="btn btn-ghost btn-sm mr-2" onClick={() => setEdit(c)}>Edit</button>
                  <ConfirmButton label="Delete" disabled={busy} confirm={`Delete category "${c.name}"?`} onConfirm={() => run(() => api(`/api/admin/categories/${c.id}`, "DELETE"), "Category deleted")} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
