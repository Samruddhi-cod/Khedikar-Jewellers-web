import { db } from "@/lib/server/db";
import { AdminTitle } from "@/components/admin/ui";
import { ContentManager } from "@/components/admin/content-manager";

export const metadata = { title: "Website content" };

export default async function AdminContent() {
  const blocks = await db.contentBlock.findMany({ orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] });
  return (
    <>
      <AdminTitle title="Website content" sub="Homepage banner, promotional cards, showroom photos and gallery. Featured products are set on each product." />
      <ContentManager blocks={blocks.map((b) => ({ id: b.id, kind: b.kind, title: b.title ?? "", subtitle: b.subtitle ?? "", imageUrl: b.imageUrl, linkUrl: b.linkUrl ?? "", sortOrder: b.sortOrder, isActive: b.isActive }))} />
    </>
  );
}
