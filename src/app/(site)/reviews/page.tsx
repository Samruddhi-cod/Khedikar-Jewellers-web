import Link from "next/link";
import type { Metadata } from "next";
import { getCustomer } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { listApprovedReviews, reviewStats } from "@/lib/server/reviews";
import { EmptyState, PageHero, Stars } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Customer Reviews" };

const TOPICS = [["", "All"], ["QUALITY", "Jewellery quality"], ["STORE", "Store experience"], ["SERVICE", "Customer service"]];

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const t = TOPICS.some(([v]) => v === topic) ? topic : "";
  const user = await getCustomer();
  const [reviews, stats, cats, mine] = await Promise.all([
    listApprovedReviews({ topic: t || undefined }),
    reviewStats(),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    user ? db.review.findUnique({ where: { userId: user.id } }) : null,
  ]);
  return (
    <>
      <PageHero crumb="Reviews" title="Customer reviews" sub="What customers say after buying from Khedikar Jewellers. Every review is from a registered customer and approved by the shop before it appears." />
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <div className="card flex flex-wrap items-center gap-8 p-6">
            <div className="text-center">
              <p className="text-5xl font-bold text-velvet-800">{stats.count ? stats.avg.toFixed(1) : "–"}</p>
              <Stars value={stats.avg} />
              <p className="mt-1 text-sm text-muted">{stats.count} review{stats.count === 1 ? "" : "s"}</p>
            </div>
            <div className="min-w-48 flex-1 space-y-1.5">
              {stats.dist.map((d) => (
                <div key={d.stars} className="flex items-center gap-2 text-sm">
                  <span className="w-3">{d.stars}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-tissue"><div className="h-full bg-gold-500" style={{ width: `${stats.count ? (d.count / stats.count) * 100 : 0}%` }} /></div>
                  <span className="w-6 text-right text-muted">{d.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
            {TOPICS.map(([v, l]) => <Link key={v} href={v ? `/reviews?topic=${v}` : "/reviews"} className={`chip ${t === v ? "chip-on" : ""}`}>{l}</Link>)}
          </div>

          {reviews.length === 0 ? (
            <EmptyState title="No reviews to show yet" text="Reviews appear here after the shop approves them. Be the first to share your experience." />
          ) : (
            reviews.map((r) => (
              <article key={r.id} className="card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><b className="text-velvet-800">{r.author}</b><span className="ml-2 text-sm text-muted">{formatDate(r.createdAt)}</span></div>
                  <Stars value={r.rating} />
                </div>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-gold-600">{TOPICS.find(([v]) => v === r.topic)?.[1]}{r.categoryName ? ` · ${r.categoryName}` : ""}{r.itemBought ? ` · ${r.itemBought}` : ""}</p>
                <p className="mt-3 whitespace-pre-line">{r.body}</p>
                {r.replies.map((rp) => (
                  <div key={rp.id} className="mt-4 rounded-xl bg-tissue p-4 text-[15px]"><b className="text-velvet-800">Reply from the shop</b><p className="mt-1">{rp.body}</p></div>
                ))}
              </article>
            ))
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <ReviewForm
            loggedIn={!!user}
            categories={cats}
            existing={mine ? { rating: mine.rating, topic: mine.topic, categoryId: mine.categoryId ?? "", itemBought: mine.itemBought ?? "", body: mine.body, status: mine.status } : null}
          />
        </div>
      </div>
    </>
  );
}
