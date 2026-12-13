import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, listProducts } from "@/lib/server/products";
import { getRates } from "@/lib/server/rates";
import { getShop } from "@/lib/server/settings";
import { ProductGrid } from "@/components/product-card";
import { Gallery, ProductActions } from "@/components/product-detail";
import { Notice, PriceTag, SectionHead } from "@/components/ui";
import { BillBreakdown } from "@/components/bill-breakdown";
import { inr, RATE_LABELS, rateKeyFor } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";

type P = { slug: string };

export async function generateMetadata({ params }: { params: Promise<P> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: p.name, description: p.description.slice(0, 160), openGraph: { images: p.images[0] ? [p.images[0].url] : undefined } } : {};
}

export default async function ProductPage({ params }: { params: Promise<P> }) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const [snap, shop, related] = await Promise.all([getRates(), getShop(), listProducts({ category: p.category.slug, limit: 5 })]);
  const key = rateKeyFor(p.metalType, p.purityKarat);
  const b = p.price.status === "priced" ? p.price.breakdown : null;

  const specs: [string, string][] = [
    ["SKU", p.sku],
    ["Category", p.category.name],
    ["Metal", p.metalType === "GOLD" ? "Gold" : p.metalType === "SILVER" ? "Silver" : "Other"],
    ["Purity", p.purityKarat ? `${p.purityKarat}K` : p.purityLabel ?? "Confirm with shop"],
    ["Weight", p.weightGrams ? `${p.weightGrams} g` : "Confirm with shop"],
    ["Making charge", p.makingCharge != null ? (p.makingChargeType === "PERCENT" ? `${p.makingCharge}% of metal value` : `${inr(p.makingCharge)} flat`) : "Confirm with shop"],
    ["Availability", p.inStock ? "In stock" : "Out of stock"],
  ];

  return (
    <div className="container-x py-8">
      <nav className="mb-6 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/catalogue" className="hover:underline">Catalogue</Link> /{" "}
        <Link href={`/catalogue?category=${p.category.slug}`} className="hover:underline">{p.category.name}</Link> / <span className="text-velvet-800">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <Gallery images={p.images} name={p.name} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-gold-600">{p.category.name}</p>
          <h1 className="h-display mt-1 text-3xl sm:text-4xl">{p.name}</h1>
          {p.nameMr && <p className="text-lg text-muted">{p.nameMr}</p>}
          <div className="mt-5"><PriceTag price={p.price} stale={p.rateStale} size="lg" /></div>
          {p.price.status === "on_request" && (
            <p className="mt-2 text-sm text-muted">
              {p.price.reason === "no_rate"
                ? "Today's metal rate has not been entered. Please contact the shop for the current price."
                : "The weight and making charge for this piece are confirmed at the counter. Send an enquiry or request a quotation."}
            </p>
          )}
          <p className="mt-5 text-ink/85">{p.description}</p>

          <ProductActions product={{ id: p.id, name: p.name, sku: p.sku, slug: p.slug, inStock: p.inStock, estimate: p.price.status === "priced" ? p.price.total : null }} />

          {b && (
            <div className="card mt-6 p-5">
              <h2 className="mb-4 font-semibold text-velvet-800">Estimated bill</h2>
              <BillBreakdown b={b} metalLabel={p.metalType === "SILVER" ? "Silver" : "Gold"} makingFlat={p.makingChargeType === "FLAT"} />
              {key && snap.byKey[key] && (
                <p className="mt-3 text-xs text-muted">Based on {RATE_LABELS[key].en} rate {inr(snap.byKey[key]!.rate)} {RATE_LABELS[key].unit}, entered {formatDateTime(snap.byKey[key]!.updatedAt)}. Estimate only — the shop&apos;s final bill applies.</p>
              )}
            </div>
          )}
          {p.rateStale && <div className="mt-4"><Notice>Today&apos;s rate hasn&apos;t been entered yet. This price uses the last entered rate — please confirm with the shop{shop.phone ? ` (${shop.phone})` : ""}.</Notice></div>}

          <dl className="mt-6 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {specs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-line py-2.5 text-[15px]"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold text-velvet-800">{v}</dd></div>
            ))}
          </dl>
        </div>
      </div>

      {related.filter((r) => r.id !== p.id).length > 0 && (
        <section className="mt-16">
          <SectionHead title="More from this category" />
          <ProductGrid products={related.filter((r) => r.id !== p.id).slice(0, 4)} />
        </section>
      )}
    </div>
  );
}

