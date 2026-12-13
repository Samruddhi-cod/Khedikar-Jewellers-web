"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ProductDTO } from "@/lib/server/products";
import { PriceTag } from "./ui";
import { IconHeart, IconWhatsApp } from "./icons";
import { useStore } from "./store";
import { productWhatsAppText, whatsappLink } from "@/lib/whatsapp";
import { inr } from "@/lib/pricing";

export function ProductCard({ p, priority }: { p: ProductDTO; priority?: boolean }) {
  const { wishlist, toggleWishlist, addToCart, whatsapp, siteUrl } = useStore();
  const [busy, setBusy] = useState(false);
  const liked = wishlist.includes(p.id);
  const img = p.images[0];
  const wa = whatsappLink(whatsapp, productWhatsAppText(p, siteUrl, p.slug, p.price.status === "priced" ? `Listed estimate: ${inr(p.price.total)}` : undefined));

  return (
    <article className="group card flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-soft">
      <div className="relative aspect-[4/5] overflow-hidden bg-tissue">
        <Link href={`/catalogue/${p.slug}`} aria-label={p.name}>
          {img ? (
            <Image src={img.url} alt={img.alt ?? p.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" priority={priority}
              className="object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="grid h-full place-items-center text-sm text-muted">No photo yet</div>
          )}
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {p.isFeatured && <span className="badge bg-gold-500 text-velvet-950">Featured</span>}
          {!p.inStock && <span className="badge bg-velvet-900 text-ivory">Out of stock</span>}
        </div>
        <button
          aria-pressed={liked}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => toggleWishlist(p.id)}
          className={`absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow transition hover:scale-110 ${liked ? "text-bad" : "text-velvet-700"}`}
        >
          <IconHeart fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">{p.category.name}</p>
        <Link href={`/catalogue/${p.slug}`} className="block">
          <h3 className="font-display text-lg leading-snug text-velvet-800" style={{ fontFamily: "var(--font-display)" }}>{p.name}</h3>
          {p.nameMr && <span className="text-sm text-muted">{p.nameMr}</span>}
        </Link>
        <p className="text-sm text-muted">
          {p.metalType === "GOLD" ? "Gold" : p.metalType === "SILVER" ? "Silver" : "Other"}
          {p.purityKarat ? ` · ${p.purityKarat}K` : p.purityLabel ? ` · ${p.purityLabel}` : ""}
          {p.weightGrams ? ` · ${p.weightGrams} g` : ""}
        </p>
        <div className="mt-auto pt-2"><PriceTag price={p.price} stale={p.rateStale} /></div>
        <div className="mt-2 flex gap-2">
          <button
            className="btn btn-primary btn-sm flex-1"
            disabled={busy || !p.inStock}
            onClick={async () => { setBusy(true); await addToCart(p.id); setBusy(false); }}
          >
            {p.inStock ? "Add to cart" : "Unavailable"}
          </button>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Enquire about ${p.name} on WhatsApp`} className="btn btn-wa btn-sm !px-3">
              <IconWhatsApp width={18} height={18} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductDTO[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}
    </div>
  );
}
