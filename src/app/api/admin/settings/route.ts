import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { settingsSchema } from "@/lib/validation";

export const PUT = route({ auth: "admin", limit: [30, 60] }, async ({ body }) => {
  const d = await body(settingsSchema);
  const data = {
    ...d,
    ownerName: d.ownerName ?? null, phone: d.phone ?? null, whatsapp: d.whatsapp ?? null, email: d.email ?? null,
    address: d.address ?? null, openingHours: d.openingHours ?? null, mapUrl: d.mapUrl ?? null, mapEmbedUrl: d.mapEmbedUrl ?? null,
    about: d.about ?? null, heroTitle: d.heroTitle ?? null, heroSubtitle: d.heroSubtitle ?? null, promoText: d.promoText ?? null,
  };
  await db.shopSettings.upsert({ where: { id: "shop" }, create: { id: "shop", ...data }, update: data });
  return ok();
});
