import "server-only";
import { db } from "./db";
import { isTodayIST } from "../dates";
import { RATE_KEYS, type RateKey, type RateMap } from "../pricing";

export type RateRow = {
  key: RateKey;
  rate: number;
  previousRate: number | null;
  change: number | null;
  note: string | null;
  updatedAt: string;
  isToday: boolean;
};
export type RateSnapshot = {
  rows: RateRow[];
  rates: RateMap;
  byKey: Partial<Record<RateKey, RateRow>>;
  /** Most recent update across all metals */
  updatedAt: string | null;
  /** True only if every stored rate was entered today (IST) */
  fresh: boolean;
  hasAny: boolean;
  note: string | null;
};

export async function getRates(): Promise<RateSnapshot> {
  const list = await db.metalRate.findMany();
  const rows: RateRow[] = RATE_KEYS.flatMap((key) => {
    const r = list.find((x) => x.key === key);
    if (!r) return [];
    const rate = Number(r.rate);
    const prev = r.previousRate != null ? Number(r.previousRate) : null;
    return [{
      key, rate, previousRate: prev, change: prev != null ? rate - prev : null,
      note: r.note, updatedAt: r.updatedAt.toISOString(), isToday: isTodayIST(r.updatedAt),
    }];
  });
  const rates: RateMap = {};
  const byKey: RateSnapshot["byKey"] = {};
  for (const r of rows) { rates[r.key] = r.rate; byKey[r.key] = r; }
  const latest = rows.map((r) => r.updatedAt).sort().at(-1) ?? null;
  const note = rows.filter((r) => r.updatedAt === latest).find((r) => r.note)?.note ?? null;
  return { rows, rates, byKey, updatedAt: latest, fresh: rows.length > 0 && rows.every((r) => r.isToday), hasAny: rows.length > 0, note };
}

export async function updateRates(adminId: string, values: Partial<Record<RateKey, number>>, note: string | null | undefined) {
  const now = new Date();
  await db.$transaction(async (tx) => {
    for (const key of RATE_KEYS) {
      const v = values[key];
      if (!v) continue;
      const existing = await tx.metalRate.findUnique({ where: { key } });
      await tx.metalRate.upsert({
        where: { key },
        create: { key, rate: v, note: note ?? null, updatedAt: now },
        update: { rate: v, previousRate: existing?.rate ?? null, note: note ?? null, updatedAt: now },
      });
      await tx.rateHistory.create({ data: { key, rate: v, note: note ?? null, adminId, createdAt: now } });
    }
  });
}

export async function getRateHistory(limit = 60) {
  const rows = await db.rateHistory.findMany({ orderBy: { createdAt: "desc" }, take: limit, include: { admin: { select: { name: true } } } });
  return rows.map((r) => ({ id: r.id, key: r.key as RateKey, rate: Number(r.rate), note: r.note, by: r.admin?.name ?? null, createdAt: r.createdAt.toISOString() }));
}
