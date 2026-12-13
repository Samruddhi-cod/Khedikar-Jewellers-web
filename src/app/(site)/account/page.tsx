import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomer } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { PageHero } from "@/components/ui";
import { AccountForms, LogoutButton } from "@/components/account-forms";
import { formatDateTime } from "@/lib/dates";
import { inr } from "@/lib/pricing";

export const metadata: Metadata = { title: "My Account" };

const STATUS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment", PAID: "Paid", CONFIRMED: "Confirmed", PROCESSING: "Processing", READY: "Ready", COMPLETED: "Completed", CANCELLED: "Cancelled", PAYMENT_FAILED: "Payment failed",
  NEW: "Received", IN_PROGRESS: "In progress", RESOLVED: "Resolved", CLOSED: "Closed",
};

export default async function AccountPage() {
  const me = await getCustomer();
  if (!me) redirect("/login?next=/account");
  const [u, orders, enquiries, review] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: me.id } }),
    db.order.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, include: { items: true }, take: 20 }),
    db.enquiry.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, include: { product: { select: { name: true } } }, take: 30 }),
    db.review.findUnique({ where: { userId: me.id } }),
  ]);
  return (
    <>
      <PageHero crumb="Account" title={`Namaskar, ${u.name.split(" ")[0]}`} sub={u.email} />
      <div className="container-x grid gap-8 py-10 lg:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <AccountForms profile={{ name: u.name, phone: u.phone ?? "", address: u.address ?? "", city: u.city ?? "", pincode: u.pincode ?? "" }} />
          <LogoutButton />
        </div>
        <div className="space-y-8">
          <section>
            <h2 className="h-display mb-3 text-2xl">My orders</h2>
            {orders.length === 0 ? <p className="card p-6 text-muted">No orders yet. <Link href="/catalogue" className="font-semibold text-velvet-700 underline">Browse designs</Link></p> : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-velvet-800">{o.orderNumber}</b>
                      <span className="badge bg-tissue text-velvet-800">{STATUS[o.status]}</span>
                    </div>
                    <p className="text-sm text-muted">{formatDateTime(o.createdAt)} · {inr(Number(o.total))}</p>
                    <ul className="mt-2 text-sm">{o.items.map((i) => <li key={i.id}>{i.productName} × {i.quantity}</li>)}</ul>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="h-display mb-3 text-2xl">My enquiries & quotations</h2>
            {enquiries.length === 0 ? <p className="card p-6 text-muted">You haven&apos;t sent any enquiries.</p> : (
              <div className="space-y-3">
                {enquiries.map((e) => (
                  <div key={e.id} className="card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-velvet-800">{e.type === "QUOTATION" ? "Quotation request" : e.product ? `Enquiry: ${e.product.name}` : e.type === "CUSTOM" ? "Custom jewellery enquiry" : "Enquiry"}</b>
                      <span className="badge bg-tissue text-velvet-800">{STATUS[e.status]}</span>
                    </div>
                    <p className="text-sm text-muted">{formatDateTime(e.createdAt)}</p>
                    <p className="mt-2 text-[15px]">{e.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="h-display mb-3 text-2xl">My review</h2>
            <p className="card p-6 text-muted">
              {review ? <>Your review is <b>{review.status === "APPROVED" ? "published" : review.status === "PENDING" ? "awaiting approval" : "not published"}</b>. </> : "You haven't written a review yet. "}
              <Link href="/reviews" className="font-semibold text-velvet-700 underline">{review ? "Edit it" : "Write one"}</Link>
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
