import Link from "next/link";
import Image from "next/image";
import { listProducts } from "@/lib/server/products";
import { AdminTitle, Empty } from "@/components/admin/ui";
import { DeleteProductButton } from "@/components/admin/product-delete";
import { inr } from "@/lib/pricing";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = await listProducts({ includeInactive: true, q: q?.slice(0, 80) });
  return (
    <>
      <AdminTitle title="Products" sub={`${products.length} product${products.length === 1 ? "" : "s"}`}>
        <div className="flex gap-2">
          <form><input name="q" defaultValue={q} placeholder="Search…" className="field !w-48" aria-label="Search products" /></form>
          <Link href="/admin/products/new" className="btn btn-primary">+ Add product</Link>
        </div>
      </AdminTitle>
      {products.length === 0 ? <Empty text="No products found." /> : (
        <div className="card overflow-x-auto">
          <table className="admin-table w-full min-w-[820px]">
            <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Metal / weight</th><th>Price</th><th>Status</th><th /></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td><div className="flex items-center gap-3"><div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-tissue">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="40px" className="object-cover" />}</div><b className="text-velvet-800">{p.name}</b></div></td>
                  <td className="text-muted">{p.sku}</td>
                  <td>{p.category.name}</td>
                  <td>{p.metalType}{p.purityKarat ? ` ${p.purityKarat}K` : ""}<br /><span className="text-muted">{p.weightGrams ? `${p.weightGrams} g` : "weight not set"}</span></td>
                  <td>{p.price.status === "priced" ? <b>{inr(p.price.total)}</b> : <span className="text-muted">On request</span>}</td>
                  <td className="space-x-1">
                    {!p.isActive && <span className="badge bg-gray-200 text-gray-700">Hidden</span>}
                    {p.isFeatured && <span className="badge bg-gold-100 text-gold-700">Featured</span>}
                    <span className={`badge ${p.inStock ? "bg-green-100 text-ok" : "bg-red-100 text-bad"}`}>{p.inStock ? "In stock" : "Out"}</span>
                  </td>
                  <td className="whitespace-nowrap text-right"><Link href={`/admin/products/${p.id}`} className="btn btn-ghost btn-sm mr-2">Edit</Link><DeleteProductButton id={p.id} name={p.name} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
