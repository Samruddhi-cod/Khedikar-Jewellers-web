import Link from "next/link";
import type { Metadata } from "next";
import { getRateHistory, getRates } from "@/lib/server/rates";
import { getShop } from "@/lib/server/settings";
import { RATE_KEYS, RATE_LABELS, inr, ratePerGram } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";
import { Notice, PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Gold & Silver Rates Today" };

export default async function RatesPage() {
  const [snap, hist, shop] = await Promise.all([getRates(), getRateHistory(80), getShop()]);
  return (
    <>
      <PageHero crumb="Rates" title="Today's gold & silver rates" sub="The shop enters the rate every morning. The rate on your bill is the rate on the day you buy." />
      <div className="container-x space-y-10 py-12">
        {!snap.hasAny && <Notice>Today&apos;s rate has not been entered yet. Please contact the shop{shop.phone ? ` on ${shop.phone}` : ""} for the current rate.</Notice>}
        {snap.hasAny && !snap.fresh && snap.updatedAt && <Notice>Today&apos;s rate has not been updated yet. Last entered {formatDateTime(snap.updatedAt)}. Please contact the shop to confirm today&apos;s rate before you visit.</Notice>}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {RATE_KEYS.map((k) => {
            const r = snap.byKey[k];
            return (
              <div key={k} className="card relative overflow-hidden p-6">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300" />
                <p className="font-semibold text-velvet-800">{RATE_LABELS[k].en}</p>
                <p className="text-sm text-muted">{RATE_LABELS[k].mr}</p>
                {r ? (
                  <>
                    <p className="mt-3 text-3xl font-bold text-velvet-800">{inr(r.rate)}</p>
                    <p className="text-sm text-muted">{RATE_LABELS[k].unit} · {inr(ratePerGram(k, r.rate), k === "SILVER" ? 2 : 0)}/g</p>
                    {r.previousRate != null && (
                      <p className="mt-3 border-t border-line pt-3 text-sm">
                        <span className="text-muted">Previous: {inr(r.previousRate)} </span>
                        {r.change !== 0 ? <b className={r.change! > 0 ? "text-ok" : "text-bad"}>{r.change! > 0 ? "▲ +" : "▼ −"}{inr(Math.abs(r.change!))}</b> : <b className="text-muted">no change</b>}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted">Updated {formatDateTime(r.updatedAt)}</p>
                  </>
                ) : (
                  <p className="mt-4 text-muted">Not entered yet — contact the shop.</p>
                )}
              </div>
            );
          })}
        </div>
        {snap.note && <p className="text-center text-muted">Note from the shop: {snap.note}</p>}

        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/calculator" className="btn btn-primary">Price calculator</Link>
          <Link href="/catalogue" className="btn btn-ghost">See the designs</Link>
        </div>

        <section>
          <h2 className="h-display mb-4 text-2xl">Rate history</h2>
          {hist.length === 0 ? (
            <p className="text-muted">No rates have been recorded yet.</p>
          ) : (
            <div className="card overflow-x-auto">
              <table className="admin-table w-full min-w-[520px]">
                <thead><tr><th>Date & time</th><th>Metal</th><th className="text-right">Rate</th><th>Unit</th></tr></thead>
                <tbody>
                  {hist.map((h) => (
                    <tr key={h.id}><td>{formatDateTime(h.createdAt)}</td><td>{RATE_LABELS[h.key].en}</td><td className="text-right font-semibold">{inr(h.rate)}</td><td className="text-muted">{RATE_LABELS[h.key].unit}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
