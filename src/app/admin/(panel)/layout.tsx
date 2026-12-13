import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { AdminNav } from "@/components/admin/nav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const [newEnq, pendingReviews, unread, newOrders] = await Promise.all([
    db.enquiry.count({ where: { status: "NEW" } }),
    db.review.count({ where: { status: "PENDING" } }),
    db.contactMessage.count({ where: { isRead: false } }),
    db.order.count({ where: { status: "PAID" } }),
  ]);
  return (
    <div className="lg:grid lg:grid-cols-[250px_1fr]">
      <AdminNav adminName={admin.name} badges={{ enquiries: newEnq, reviews: pendingReviews, messages: unread, orders: newOrders }} />
      <div className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</div>
    </div>
  );
}
