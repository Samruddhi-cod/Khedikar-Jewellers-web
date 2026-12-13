import Link from "next/link";
import type { Metadata } from "next";
import { listCategories, listProducts } from "@/lib/server/products";
import { PageHero, EmptyState } from "@/components/ui";
import { ProductGrid } from "@/components/product-card";
import { CatalogueFilters } from "@/components/catalogue-filters";

export const metadata: Metadata = { title: "Jewellery Catalogue" };

type SP = { q?: string; category?: string; min?: string; max?: string; sort?: string; metal?: string; page?: string };
const PAGE = 12;

export default async function CataloguePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const num = (v?: string) => (v && !Number.isNaN(Number(v)) && Number(v) >= 0 ? Number(v) : undefined);
  const sort = (["newest", "price-asc", "price-desc", "name"] as const).find((s) => s === sp.sort) ?? "newest";
  const [cats, all] = await Promise.all([
    listCategories(),
    listProducts({ q: sp.q?.trim().slice(0, 80) || undefined, category: sp.category, min: num(sp.min), max: num(sp.max), sort, metal: sp.metal }),
  ]);
  const page = Math.max(1, Math.floor(num(sp.page) ?? 1));
  const pages = Math.max(1, Math.ceil(all.length / PAGE));
  const list = all.slice((page - 1) * PAGE, page * PAGE);
  const qs = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (v && k !== "page") u.set(k, v);
    if (p > 1) u.set("page", String(p));
    return `/catalogue${u.size ? `?${u}` : ""}`;
  };
  const priceFiltered = sp.min || sp.max;

  return (
    <>
      <PageHero crumb="Catalogue" title="Design catalogue" sub="Pick a type, then ask about any design. Prices follow today's rate plus each piece's making charge." />
      <div className="container-x grid gap-8 py-10 lg:grid-cols-[260px_1fr]">
        <CatalogueFilters categories={cats.map((c) => ({ slug: c.slug, name: c.name, count: c.count }))} />
        <div>
          <p className="mb-4 text-sm text-muted" aria-live="polite">{all.length} design{all.length === 1 ? "" : "s"} found</p>
          {priceFiltered && <p className="mb-4 rounded-xl bg-tissue px-4 py-2 text-sm text-velvet-800">Price filters only include pieces with a calculated price; &ldquo;price on request&rdquo; items are hidden while a price filter is active.</p>}
          {list.length ? (
            <ProductGrid products={list} />
          ) : (
            <EmptyState title="No designs match your search" text="Try a different word or clear some filters." action={{ href: "/catalogue", label: "Clear filters" }} />
          )}
          {pages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 && <Link className="btn btn-ghost btn-sm" href={qs(page - 1)}>← Previous</Link>}
              <span className="px-3 text-sm text-muted">Page {page} of {pages}</span>
              {page < pages && <Link className="btn btn-ghost btn-sm" href={qs(page + 1)}>Next →</Link>}
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
