import { db } from "@/lib/server/db";
import { AdminTitle, Empty } from "@/components/admin/ui";
import { OrderRow } from "@/components/admin/order-row";
import { razorpayConfigured } from "@/lib/server/razorpay";
import { Notice } from "@/components/ui";

export const metadata = { title: "Orders" };

export default async function AdminOrders() {
  const orders = await db.order.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { items: true, user: { select: { name: true, email: true, phone: true } } } });
  return (
    <>
      <AdminTitle title="Orders" sub="Paid online orders. Quotation requests are under Enquiries." />
      {!razorpayConfigured() && <div className="mb-4"><Notice kind="info">Online payment is <b>not enabled</b> (Razorpay keys not set), so orders can&apos;t be placed yet. Customers use quotation requests instead.</Notice></div>}
      {orders.length === 0 ? <Empty text="No orders yet." /> : (
        <div className="space-y-4">
          {orders.map((o) => (
            <OrderRow key={o.id} o={{
              id: o.id, orderNumber: o.orderNumber, status: o.status, total: Number(o.total), createdAt: o.createdAt.toISOString(), paid: !!o.paidAt, adminNote: o.adminNote ?? "",
              customer: `${o.user.name} · ${o.user.email}`, ship: `${o.shippingName}, ${o.shippingPhone} — ${o.shippingAddress}, ${o.shippingCity} ${o.shippingPincode}`,
              customerNote: o.customerNote, items: o.items.map((i) => `${i.productName} (${i.sku}) × ${i.quantity}`),
            }} />
          ))}
        </div>
      )}
    </>
  );
}
