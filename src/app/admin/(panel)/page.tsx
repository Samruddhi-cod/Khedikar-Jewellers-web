import Link from "next/link";
import { db } from "@/lib/server/db";
import { getRates } from "@/lib/server/rates";
import { AdminTitle } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/dates";
import { Notice } from "@/components/ui";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const [products, customers, enquiries, newEnq, orders, reviews, snap, o, e, r, m, u] = await Promise.all([
    db.product.count(), db.user.count(), db.enquiry.count(), db.enquiry.count({ where: { status: "NEW" } }), db.order.count(),
    db.review.count({ where: { status: "PENDING" } }), getRates(),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: { select: { name: true } } } }),
    db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.review.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: { select: { name: true } } } }),
    db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const activity = [
    ...o.map((x) => ({ at: x.createdAt, text: `Order ${x.orderNumber} by ${x.user.name}`, href: "/admin/orders" })),
    ...e.map((x) => ({ at: x.createdAt, text: `${x.type === "QUOTATION" ? "Quotation request" : "Enquiry"} from ${x.name}`, href: "/admin/enquiries" })),
    ...r.map((x) => ({ at: x.createdAt, text: `${x.rating}★ review by ${x.user.name} (${x.status.toLowerCase()})`, href: "/admin/reviews" })),
    ...m.map((x) => ({ at: x.createdAt, text: `Contact message from ${x.name}`, href: "/admin/messages" })),
    ...u.map((x) => ({ at: x.createdAt, text: `New customer: ${x.name}`, href: "/admin/customers" })),
  ].sort((a, b) => +b.at - +a.at).slice(0, 12);

  const stats = [
    ["Products", products, "/admin/products"], ["Customers", customers, "/admin/customers"],
    ["Enquiries", `${enquiries}${newEnq ? ` (${newEnq} new)` : ""}`, "/admin/enquiries"], ["Orders", orders, "/admin/orders"],
    ["Reviews to approve", reviews, "/admin/reviews"],
  ] as const;

  return (
    <>
      <AdminTitle title="Dashboard" sub="Overview of your shop website" />
      {!snap.hasAny && <div className="mb-5"><Notice>No gold/silver rates have been entered yet. Customers are being told to contact the shop. <Link href="/admin/rates" className="underline">Enter today&apos;s rates</Link></Notice></div>}
      {snap.hasAny && !snap.fresh && <div className="mb-5"><Notice>Today&apos;s rates haven&apos;t been updated (last: {snap.updatedAt && formatDateTime(snap.updatedAt)}). Customers see a warning. <Link href="/admin/rates" className="underline">Update now</Link></Notice></div>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map(([l, v, h]) => (
          <Link key={l} href={h} className="card p-5 transition hover:shadow-soft">
            <p className="text-sm text-muted">{l}</p><p className="mt-1 text-3xl font-bold text-velvet-800">{v}</p>
          </Link>
        ))}
      </div>
      <h2 className="h-display mb-3 mt-10 text-2xl">Recent activity</h2>
      {activity.length === 0 ? <div className="card p-8 text-center text-muted">Nothing yet — activity from customers will show up here.</div> : (
        <ul className="card divide-y divide-line">
          {activity.map((a, i) => <li key={i}><Link href={a.href} className="flex flex-wrap justify-between gap-2 px-5 py-3 hover:bg-tissue"><span>{a.text}</span><span className="text-sm text-muted">{formatDateTime(a.at)}</span></Link></li>)}
        </ul>
      )}
    </>
  );
}
