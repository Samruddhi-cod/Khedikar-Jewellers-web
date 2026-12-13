import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { PricingConfig } from "../pricing";

export type Shop = {
  shopName: string;
  shopNameMr: string;
  ownerName: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string;
  openingHours: string | null;
  mapUrl: string | null;
  mapEmbedUrl: string | null;
  about: string | null;
  defaultGstPercent: number;
  hallmarkCharge: number;
  hallmarkGstPercent: number;
  heroTitle: string | null;
  heroSubtitle: string | null;
  promoText: string | null;
};

/** Shop details come from the database only. Nothing here is invented — empty fields stay empty. */
export const getShop = cache(async (): Promise<Shop> => {
  const s = await db.shopSettings.upsert({ where: { id: "shop" }, create: { id: "shop" }, update: {} });
  const { id: _id, updatedAt: _u, defaultGstPercent, hallmarkCharge, hallmarkGstPercent, ...rest } = s;
  void _id; void _u;
  return {
    ...rest,
    defaultGstPercent: Number(defaultGstPercent),
    hallmarkCharge: Number(hallmarkCharge),
    hallmarkGstPercent: Number(hallmarkGstPercent),
  };
});

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const pricingConfig = (s: Shop): PricingConfig => ({
  gstPercent: s.defaultGstPercent,
  hallmarkCharge: s.hallmarkCharge,
  hallmarkGstPercent: s.hallmarkGstPercent,
});
