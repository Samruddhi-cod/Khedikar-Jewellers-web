import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/server/db";
import { getShop } from "@/lib/server/settings";
import { PageHero } from "@/components/ui";
import { ShopActions, ShopFacts, mapLinkFor } from "@/components/shop-facts";

export const metadata: Metadata = { title: "Our Showroom" };

export default async function ShowroomPage() {
  const [shop, photos, gallery] = await Promise.all([
    getShop(),
    db.contentBlock.findMany({ where: { kind: "SHOWROOM", isActive: true }, orderBy: { sortOrder: "asc" } }),
    db.contentBlock.findMany({ where: { kind: "GALLERY", isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const map = mapLinkFor(shop);
  return (
    <>
      <PageHero crumb="Showroom" title={`Visit our showroom in ${shop.city}`} sub="See the jewellery in person, try pieces on and get a clear idea of weight, purity and making charge before you buy." />
      <div className="container-x space-y-12 py-12">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="card p-6 sm:p-8">
              <h2 className="h-display mb-5 text-2xl">Timings & address</h2>
              <ShopFacts shop={shop} owner />
              <div className="mt-6"><ShopActions shop={shop} /></div>
            </div>
            <div className="card p-6 sm:p-8">
              <h2 className="h-display mb-3 text-2xl">What you can do at the counter</h2>
              <ul className="space-y-2">
                {["See ready designs in gold and silver", "Place a custom order from a photo or sketch", "Exchange old gold after a purity check", "Get repairs, polishing and resizing done", "Buy silver articles and gifts for pooja and weddings"].map((x) => (
                  <li key={x} className="flex gap-2"><span className="mt-2.5 h-2 w-2 shrink-0 rotate-45 bg-gold-500" />{x}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-4">
            {shop.mapEmbedUrl ? (
              <iframe title={`Map to ${shop.shopName}`} src={shop.mapEmbedUrl} className="h-[380px] w-full rounded-2xl border border-line shadow-soft" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            ) : (
              <div className="card grid h-[380px] place-items-center bg-tissue p-8 text-center">
                <div>
                  <p className="font-display text-xl text-velvet-800" style={{ fontFamily: "var(--font-display)" }}>Map not added yet</p>
                  <p className="mt-2 text-muted">The shop can add a Google Maps embed link from the admin dashboard.</p>
                  {map && <a href={map} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4">Open in Google Maps</a>}
                </div>
              </div>
            )}
          </div>
        </div>

        <section>
          <h2 className="h-display mb-5 text-2xl">Inside the showroom</h2>
          {photos.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((p) => p.imageUrl && (
                <figure key={p.id} className="card overflow-hidden">
                  <div className="relative aspect-[4/3]"><Image src={p.imageUrl} alt={p.title ?? "Showroom"} fill sizes="(max-width:1024px) 50vw, 33vw" className="object-cover" /></div>
                  {(p.title || p.subtitle) && <figcaption className="p-4"><b className="text-velvet-800">{p.title}</b><p className="text-sm text-muted">{p.subtitle}</p></figcaption>}
                </figure>
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center text-muted">Showroom photographs haven&apos;t been added yet. The shop can upload them from the admin dashboard.</div>
          )}
        </section>

        {gallery.length > 0 && (
          <section>
            <h2 className="h-display mb-5 text-2xl">Gallery</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {gallery.map((g) => g.imageUrl && <div key={g.id} className="relative aspect-square overflow-hidden rounded-xl"><Image src={g.imageUrl} alt={g.title ?? "Gallery"} fill sizes="25vw" className="object-cover" /></div>)}
            </div>
          </section>
        )}

        <div className="velvet-bg rounded-3xl p-8 text-ivory">
          <h2 className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>Before you visit</h2>
          <p className="mt-2 max-w-3xl text-ivory/85">Bring the old bill if you are exchanging jewellery bought from us. For bridal orders, come a few weeks before the date so there is time for making and fitting.</p>
          <div className="mt-5 flex flex-wrap gap-3"><Link href="/rates" className="btn btn-gold">Check today&apos;s rate</Link><Link href="/contact" className="btn btn-ghost-light">Send a message</Link></div>
        </div>
      </div>
    </>
  );
}
