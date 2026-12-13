import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomer } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { listProducts } from "@/lib/server/products";
import { EmptyState, PageHero } from "@/components/ui";
import { ProductGrid } from "@/components/product-card";

export const metadata: Metadata = { title: "My Wishlist" };

export default async function WishlistPage() {
  const user = await getCustomer();
  if (!user) redirect("/login?next=/wishlist");
  const items = await db.wishlistItem.findMany({ where: { wishlist: { userId: user.id } }, orderBy: { createdAt: "desc" }, select: { productId: true } });
  const products = items.length ? await listProducts({ ids: items.map((i) => i.productId) }) : [];
  const order = new Map(items.map((i, n) => [i.productId, n]));
  products.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  return (
    <>
      <PageHero crumb="Wishlist" title="My wishlist" sub="Pieces you've saved for later." />
      <div className="container-x py-10">
        {products.length ? <ProductGrid products={products} /> : <EmptyState title="Your wishlist is empty" text="Tap the heart on any design to save it here." action={{ href: "/catalogue", label: "Browse designs" }} />}
      </div>
    </>
  );
}
