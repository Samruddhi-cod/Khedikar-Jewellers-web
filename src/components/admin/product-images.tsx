"use client";
import Image from "next/image";
import { api } from "@/lib/client";
import { ConfirmButton, useAct } from "./ui";

export function ProductImages({ productId, images }: { productId: string; images: { id: string; url: string; alt: string | null }[] }) {
  const { run, busy } = useAct();
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    await run(() => api(`/api/admin/products/${productId}/images`, "POST", fd), "Images uploaded");
  }
  return (
    <div className="card h-fit space-y-4 p-6">
      <h2 className="h-display text-xl">Photos</h2>
      <div className="grid grid-cols-3 gap-3">
        {images.map((im, i) => (
          <div key={im.id} className="space-y-1.5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-line bg-tissue">
              <Image src={im.url} alt={im.alt ?? ""} fill sizes="120px" className="object-cover" />
              {i === 0 && <span className="badge absolute left-1 top-1 bg-gold-500 text-velvet-950">Main</span>}
            </div>
            <ConfirmButton label="Remove" className="btn-ghost btn-sm w-full !text-bad" disabled={busy} confirm="Remove this photo?" onConfirm={() => run(() => api(`/api/admin/images/${im.id}`, "DELETE"), "Photo removed")} />
          </div>
        ))}
      </div>
      {images.length === 0 && <p className="text-sm text-muted">No photos yet.</p>}
      <label className="btn btn-primary w-full cursor-pointer">
        {busy ? "Uploading…" : "Upload photos"}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      </label>
      <p className="text-xs text-muted">JPG, PNG or WebP, up to 5 MB each, max 10 photos. The first photo is the main one.</p>
    </div>
  );
}
