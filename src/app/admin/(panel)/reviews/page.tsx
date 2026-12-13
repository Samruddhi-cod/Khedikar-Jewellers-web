import { db } from "@/lib/server/db";
import { AdminTitle, Empty } from "@/components/admin/ui";
import { ReviewRow } from "@/components/admin/review-row";

export const metadata = { title: "Reviews" };

export default async function AdminReviews() {
  const reviews = await db.review.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], include: { user: { select: { name: true, email: true } }, replies: { orderBy: { createdAt: "asc" } } } });
  return (
    <>
      <AdminTitle title="Customer reviews" sub="Reviews are visible on the website only after you approve them." />
      {reviews.length === 0 ? <Empty text="No reviews submitted yet." /> : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <ReviewRow key={r.id} r={{
              id: r.id, rating: r.rating, status: r.status, body: r.body, topic: r.topic, itemBought: r.itemBought, createdAt: r.createdAt.toISOString(),
              author: `${r.user.name} <${r.user.email}>`, replies: r.replies.map((x) => ({ id: x.id, body: x.body })),
            }} />
          ))}
        </div>
      )}
    </>
  );
}
