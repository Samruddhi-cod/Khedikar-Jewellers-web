"use client";
import Image from "next/image";
import { useState } from "react";
import { useStore } from "./store";
import { IconHeart, IconWhatsApp } from "./icons";
import { productWhatsAppText, whatsappLink } from "@/lib/whatsapp";
import { inr } from "@/lib/pricing";
import { EnquiryForm } from "./enquiry-form";

export function Gallery({ images, name }: { images: { id: string; url: string; alt: string | null }[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="grid aspect-[4/5] place-items-center rounded-2xl bg-tissue text-muted">No photo yet</div>;
  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-tissue shadow-soft">
        <Image src={images[i].url} alt={images[i].alt ?? name} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {images.map((im, n) => (
            <button key={im.id} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} aria-current={n === i}
              className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${n === i ? "border-gold-500" : "border-transparent opacity-70"}`}>
              <Image src={im.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type PP = { id: string; name: string; sku: string; slug: string; inStock: boolean; estimate: number | null };

export function ProductActions({ product }: { product: PP }) {
  const { wishlist, toggleWishlist, addToCart, whatsapp, siteUrl } = useStore();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [enq, setEnq] = useState(false);
  const liked = wishlist.includes(product.id);
  const wa = whatsappLink(whatsapp, productWhatsAppText(product, siteUrl, product.slug, product.estimate ? `Listed estimate: ${inr(product.estimate)}` : undefined));

  return (
    <div className="mt-6 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-full border border-line bg-white" role="group" aria-label="Quantity">
          <button className="h-11 w-11 text-xl" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
          <span className="w-8 text-center font-semibold" aria-live="polite">{qty}</span>
          <button className="h-11 w-11 text-xl" onClick={() => setQty(Math.min(10, qty + 1))} aria-label="Increase quantity">+</button>
        </div>
        <button className="btn btn-primary flex-1" disabled={busy || !product.inStock}
          onClick={async () => { setBusy(true); await addToCart(product.id, qty); setBusy(false); }}>
          {product.inStock ? "Add to cart" : "Out of stock"}
        </button>
        <button className={`btn btn-ghost ${liked ? "!border-bad !text-bad" : ""}`} aria-pressed={liked} onClick={() => toggleWishlist(product.id)}>
          <IconHeart fill={liked ? "currentColor" : "none"} /> {liked ? "Saved" : "Wishlist"}
        </button>
      </div>
      <div className="flex flex-wrap gap-3">
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><IconWhatsApp width={18} height={18} /> Enquire on WhatsApp</a>}
        <button className="btn btn-gold" onClick={() => setEnq(!enq)} aria-expanded={enq}>Request quotation / enquiry</button>
      </div>
      {enq && (
        <div className="card p-5">
          <EnquiryForm productId={product.id} type="PRODUCT" defaultMessage={`I would like a quotation for ${product.name} (SKU ${product.sku}). Please share the weight, purity and final price.`} />
        </div>
      )}
    </div>
  );
}
