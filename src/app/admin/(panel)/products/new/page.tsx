import { listCategories } from "@/lib/server/products";
import { AdminTitle } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Add product" };

export default async function NewProduct() {
  const cats = await listCategories(true);
  return (
    <>
      <AdminTitle title="Add product" sub="Save the product first, then add its photos." />
      <ProductForm categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
    </>
  );
}
