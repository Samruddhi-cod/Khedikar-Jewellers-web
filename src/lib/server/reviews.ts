import "server-only";
import { db } from "./db";

export type PublicReview = {
  id: string; rating: number; topic: "QUALITY" | "STORE" | "SERVICE"; body: string; itemBought: string | null;
  categoryName: string | null; author: string; createdAt: string; replies: { id: string; body: string; createdAt: string }[];
};

/** Show "Asha K." rather than a full name on a public page. */
function displayName(full: string) {
  const [first, ...rest] = full.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first;
}

export async function listApprovedReviews(opts: { limit?: number; topic?: string } = {}): Promise<PublicReview[]> {
  const rows = await db.review.findMany({
    where: { status: "APPROVED", ...(opts.topic ? { topic: opts.topic as "QUALITY" | "STORE" | "SERVICE" } : {}) },
    orderBy: { createdAt: "desc" },
    take: opts.limit,
    include: { user: { select: { name: true } }, replies: { orderBy: { createdAt: "asc" } } },
  });
  const cats = await db.category.findMany({ select: { id: true, name: true } });
  return rows.map((r) => ({
    id: r.id, rating: r.rating, topic: r.topic, body: r.body, itemBought: r.itemBought,
    categoryName: cats.find((c) => c.id === r.categoryId)?.name ?? null,
    author: displayName(r.user.name), createdAt: r.createdAt.toISOString(),
    replies: r.replies.map((x) => ({ id: x.id, body: x.body, createdAt: x.createdAt.toISOString() })),
  }));
}

export async function reviewStats() {
  const [agg, groups] = await Promise.all([
    db.review.aggregate({ where: { status: "APPROVED" }, _avg: { rating: true }, _count: true }),
    db.review.groupBy({ by: ["rating"], where: { status: "APPROVED" }, _count: true }),
  ]);
  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: groups.find((g) => g.rating === s)?._count ?? 0 }));
  return { count: agg._count, avg: agg._avg.rating ?? 0, dist };
}
