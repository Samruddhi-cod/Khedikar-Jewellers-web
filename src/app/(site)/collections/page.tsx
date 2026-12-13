import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { listCategories } from "@/lib/server/products";
import { EmptyState, PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Jewellery Collections" };

export default async function CollectionsPage() {
  const cats = await listCategories();
  return (
    <>
      <PageHero crumb="Collections" title="Jewellery collections" sub="Open a collection to see its designs, then message us the design name for the price at today's rate." />
      <div className="container-x py-12">
        {cats.length === 0 ? (
          <EmptyState title="No collections yet" text="Collections will appear here once the shop adds them." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cats.map((c) => (
              <Link key={c.id} href={`/catalogue?category=${c.slug}`} className="group card flex overflow-hidden transition hover:-translate-y-1 hover:shadow-soft">
                <div className="relative w-2/5 shrink-0 bg-tissue">
                  {c.imageUrl && <Image src={c.imageUrl} alt="" fill sizes="(max-width:640px) 40vw, 14vw" className="object-cover transition duration-500 group-hover:scale-105" />}
                </div>
                <div className="flex flex-col justify-center gap-1 p-5">
                  <h2 className="font-display text-xl text-velvet-800" style={{ fontFamily: "var(--font-display)" }}>{c.name}</h2>
                  {c.nameMr && <p className="text-sm text-gold-600">{c.nameMr}</p>}
                  {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
                  <p className="mt-2 text-sm font-semibold text-velvet-700">{c.count} design{c.count === 1 ? "" : "s"} →</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
