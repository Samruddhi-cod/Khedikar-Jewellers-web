import type { Metadata } from "next";
import { getRates } from "@/lib/server/rates";
import { getShop } from "@/lib/server/settings";
import { PageHero } from "@/components/ui";
import { Calculator } from "@/components/calculator";

export const metadata: Metadata = { title: "Gold Jewellery Price Calculator" };

export default async function CalculatorPage() {
  const [snap, shop] = await Promise.all([getRates(), getShop()]);
  return (
    <>
      <PageHero crumb="Calculator" title="Jewellery price calculator" sub="Estimate the price of a piece from today's rate, its weight, making charge and GST." />
      <div className="container-x py-12">
        <Calculator
          defaultGst={shop.defaultGstPercent}
          hallmark={{ charge: shop.hallmarkCharge, gstPercent: shop.hallmarkGstPercent }}
          rates={snap.rows.map((r) => ({ key: r.key, rate: r.rate, updatedAt: r.updatedAt, isToday: r.isToday }))}
        />
      </div>
    </>
  );
}
