"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProductDTO } from "@/lib/server/products";
import { api, Field, Input, Submit, Textarea, useForm } from "../forms";
import { inr } from "@/lib/pricing";

export function ProductForm({ categories, product }: { categories: { id: string; name: string }[]; product?: ProductDTO }) {
  const router = useRouter();
  const [metal, setMetal] = useState(product?.metalType ?? "GOLD");
  const [mkType, setMkType] = useState(product?.makingChargeType ?? "PERCENT");
  const f = useForm<{ id?: string }>({
    action: (v) => {
      const body = {
        name: v.name, nameMr: v.nameMr, sku: v.sku, description: v.description, categoryId: v.categoryId,
        metalType: v.metalType, purityKarat: v.metalType === "GOLD" ? v.purityKarat : "", purityLabel: v.purityLabel,
        weightGrams: v.weightGrams, makingChargeType: v.makingChargeType, makingCharge: v.makingCharge, fixedPrice: v.fixedPrice,
        stockQuantity: v.stockQuantity, inStock: v.inStock === "on", isFeatured: v.isFeatured === "on", isActive: v.isActive === "on",
      };
      return product ? api(`/api/admin/products/${product.id}`, "PUT", body) : api<{ id: string }>("/api/admin/products", "POST", body);
    },
    onDone: (r) => { if (!product && r?.id) router.push(`/admin/products/${r.id}`); else router.refresh(); },
    success: product ? "Product saved" : "Product created — now add photos",
  });

  return (
    <form onSubmit={f.submit} className="card space-y-5 p-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Product name" name="name" defaultValue={product?.name} required error={f.fields.name} />
        <Input label="Name in Marathi (optional)" name="nameMr" defaultValue={product?.nameMr ?? ""} error={f.fields.nameMr} />
        <Input label="SKU" name="sku" defaultValue={product?.sku} required error={f.fields.sku} help="Unique code, e.g. KJ-NK-0012" />
        <Field label="Category" name="categoryId" error={f.fields.categoryId}>
          <select id="categoryId" name="categoryId" className="field" defaultValue={product?.category.id ?? ""} required>
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
      </div>
      <Textarea label="Description" name="description" defaultValue={product?.description} required error={f.fields.description} />

      <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-3">
        <legend className="px-2 text-sm font-semibold text-velvet-800">Metal & pricing</legend>
        <Field label="Metal type" name="metalType">
          <select id="metalType" name="metalType" className="field" value={metal} onChange={(e) => setMetal(e.target.value as typeof metal)}>
            <option value="GOLD">Gold</option><option value="SILVER">Silver</option><option value="OTHER">Other</option>
          </select>
        </Field>
        {metal === "GOLD" ? (
          <Field label="Gold purity" name="purityKarat" error={f.fields.purityKarat}>
            <select id="purityKarat" name="purityKarat" className="field" defaultValue={product?.purityKarat ?? ""}>
              <option value="">— not set —</option><option value="24">24K</option><option value="22">22K</option><option value="20">20K</option><option value="18">18K</option>
            </select>
          </Field>
        ) : (
          <Input label="Purity label (optional)" name="purityLabel" defaultValue={product?.purityLabel ?? ""} placeholder="e.g. 925 sterling" error={f.fields.purityLabel} />
        )}
        <Input label="Net weight (grams)" name="weightGrams" inputMode="decimal" defaultValue={product?.weightGrams ?? ""} error={f.fields.weightGrams} help="Leave empty = price on request" />
        <Field label="Making charge type" name="makingChargeType">
          <select id="makingChargeType" name="makingChargeType" className="field" value={mkType} onChange={(e) => setMkType(e.target.value as typeof mkType)}>
            <option value="PERCENT">Percent of metal value</option><option value="FLAT">Flat amount (₹)</option>
          </select>
        </Field>
        <Input label={mkType === "PERCENT" ? "Making charge (%)" : "Making charge (₹)"} name="makingCharge" inputMode="decimal" defaultValue={product?.makingCharge ?? ""} error={f.fields.makingCharge} help="Leave empty = price on request" />
        <Input label="Fixed price override (₹, optional)" name="fixedPrice" inputMode="decimal" defaultValue={product?.fixedPrice ?? ""} error={f.fields.fixedPrice} help="Use for items not priced by weight. Overrides the formula." />
        {metal !== "GOLD" && <input type="hidden" name="purityKarat" value="" />}
        {metal === "GOLD" && <input type="hidden" name="purityLabel" value="" />}
      </fieldset>
      {product && (
        <p className="rounded-xl bg-tissue px-4 py-2 text-sm text-velvet-800">
          Current website price: <b>{product.price.status === "priced" ? inr(product.price.total) : "price on request"}</b> (calculated from today&apos;s rate; saves update it instantly).
        </p>
      )}

      <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
        <legend className="px-2 text-sm font-semibold text-velvet-800">Availability</legend>
        <Input label="Stock quantity" name="stockQuantity" type="number" min={0} defaultValue={product?.stockQuantity ?? 1} error={f.fields.stockQuantity} />
        <div className="space-y-2 pt-1">
          <Check name="inStock" label="Available (in stock)" def={product?.inStock ?? true} />
          <Check name="isFeatured" label="Featured on homepage" def={product?.isFeatured ?? false} />
          <Check name="isActive" label="Visible on website" def={product?.isActive ?? true} />
        </div>
      </fieldset>

      {f.error && Object.keys(f.fields).length === 0 && <p className="err">{f.error}</p>}
      <Submit busy={f.busy}>{product ? "Save changes" : "Create product"}</Submit>
    </form>
  );
}

function Check({ name, label, def }: { name: string; label: string; def: boolean }) {
  return <label className="flex items-center gap-2 font-medium"><input type="checkbox" name={name} defaultChecked={def} className="h-5 w-5 accent-velvet-700" />{label}</label>;
}
