import "server-only";
import { db } from "./db";
import { listProducts, type ProductDTO } from "./products";
import { getRates } from "./rates";

export type CartLine = { id: string; quantity: number; note: string | null; product: ProductDTO; unit: number | null; lineTotal: number | null };
export type CartDTO = {
  lines: CartLine[];
  subtotal: number;
  pricedCount: number;
  onRequestCount: number;
  count: number;
  /** Any line whose price depends on a rate that was not entered today */
  stale: boolean;
  unavailable: boolean;
};

export async function getCart(userId: string): Promise<CartDTO> {
  const items = await db.cartItem.findMany({ where: { cart: { userId } }, orderBy: { createdAt: "asc" } });
  const products = items.length ? await listProducts({ ids: items.map((i) => i.productId), includeInactive: true }) : [];
  const snap = await getRates();
  const lines: CartLine[] = items.flatMap((i) => {
    const product = products.find((p) => p.id === i.productId);
    if (!product) return [];
    const unit = product.price.status === "priced" ? product.price.total : null;
    return [{ id: i.id, quantity: i.quantity, note: i.note, product, unit, lineTotal: unit == null ? null : unit * i.quantity }];
  });
  return {
    lines,
    subtotal: lines.reduce((s, l) => s + (l.lineTotal ?? 0), 0),
    pricedCount: lines.filter((l) => l.unit != null).length,
    onRequestCount: lines.filter((l) => l.unit == null).length,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    stale: lines.some((l) => l.product.rateStale) || (lines.some((l) => l.unit != null && l.product.price.status === "priced" && !l.product.price.fixed) && !snap.fresh),
    unavailable: lines.some((l) => !l.product.isActive || !l.product.inStock),
  };
}

export async function ensureCart(userId: string) {
  return db.cart.upsert({ where: { userId }, create: { userId }, update: {} });
}
export async function ensureWishlist(userId: string) {
  return db.wishlist.upsert({ where: { userId }, create: { userId }, update: {} });
}
