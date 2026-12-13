import { listCategories } from "@/lib/server/products";
import { AdminTitle } from "@/components/admin/ui";
import { CategoryManager } from "@/components/admin/category-manager";

export const metadata = { title: "Categories" };

export default async function AdminCategories() {
  const cats = await listCategories(true);
  return (
    <>
      <AdminTitle title="Categories" sub="Control which jewellery categories appear on the website." />
      <CategoryManager cats={cats.map((c) => ({ id: c.id, name: c.name, nameMr: c.nameMr ?? "", description: c.description ?? "", imageUrl: c.imageUrl, sortOrder: c.sortOrder, isActive: c.isActive, count: c.count }))} />
    </>
  );
}
