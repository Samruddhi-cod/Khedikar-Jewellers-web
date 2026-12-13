import { db } from "@/lib/server/db";
import { AdminTitle, Empty } from "@/components/admin/ui";
import { CustomerActions } from "@/components/admin/customer-actions";
import { formatDate, formatDateTime } from "@/lib/dates";

export const metadata = { title: "Customers" };

export default async function AdminCustomers() {
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" }, take: 500,
    include: { _count: { select: { orders: true, enquiries: true } }, enquiries: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, type: true, message: true, createdAt: true } } },
  });
  return (
    <>
      <AdminTitle title="Customers" sub={`${users.length} registered customer${users.length === 1 ? "" : "s"}`} />
      {users.length === 0 ? <Empty text="No customers have registered yet." /> : (
        <div className="card overflow-x-auto">
          <table className="admin-table w-full min-w-[760px]">
            <thead><tr><th>Customer</th><th>Contact</th><th>Joined</th><th>Activity</th><th>Status</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b className="text-velvet-800">{u.name}</b><br /><span className="text-muted">{[u.city, u.pincode].filter(Boolean).join(" ")}</span></td>
                  <td>{u.email}<br /><span className="text-muted">{u.phone ?? "no phone"}</span></td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>
                    {u._count.orders} order{u._count.orders === 1 ? "" : "s"}, {u._count.enquiries} enquir{u._count.enquiries === 1 ? "y" : "ies"}
                    {u.enquiries.length > 0 && (
                      <details className="mt-1 text-xs"><summary className="cursor-pointer text-velvet-700">Enquiry history</summary>
                        <ul className="mt-1 space-y-1">{u.enquiries.map((e) => <li key={e.id}><span className="text-muted">{formatDateTime(e.createdAt)} · {e.type}</span><br />{e.message.slice(0, 120)}</li>)}</ul>
                      </details>
                    )}
                  </td>
                  <td><span className={`badge ${u.isActive ? "bg-green-100 text-ok" : "bg-red-100 text-bad"}`}>{u.isActive ? "Active" : "Deactivated"}</span></td>
                  <td className="text-right"><CustomerActions id={u.id} name={u.name} isActive={u.isActive} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
