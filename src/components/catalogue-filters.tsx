"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { IconSearch } from "./icons";

type Cat = { slug: string; name: string; count: number };

/** Filters live in the URL so every view is shareable and works with back/forward. */
export function CatalogueFilters({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [min, setMin] = useState(sp.get("min") ?? "");
  const [max, setMax] = useState(sp.get("max") ?? "");
  const cur = sp.get("category") ?? "";

  function go(next: Record<string, string | null>) {
    const u = new URLSearchParams(sp.toString());
    u.delete("page");
    for (const [k, v] of Object.entries(next)) (v ? u.set(k, v) : u.delete(k));
    start(() => router.push(`/catalogue${u.size ? `?${u}` : ""}`));
  }
  const [open, setOpen] = useState(false);

  return (
    <aside className={`space-y-6 ${pending ? "opacity-70" : ""}`} aria-label="Filters">
      <form onSubmit={(e) => { e.preventDefault(); go({ q: q.trim() || null }); }} role="search" className="relative">
        <label htmlFor="cat-q" className="sr-only">Search designs</label>
        <input id="cat-q" className="field pr-11" placeholder="Search name, SKU…" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} />
        <button className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-velvet-700 hover:bg-tissue" aria-label="Search"><IconSearch /></button>
      </form>

      <button className="btn btn-ghost w-full lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Hide filters" : "Show filters & sort"}</button>

      <div className={`${open ? "block" : "hidden"} space-y-6 lg:block`}>
        <div>
          <label htmlFor="cat-sort" className="label">Sort by</label>
          <select id="cat-sort" className="field" value={sp.get("sort") ?? "newest"} onChange={(e) => go({ sort: e.target.value === "newest" ? null : e.target.value })}>
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        <div>
          <p className="label">Metal</p>
          <div className="flex flex-wrap gap-2">
            {[["", "All"], ["GOLD", "Gold"], ["SILVER", "Silver"]].map(([v, l]) => (
              <button key={v} onClick={() => go({ metal: v || null })} className={`chip ${(sp.get("metal") ?? "") === v ? "chip-on" : ""}`}>{l}</button>
            ))}
          </div>
        </div>

        <div>
          <p className="label">Category</p>
          <div className="flex flex-wrap gap-2 lg:flex-col lg:items-stretch lg:gap-1">
            <button onClick={() => go({ category: null })} className={`chip lg:justify-between ${!cur ? "chip-on" : ""}`}>All designs</button>
            {categories.map((c) => (
              <button key={c.slug} onClick={() => go({ category: c.slug })} className={`chip lg:justify-between ${cur === c.slug ? "chip-on" : ""}`}>
                <span>{c.name}</span><span className="ml-2 text-xs opacity-70">{c.count}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); go({ min: min || null, max: max || null }); }}>
          <p className="label">Price (₹)</p>
          <div className="flex items-center gap-2">
            <input className="field" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
            <span className="text-muted">–</span>
            <input className="field" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
          </div>
          <button className="btn btn-ghost btn-sm mt-2 w-full">Apply price</button>
        </form>

        {(sp.toString() !== "") && <button className="btn btn-ghost btn-sm w-full" onClick={() => { setQ(""); setMin(""); setMax(""); start(() => router.push("/catalogue")); }}>Clear all filters</button>}
      </div>
    </aside>
  );
}
