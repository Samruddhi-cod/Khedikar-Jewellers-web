import { db } from "@/lib/server/db";
import { AdminTitle, Empty } from "@/components/admin/ui";
import { EnquiryRow } from "@/components/admin/enquiry-row";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata = { title: "Enquiries" };

type Line = { name: string; sku: string; quantity: number; estimatedUnitPrice: number | null; priceNote: string | null };

export default async function AdminEnquiries() {
  const list = await db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { product: { select: { name: true, sku: true } }, user: { select: { name: true, email: true } } } });
  return (
    <>
      <AdminTitle title="Enquiries & quotations" sub="Product enquiries, custom jewellery requests and cart quotations from customers." />
      {list.length === 0 ? <Empty text="No enquiries yet." /> : (
        <div className="space-y-4">
          {list.map((e) => {
            const lines = (e.details as { lines?: Line[] } | null)?.lines ?? [];
            return (
              <EnquiryRow key={e.id} e={{
                id: e.id, type: e.type, status: e.status, createdAt: e.createdAt.toISOString(), name: e.name, phone: e.phone, email: e.email, message: e.message,
                product: e.product ? `${e.product.name} (${e.product.sku})` : null, registered: e.user ? `${e.user.name} <${e.user.email}>` : null, adminNote: e.adminNote ?? "",
                lines: lines.map((l) => `${l.name} (${l.sku}) × ${l.quantity}${l.estimatedUnitPrice ? ` — est. ₹${l.estimatedUnitPrice}` : " — price on request"}${l.priceNote === "rate not updated today" ? " [rate stale]" : ""}`),
                wa: whatsappLink(e.phone, `Hello ${e.name}, this is Khedikar Jewellers regarding your enquiry.`),
              }} />
            );
          })}
        </div>
      )}
    </>
  );
}
