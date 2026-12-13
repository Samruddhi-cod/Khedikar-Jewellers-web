import { notFound } from "next/navigation";
import { getProductById, listCategories } from "@/lib/server/products";
import { AdminTitle } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { ProductImages } from "@/components/admin/product-images";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, cats] = await Promise.all([getProductById(id), listCategories(true)]);
  if (!p) notFound();
  return (
    <>
      <AdminTitle title={`Edit: ${p.name}`} sub={p.sku} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <ProductForm categories={cats.map((c) => ({ id: c.id, name: c.name }))} product={p} />
        <ProductImages productId={p.id} images={p.images} />
      </div>
    </>
  );
}
