import { inr, type Breakdown } from "@/lib/pricing";

/**
 * The estimate bill, always in the shop's order:
 *   1. Gold/silver value at today's rate
 *   2. GST
 *   3. Making charges
 *   4. Hallmarking (charge + its GST, on each piece)
 *   = Estimated total
 * Used by both the product page and the calculator so they never disagree.
 */
export function BillBreakdown({
  b,
  metalLabel = "Gold",
  makingFlat = false,
  tone = "light",
}: {
  b: Breakdown;
  metalLabel?: string;
  makingFlat?: boolean;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const sub = dark ? "text-ivory/65" : "text-muted";
  const rule = dark ? "border-gold-500/40" : "border-line";
  const totalCls = dark ? "text-gold-300" : "text-velvet-800";

  const rows: { n: number; label: string; note: string; value: number }[] = [
    { n: 1, label: `${metalLabel} price (today's rate)`, note: `${b.weight} g × ${inr(b.ratePerGram, 2)}/g`, value: b.metal },
    { n: 2, label: `GST (${b.gstPercent}%)`, note: "on metal value + making charges", value: b.gst },
    { n: 3, label: "Making charges", note: b.makingPerGram != null ? `${inr(b.makingPerGram)} per gram × ${b.weight} g` : makingFlat || b.makingPercent == null ? "flat amount" : `${b.makingPercent}% of metal value`, value: b.making },
  ];

  return (
    <dl className="space-y-3 text-[15px]">
      {rows.map((r) => (
        <Line key={r.n} n={r.n} label={r.label} note={r.note} value={inr(r.value, 2)} sub={sub} dark={dark} />
      ))}
      {b.hallmark ? (
        <Line
          n={4}
          label={b.hallmark.pieces > 1 ? `Hallmarking charges (${b.hallmark.pieces} pieces)` : "Hallmarking charges"}
          note={
            b.hallmark.pieces > 1
              ? `${b.hallmark.pieces} × (${inr(b.hallmark.perPiece, 2)} + ${b.hallmark.gstPercent}% GST) = ${inr(b.hallmark.charge, 2)} + ${inr(b.hallmark.gst, 2)} GST`
              : `${inr(b.hallmark.perPiece, 2)} + ${b.hallmark.gstPercent}% GST (${inr(b.hallmark.gst, 2)})`
          }
          value={inr(b.hallmark.total, 2)}
          sub={sub}
          dark={dark}
        />
      ) : null}
      <div className={`flex items-baseline justify-between gap-4 border-t pt-3 ${rule}`}>
        <dt className="text-lg font-semibold">Estimated total</dt>
        <dd className={`text-2xl font-bold ${totalCls}`}>{inr(b.total, 2)}</dd>
      </div>
    </dl>
  );
}

function Line({ n, label, note, value, sub, dark }: { n: number; label: string; note: string; value: string; sub: string; dark: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="flex gap-2.5">
        <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${dark ? "bg-gold-500/25 text-gold-300" : "bg-tissue text-velvet-700"}`}>{n}</span>
        <span>
          <span className="block font-medium">{label}</span>
          <span className={`block text-xs ${sub}`}>{note}</span>
        </span>
      </dt>
      <dd className="whitespace-nowrap font-semibold">{value}</dd>
    </div>
  );
}
