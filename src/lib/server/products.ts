import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { getRates, type RateSnapshot } from "./rates";
import { getShop, pricingConfig } from "./settings";
import { priceProduct, type PricingConfig, type ProductPrice } from "../pricing";

const include = {
  category: { select: { id: true, name: true, nameMr: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" as const } },
} satisfies Prisma.ProductInclude;

type Row = Prisma.ProductGetPayload<{ include: typeof include }>;

export type ProductDTO = {
  id: string; sku: string; slug: string; name: string; nameMr: string | null; description: string;
  category: { id: string; name: string; nameMr: string | null; slug: string };
  metalType: "GOLD" | "SILVER" | "OTHER";
  purityKarat: number | null; purityLabel: string | null;
  weightGrams: number | null;
  makingChargeType: "PERCENT" | "FLAT"; makingCharge: number | null; fixedPrice: number | null;
  inStock: boolean; stockQuantity: number; isFeatured: boolean; isActive: boolean;
  images: { id: string; url: string; alt: string | null }[];
  price: ProductPrice;
  /** price was computed from a rate that was not entered today */
  rateStale: boolean;
};

const n = (d: Prisma.Decimal | null) => (d == null ? null : Number(d));

export function toDTO(p: Row, snap: RateSnapshot, cfg: PricingConfig): ProductDTO {
  const base = {
    metalType: p.metalType, purityKarat: p.purityKarat, weightGrams: n(p.weightGrams),
    makingChargeType: p.makingChargeType, makingCharge: n(p.makingCharge), fixedPrice: n(p.fixedPrice),
  };
  const price = priceProduct(base, snap.rates, cfg);
  return {
    id: p.id, sku: p.sku, slug: p.slug, name: p.name, nameMr: p.nameMr, description: p.description,
    category: p.category, ...base, purityLabel: p.purityLabel,
    inStock: p.inStock && p.stockQuantity > 0, stockQuantity: p.stockQuantity, isFeatured: p.isFeatured, isActive: p.isActive,
    images: p.images.map((i) => ({ id: i.id, url: i.url, alt: i.alt })),
    price,
    rateStale: price.status === "priced" && !price.fixed && !snap.fresh,
  };
}

export type CatalogueQuery = {
  q?: string; category?: string; min?: number; max?: number;
  sort?: "newest" | "price-asc" | "price-desc" | "name"; metal?: string;
  featured?: boolean; ids?: string[]; includeInactive?: boolean; limit?: number;
};

export async function listProducts(qy: CatalogueQuery = {}): Promise<ProductDTO[]> {
  const where: Prisma.ProductWhereInput = {};
  if (!qy.includeInactive) { where.isActive = true; where.category = { isActive: true }; }
  if (qy.category) where.category = { ...(where.category as object), slug: qy.category };
  if (qy.featured) where.isFeatured = true;
  if (qy.ids) where.id = { in: qy.ids };
  if (qy.metal === "GOLD" || qy.metal === "SILVER") where.metalType = qy.metal;
  if (qy.q) {
    where.OR = [
      { name: { contains: qy.q, mode: "insensitive" } },
      { nameMr: { contains: qy.q } },
      { sku: { contains: qy.q, mode: "insensitive" } },
      { description: { contains: qy.q, mode: "insensitive" } },
      { category: { name: { contains: qy.q, mode: "insensitive" } } },
    ];
  }
  const [rows, snap, shop] = await Promise.all([
    db.product.findMany({ where, include, orderBy: { createdAt: "desc" } }),
    getRates(),
    getShop(),
  ]);
  let list = rows.map((r) => toDTO(r, snap, pricingConfig(shop)));
  const total = (p: ProductDTO) => (p.price.status === "priced" ? p.price.total : null);
  if (qy.min != null || qy.max != null) {
    list = list.filter((p) => {
      const t = total(p);
      if (t == null) return false;
      return (qy.min == null || t >= qy.min) && (qy.max == null || t <= qy.max);
    });
  }
  switch (qy.sort) {
    case "price-asc": list.sort((a, b) => (total(a) ?? Infinity) - (total(b) ?? Infinity)); break;
    case "price-desc": list.sort((a, b) => (total(b) ?? -1) - (total(a) ?? -1)); break;
    case "name": list.sort((a, b) => a.name.localeCompare(b.name)); break;
  }
  return qy.limit ? list.slice(0, qy.limit) : list;
}

export async function getProductBySlug(slug: string, includeInactive = false) {
  const [p, snap, shop] = await Promise.all([db.product.findUnique({ where: { slug }, include }), getRates(), getShop()]);
  if (!p || (!includeInactive && !p.isActive)) return null;
  return toDTO(p, snap, pricingConfig(shop));
}

export async function getProductById(id: string) {
  const [p, snap, shop] = await Promise.all([db.product.findUnique({ where: { id }, include }), getRates(), getShop()]);
  return p ? toDTO(p, snap, pricingConfig(shop)) : null;
}

export async function listCategories(includeInactive = false) {
  const cats = await db.category.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: includeInactive ? {} : { isActive: true } } } }, products: { where: { isActive: true }, take: 1, orderBy: { isFeatured: "desc" }, include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } },
  });
  return cats.map((c) => ({
    id: c.id, name: c.name, nameMr: c.nameMr, slug: c.slug, description: c.description, sortOrder: c.sortOrder, isActive: c.isActive,
    count: c._count.products,
    imageUrl: c.imageUrl ?? c.products[0]?.images[0]?.url ?? null,
  }));
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-") || "item";
}

export async function uniqueSlug(base: string, exclude?: string) {
  let slug = slugify(base), i = 1;
  while (await db.product.findFirst({ where: { slug, NOT: exclude ? { id: exclude } : undefined }, select: { id: true } })) slug = `${slugify(base)}-${++i}`;
  return slug;
}
