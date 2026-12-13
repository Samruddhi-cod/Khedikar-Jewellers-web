import { db } from "@/lib/server/db";
import { AdminTitle, Empty } from "@/components/admin/ui";
import { MessageRow } from "@/components/admin/message-row";

export const metadata = { title: "Contact messages" };

export default async function AdminMessages() {
  const list = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <AdminTitle title="Contact messages" sub="Messages sent through the website contact form." />
      {list.length === 0 ? <Empty text="No messages yet." /> : (
        <div className="space-y-3">{list.map((m) => <MessageRow key={m.id} m={{ id: m.id, name: m.name, phone: m.phone, email: m.email, message: m.message, isRead: m.isRead, createdAt: m.createdAt.toISOString() }} />)}</div>
      )}
    </>
  );
}
