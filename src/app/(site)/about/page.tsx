import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getShop } from "@/lib/server/settings";
import { PageHero } from "@/components/ui";
import { ShopActions, ShopFacts } from "@/components/shop-facts";
import { IconBill, IconGem, IconTrend, IconUsers } from "@/components/icons";

export const metadata: Metadata = { title: "About Us" };

export default async function AboutPage() {
  const shop = await getShop();
  return (
    <>
      <PageHero crumb="About us" title={`About ${shop.shopName}`} sub={shop.shopNameMr} />
      <div className="container-x space-y-14 py-12">
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="eyebrow mb-2">Our story</span>
            <h2 className="h-display text-3xl">Jewellery you can see, weigh and understand</h2>
            <p className="mt-4 whitespace-pre-line text-lg text-ink/85">{shop.about ?? "Khedikar Jewellers sells gold and silver jewellery for weddings, festivals and everyday wear."}</p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              {[[IconGem, "Gold and silver"], [IconTrend, "Rate entered daily"], [IconBill, "Clear billing"], [IconUsers, "Personal guidance"]].map(([I, t]) => {
                const Ic = I as typeof IconGem;
                return <div key={t as string} className="flex items-center gap-3 rounded-xl bg-tissue px-4 py-3 font-semibold text-velvet-800"><Ic className="text-gold-600" />{t as string}</div>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl shadow-soft"><Image src="/img/saaj.jpg" alt="Kolhapuri saaj" fill sizes="25vw" className="object-cover" /></div>
            <div className="relative mt-8 aspect-[4/5] overflow-hidden rounded-2xl shadow-soft"><Image src="/img/jhumke.jpg" alt="Jhumke" fill sizes="25vw" className="object-cover" /></div>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="velvet-bg rounded-3xl p-8 text-ivory">
            <h2 className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>Contact the owner</h2>
            <div className="mt-5"><ShopFacts shop={shop} tone="dark" owner /></div>
            <div className="mt-6"><ShopActions shop={shop} light /></div>
          </div>
          <div className="card p-8">
            <h2 className="h-display text-2xl">Our services</h2>
            <ul className="mt-4 space-y-2.5">
              {["See ready designs in gold and silver", "Place a custom order from a photo or sketch", "Exchange old gold after a purity check", "Repairs, polishing and resizing", "Silver articles and gifts for pooja and weddings"].map((x) => (
                <li key={x} className="flex gap-2"><span className="mt-2.5 h-2 w-2 shrink-0 rotate-45 bg-gold-500" />{x}</li>
              ))}
            </ul>
            <Link href="/showroom" className="btn btn-primary mt-6">Visit the showroom</Link>
          </div>
        </section>
      </div>
    </>
  );
}
