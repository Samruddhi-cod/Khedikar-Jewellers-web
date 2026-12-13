import { getRateHistory, getRates } from "@/lib/server/rates";
import { AdminTitle } from "@/components/admin/ui";
import { RatesForm } from "@/components/admin/rates-form";
import { RATE_LABELS, inr } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Gold & silver rates" };

export default async function AdminRates() {
  const [snap, hist] = await Promise.all([getRates(), getRateHistory(100)]);
  return (
    <>
      <AdminTitle title="Gold & silver rates" sub="Rates you save here appear instantly across the whole website, product prices and the calculator." />
      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <RatesForm current={Object.fromEntries(snap.rows.map((r) => [r.key, r.rate]))} fresh={snap.fresh} updatedAt={snap.updatedAt} />
        <div>
          <h2 className="h-display mb-3 text-xl">History</h2>
          {hist.length === 0 ? <div className="card p-8 text-center text-muted">No rates recorded yet.</div> : (
            <div className="card max-h-[560px] overflow-auto">
              <table className="admin-table w-full">
                <thead className="sticky top-0 bg-white"><tr><th>When</th><th>Metal</th><th className="text-right">Rate</th><th>By</th><th>Note</th></tr></thead>
                <tbody>
                  {hist.map((h) => <tr key={h.id}><td className="whitespace-nowrap">{formatDateTime(h.createdAt)}</td><td>{RATE_LABELS[h.key].en}</td><td className="text-right font-semibold">{inr(h.rate)}</td><td>{h.by ?? "—"}</td><td className="text-muted">{h.note}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
