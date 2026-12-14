"use client";
import { useState } from "react";
import { api, ApiClientError } from "@/lib/client";
import { inr, RATE_LABELS, type Breakdown, type RateKey } from "@/lib/pricing";
import { formatDateTime } from "@/lib/dates";
import { calcSchema } from "@/lib/validation";
import { Notice } from "./ui";
import { BillBreakdown } from "./bill-breakdown";

type R = { key: RateKey; rate: number; updatedAt: string; isToday: boolean };
type Out = { breakdown: Breakdown; rate: number; rateUpdatedAt: string; rateIsToday: boolean };

export function Calculator({ rates, defaultGst, hallmark }: { rates: R[]; defaultGst: number; hallmark: { charge: number; gstPercent: number } }) {
  const [metal, setMetal] = useState<"GOLD" | "SILVER">("GOLD");
  const [karat, setKarat] = useState("22");
  const [weight, setWeight] = useState("10");
  const [making, setMaking] = useState("10");
  const [makingPerGram, setMakingPerGram] = useState("100");
  const [gst, setGst] = useState(String(defaultGst));
  const [withHallmark, setWithHallmark] = useState(hallmark.charge > 0);
  const [pieces, setPieces] = useState("1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [out, setOut] = useState<Out | null>(null);
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const key: RateKey = metal === "SILVER" ? "SILVER" : (`GOLD_${karat}K` as RateKey);
  const have = rates.find((r) => r.key === key);

  async function calc(e: React.FormEvent) {
    e.preventDefault();
    setServerErr(null); setOut(null);
    const parsed = calcSchema.safeParse({ metal: key, weight, ...(metal === "SILVER" ? { makingPerGram } : { makingPercent: making }), gstPercent: gst, includeHallmark: metal === "GOLD" && withHallmark, pieces });
    if (!parsed.success) {
      const m: Record<string, string> = {};
      for (const i of parsed.error.issues) m[String(i.path[0])] ??= i.message;
      setErrors(m);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      setOut(await api<Out>("/api/calculator", "POST", parsed.data));
    } catch (err) {
      setServerErr(err instanceof ApiClientError ? err.message : "Could not calculate. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form onSubmit={calc} className="card space-y-5 p-6 sm:p-8" noValidate>
        <div>
          <p className="label">Metal</p>
          <div className="flex gap-2" role="radiogroup" aria-label="Metal">
            {(["GOLD", "SILVER"] as const).map((m) => (
              <button type="button" key={m} role="radio" aria-checked={metal === m} onClick={() => setMetal(m)} className={`chip flex-1 justify-center ${metal === m ? "chip-on" : ""}`}>{m === "GOLD" ? "Gold" : "Silver"}</button>
            ))}
          </div>
        </div>
        {metal === "GOLD" && (
          <div>
            <label htmlFor="karat" className="label">Gold purity</label>
            <select id="karat" className="field" value={karat} onChange={(e) => setKarat(e.target.value)}>
              <option value="24">24K (999)</option><option value="22">22K (916)</option><option value="20">20K (833)</option><option value="18">18K (750)</option>
            </select>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="w" className="label">Total weight (grams)</label>
            <input id="w" className="field" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} aria-invalid={!!errors.weight} />
            {errors.weight && <p className="err">{errors.weight}</p>}
            <p className="help">All pieces together.</p>
          </div>
          {metal === "SILVER" ? (
            <div>
              <label htmlFor="mg" className="label">Making charge (₹ per gram)</label>
              <input id="mg" className="field" inputMode="decimal" value={makingPerGram} onChange={(e) => setMakingPerGram(e.target.value)} aria-invalid={!!errors.makingPerGram} />
              {errors.makingPerGram && <p className="err">{errors.makingPerGram}</p>}
              <p className="help">Charged on every gram, e.g. ₹100/g × 2 g = ₹200.</p>
            </div>
          ) : (
            <div>
              <label htmlFor="m" className="label">Making charge (%)</label>
              <input id="m" className="field" inputMode="decimal" value={making} onChange={(e) => setMaking(e.target.value)} aria-invalid={!!errors.makingPercent} />
              {errors.makingPercent && <p className="err">{errors.makingPercent}</p>}
            </div>
          )}
        </div>
        <div>
          <label htmlFor="g" className="label">GST (%)</label>
          <input id="g" className="field" inputMode="decimal" value={gst} onChange={(e) => setGst(e.target.value)} aria-invalid={!!errors.gstPercent} />
          {errors.gstPercent && <p className="err">{errors.gstPercent}</p>}
          <p className="help">Making charge depends on the design — ask the shop for the exact figure.</p>
        </div>
        {metal === "GOLD" && hallmark.charge > 0 && (
          <div className="rounded-xl bg-tissue px-4 py-3">
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-velvet-700" checked={withHallmark} onChange={(e) => setWithHallmark(e.target.checked)} />
              <span>
                <span className="block font-semibold text-velvet-800">Include hallmarking</span>
                <span className="block text-sm text-muted">{inr(hallmark.charge)} + {hallmark.gstPercent}% GST on each piece</span>
              </span>
            </label>
            {withHallmark && (
              <div className="mt-3 flex items-center gap-3 pl-8">
                <label htmlFor="pcs" className="text-sm font-semibold text-velvet-800">Number of pieces</label>
                <div className="flex items-center overflow-hidden rounded-lg border border-line bg-white">
                  <button type="button" className="px-3 py-1.5 text-lg font-bold text-velvet-700 hover:bg-tissue" aria-label="One piece less" onClick={() => setPieces((p) => String(Math.max(1, (parseInt(p) || 1) - 1)))}>−</button>
                  <input id="pcs" className="w-14 border-x border-line py-1.5 text-center font-semibold outline-none" inputMode="numeric" value={pieces} onChange={(e) => setPieces(e.target.value.replace(/\D/g, ""))} aria-invalid={!!errors.pieces} />
                  <button type="button" className="px-3 py-1.5 text-lg font-bold text-velvet-700 hover:bg-tissue" aria-label="One piece more" onClick={() => setPieces((p) => String(Math.min(100, (parseInt(p) || 0) + 1)))}>+</button>
                </div>
              </div>
            )}
            {errors.pieces && <p className="err pl-8">{errors.pieces}</p>}
          </div>
        )}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Calculating…" : "Calculate estimate"}</button>
        {have ? (
          <p className="text-sm text-muted">Using {RATE_LABELS[key].en} rate <b>{inr(have.rate)}</b> {RATE_LABELS[key].unit}, entered {formatDateTime(have.updatedAt)}.</p>
        ) : (
          <Notice>The {RATE_LABELS[key].en} rate has not been entered yet. Please contact the shop for the current rate.</Notice>
        )}
        {have && !have.isToday && <Notice>This rate is not from today — confirm today&apos;s rate with the shop.</Notice>}
      </form>

      <div className="space-y-4" aria-live="polite">
        {serverErr && <Notice>{serverErr}</Notice>}
        {out ? (
          <div className="velvet-bg rounded-3xl p-6 text-ivory shadow-soft sm:p-8">
            <h2 className="mb-5 font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>Estimated bill</h2>
            <BillBreakdown b={out.breakdown} metalLabel={metal === "SILVER" ? "Silver" : "Gold"} tone="dark" />
          </div>
        ) : !serverErr && (
          <div className="card grid place-items-center p-10 text-center text-muted">Enter the details and press <b className="mx-1 text-velvet-700">Calculate estimate</b> to see the breakdown.</div>
        )}
        <Notice kind="info">This is an <b>estimate only</b>. The final price depends on the exact weight, purity, design making charge and the rate on the day you buy. The shop&apos;s bill is final.</Notice>
      </div>
    </div>
  );
}

