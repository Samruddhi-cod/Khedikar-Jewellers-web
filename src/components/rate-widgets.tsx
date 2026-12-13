import Link from "next/link";
import { RATE_LABELS, inr, ratePerGram, type RateKey } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";
import type { RateSnapshot } from "@/lib/server/rates";
import { IconTrend } from "./icons";

/** Thin bar above the header. Shows only real, stored rates — or tells customers to contact the shop. */
export function RateStrip({ snap }: { snap: RateSnapshot }) {
  return (
    <div className="bg-velvet-950 text-[13px] text-ivory">
      <div className="container-x flex items-center justify-between gap-x-6 py-1.5">
        {snap.hasAny ? (
          <div className="flex min-w-0 items-center gap-x-5 overflow-x-auto whitespace-nowrap [scrollbar-width:none]" aria-label="Today's rates">
            {snap.rows.map((r) => (
              <span key={r.key}>{RATE_LABELS[r.key].en} <b className="text-gold-300">{inr(r.rate)}</b> <span className="opacity-70">{RATE_LABELS[r.key].unit}</span></span>
            ))}
            {snap.fresh
              ? <span className="rounded-full bg-green-500/20 px-2 text-green-200">Updated today</span>
              : <span className="rounded-full bg-amber-400/20 px-2 text-amber-200">Last updated {snap.updatedAt && formatDateTime(snap.updatedAt)} — contact shop for today&apos;s rate</span>}
          </div>
        ) : (
          <span>Today&apos;s rate has not been entered yet — please contact the shop for the current rate.</span>
        )}
        <Link href="/rates" className="shrink-0 text-gold-300 hover:underline">All rates</Link>
      </div>
    </div>
  );
}

export function RateBoard({ snap, compact }: { snap: RateSnapshot; compact?: boolean }) {
  return (
    <section aria-labelledby="rate-board" className="velvet-bg relative overflow-hidden rounded-3xl border border-gold-500/30 p-6 text-ivory shadow-soft sm:p-8">
      <div className="motif absolute inset-0 opacity-50" aria-hidden />
      <div className="relative">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="rate-board" className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>आजचा भाव</h2>
            <p className="text-sm text-ivory/75">Today&apos;s gold and silver rate</p>
          </div>
          <IconTrend className="text-gold-300" width={28} height={28} />
        </div>
        {snap.hasAny ? (
          <dl className="divide-y divide-white/15">
            {snap.rows.map((r) => (
              <div key={r.key} className="flex items-baseline justify-between gap-3 py-3">
                <dt>
                  <span className="font-semibold">{RATE_LABELS[r.key].en}</span>
                  <span className="block text-xs text-ivory/65">{RATE_LABELS[r.key].mr} · {RATE_LABELS[r.key].unit}</span>
                </dt>
                <dd className="text-right">
                  <span className="text-2xl font-bold text-gold-300">{inr(r.rate)}</span>
                  {r.change != null && r.change !== 0 && (
                    <span className={`block text-xs font-semibold ${r.change > 0 ? "text-green-300" : "text-red-300"}`}>
                      {r.change > 0 ? "▲" : "▼"} {inr(Math.abs(r.change))} vs previous
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="rounded-xl bg-white/10 p-4">Today&apos;s rate has not been entered yet. Please contact the shop for the current rate.</p>
        )}
        <p className="mt-4 text-sm text-ivory/80">
          {snap.updatedAt
            ? snap.fresh
              ? <>Updated today, {formatDateTime(snap.updatedAt)}</>
              : <span className="font-semibold text-amber-200">Last entered {formatDateTime(snap.updatedAt)}. Contact the shop to confirm today&apos;s rate.</span>
            : null}
        </p>
        {snap.note && <p className="mt-1 text-sm text-gold-100">{snap.note}</p>}
        {!compact && <Link href="/rates" className="mt-4 inline-block text-sm font-semibold text-gold-300 hover:underline">Rate history & comparison →</Link>}
      </div>
    </section>
  );
}

export function perGramText(key: RateKey, rate: number) {
  return `${inr(ratePerGram(key, rate), key === "SILVER" ? 2 : 0)}/g`;
}
