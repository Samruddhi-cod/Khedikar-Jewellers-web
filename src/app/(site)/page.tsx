import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/server/db";
import { getShop } from "@/lib/server/settings";
import { getRates } from "@/lib/server/rates";
import { listCategories, listProducts } from "@/lib/server/products";
import { listApprovedReviews, reviewStats } from "@/lib/server/reviews";
import { RateBoard } from "@/components/rate-widgets";
import { ProductGrid } from "@/components/product-card";
import { EmptyState, SectionHead, Stars } from "@/components/ui";
import { ShopActions, ShopFacts } from "@/components/shop-facts";
import { IconBill, IconGem, IconTrend, IconUsers } from "@/components/icons";

export default async function HomePage() {
  const [shop, snap, featured, cats, reviews, stats, banners, promos] = await Promise.all([
    getShop(), getRates(), listProducts({ featured: true, limit: 8 }), listCategories(),
    listApprovedReviews({ limit: 3 }), reviewStats(),
    db.contentBlock.findMany({ where: { kind: "BANNER", isActive: true }, orderBy: { sortOrder: "asc" }, take: 1 }),
    db.contentBlock.findMany({ where: { kind: "PROMO", isActive: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);
  const banner = banners[0];
  const heroImg = banner?.imageUrl ?? "/img/laxmi.jpg";

  return (
    <>
      {shop.promoText && <div className="bg-gold-500 py-2 text-center text-sm font-semibold text-velvet-950">{shop.promoText}</div>}

      {/* HERO */}
      <section className="velvet-bg relative overflow-hidden text-ivory">
        <div className="motif absolute inset-0 opacity-70" aria-hidden />
        <div className="container-x relative grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
          <div>
            <span className="eyebrow rise !text-gold-300">{shop.shopNameMr}, {shop.city}</span>
            <h1 className="rise rise-2 mt-4 font-display text-4xl leading-[1.1] sm:text-5xl lg:text-6xl" style={{ fontFamily: "var(--font-display)" }}>
              {banner?.title ?? shop.heroTitle ?? <>Gold and silver jewellery, billed at <em className="text-gold-300 not-italic">today&apos;s rate</em></>}
            </h1>
            <div className="ornament my-5 !justify-start"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18" /></svg></div>
            <p className="rise rise-3 max-w-xl text-lg text-ivory/85">
              {banner?.subtitle ?? shop.heroSubtitle ?? "Check the rate before you leave home, browse our designs, and message the shop with any question. Every bill shows weight, purity and making charge separately."}
            </p>
            <div className="rise rise-3 mt-7 flex flex-wrap gap-3">
              <Link href={banner?.linkUrl ?? "/catalogue"} className="btn btn-gold">Shop now</Link>
              <Link href="/collections" className="btn btn-ghost-light">Explore collections</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-3 rounded-[2rem] border border-gold-500/40" aria-hidden />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] shadow-2xl">
              <Image src={heroImg} alt="Traditional gold Laxmi haar on a velvet display" fill priority sizes="(max-width:1024px) 90vw, 440px" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* PROMISES */}
      <section className="border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-4 py-6 lg:grid-cols-4">
          {[
            [IconBill, "Clear billing", "Weight, purity and making charge shown separately"],
            [IconTrend, "Rate updated daily", "Entered by the shop every morning"],
            [IconGem, "Custom designs", "Bring a photo or sketch of what you want"],
            [IconUsers, "Personal guidance", "Sit at the counter and try pieces on"],
          ].map(([Icon, t, s]) => {
            const I = Icon as typeof IconBill;
            return (
              <div key={t as string} className="flex gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tissue text-velvet-700"><I /></span>
                <span className="text-sm leading-snug"><b className="block text-[15px] text-velvet-800">{t as string}</b><span className="text-muted">{s as string}</span></span>
              </div>
            );
          })}
        </div>
      </section>

      {/* RATES + FEATURED */}
      <section className="container-x grid gap-8 py-14 lg:grid-cols-[360px_1fr]">
        <RateBoard snap={snap} />
        <div>
          <SectionHead eyebrow="Handpicked" title="Featured jewellery" action={{ href: "/catalogue", label: "View all" }} />
          {featured.length ? <ProductGrid products={featured.slice(0, 6)} /> : <EmptyState title="Featured pieces coming soon" text="The shop hasn't marked any products as featured yet." action={{ href: "/catalogue", label: "Browse the catalogue" }} />}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="bg-ivory-2/60 py-14">
        <div className="container-x">
          <SectionHead center eyebrow="Collections" title="Popular jewellery categories" sub="From temple jewellery to everyday silver — choose a category to see its designs." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
            {cats.filter((c) => c.count > 0).slice(0, 10).map((c) => (
              <Link key={c.id} href={`/catalogue?category=${c.slug}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-soft">
                <div className="relative aspect-square bg-tissue">
                  {c.imageUrl && <Image src={c.imageUrl} alt="" fill sizes="(max-width:640px) 50vw, 20vw" className="object-cover transition duration-500 group-hover:scale-105" />}
                </div>
                <div className="p-3 text-center">
                  <h3 className="font-display text-lg text-velvet-800" style={{ fontFamily: "var(--font-display)" }}>{c.name}</h3>
                  {c.nameMr && <p className="text-sm text-muted">{c.nameMr}</p>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {promos.length > 0 && (
        <section className="container-x grid gap-5 py-14 md:grid-cols-3">
          {promos.map((p) => (
            <Link key={p.id} href={p.linkUrl ?? "/catalogue"} className="velvet-bg group relative overflow-hidden rounded-2xl p-6 text-ivory shadow-soft">
              <h3 className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>{p.title}</h3>
              <p className="mt-2 text-ivory/85">{p.subtitle}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-gold-300">Know more →</span>
            </Link>
          ))}
        </section>
      )}

      {/* ABOUT + WHY */}
      <section className="container-x grid items-center gap-10 py-14 lg:grid-cols-2">
        <div className="grid grid-cols-2 gap-4">
          <div className="relative aspect-[4/5] translate-y-6 overflow-hidden rounded-2xl shadow-soft"><Image src="/img/saaj.jpg" alt="Kolhapuri saaj" fill sizes="25vw" className="object-cover" /></div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl shadow-soft"><Image src="/img/jhumke.jpg" alt="Gold jhumke" fill sizes="25vw" className="object-cover" /></div>
        </div>
        <div>
          <span className="eyebrow mb-2">About our store</span>
          <h2 className="h-display text-3xl sm:text-4xl">Why choose {shop.shopName}</h2>
          <p className="mt-4 text-muted">{shop.about ?? "Khedikar Jewellers sells gold and silver jewellery for weddings, festivals and everyday wear."}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {["Transparent, itemised billing", "Daily gold & silver rate on the website", "Custom designs from your photo or sketch", "Old gold exchange after purity check", "Repairs, polishing and resizing", "Traditional Maharashtrian designs"].map((x) => (
              <li key={x} className="flex gap-2 text-[15px]"><span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold-500" />{x}</li>
            ))}
          </ul>
          <Link href="/about" className="btn btn-primary mt-6">Read our story</Link>
        </div>
      </section>

      {/* TESTIMONIALS — real, admin-approved reviews only */}
      <section className="bg-tissue/70 py-14">
        <div className="container-x">
          <SectionHead center eyebrow="Reviews" title="What our customers say" />
          {reviews.length ? (
            <>
              <p className="mb-6 flex items-center justify-center gap-2 text-muted"><Stars value={stats.avg} /> <b className="text-velvet-800">{stats.avg.toFixed(1)}</b> from {stats.count} review{stats.count === 1 ? "" : "s"}</p>
              <div className="grid gap-5 md:grid-cols-3">
                {reviews.map((r) => (
                  <figure key={r.id} className="card p-6">
                    <Stars value={r.rating} />
                    <blockquote className="mt-3 text-[15px] text-ink/90">&ldquo;{r.body}&rdquo;</blockquote>
                    <figcaption className="mt-4 text-sm font-semibold text-velvet-800">{r.author}{r.itemBought && <span className="font-normal text-muted"> · {r.itemBought}</span>}</figcaption>
                  </figure>
                ))}
              </div>
            </>
          ) : (
            <EmptyState title="No reviews yet" text="Be the first to share your experience with Khedikar Jewellers." action={{ href: "/reviews", label: "Write a review" }} />
          )}
        </div>
      </section>

      {/* SHOWROOM */}
      <section className="container-x py-14">
        <div className="velvet-bg grid gap-8 rounded-3xl p-8 text-ivory sm:p-10 lg:grid-cols-2">
          <div>
            <span className="eyebrow !text-gold-300">Visit us</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl" style={{ fontFamily: "var(--font-display)" }}>Our showroom in {shop.city}</h2>
            <p className="mt-3 text-ivory/80">See jewellery in hand, try pieces on and get a clear idea of weight, purity and making charge before you buy.</p>
            <div className="mt-6"><ShopActions shop={shop} light /></div>
          </div>
          <ShopFacts shop={shop} tone="dark" />
        </div>
      </section>
    </>
  );
}
