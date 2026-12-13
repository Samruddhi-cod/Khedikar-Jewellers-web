"use client";
import { useRouter } from "next/navigation";
import type { Shop } from "@/lib/server/settings";
import { api, Input, Submit, Textarea, useForm } from "../forms";

export function SettingsForm({ shop }: { shop: Shop }) {
  const router = useRouter();
  const f = useForm({ action: (v) => api("/api/admin/settings", "PUT", v), onDone: () => router.refresh(), success: "Shop information saved" });
  const v = (x: string | null) => x ?? "";
  return (
    <form onSubmit={f.submit} className="card max-w-4xl space-y-5 p-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Shop name" name="shopName" defaultValue={shop.shopName} required error={f.fields.shopName} />
        <Input label="Shop name (Marathi)" name="shopNameMr" defaultValue={shop.shopNameMr} required error={f.fields.shopNameMr} />
        <Input label="Owner name" name="ownerName" defaultValue={v(shop.ownerName)} error={f.fields.ownerName} />
        <Input label="City / town" name="city" defaultValue={shop.city} required error={f.fields.city} />
        <Input label="Contact phone" name="phone" type="tel" defaultValue={v(shop.phone)} error={f.fields.phone} />
        <Input label="WhatsApp number" name="whatsapp" type="tel" defaultValue={v(shop.whatsapp)} error={f.fields.whatsapp} help="With country code, e.g. 919876543210. All WhatsApp buttons use this number; they stay hidden until you add it." />
        <Input label="Email" name="email" type="email" defaultValue={v(shop.email)} error={f.fields.email} />
        <Input label="Opening hours" name="openingHours" defaultValue={v(shop.openingHours)} error={f.fields.openingHours} placeholder="10 am to 8:30 pm, closed Monday" />
      </div>
      <Textarea label="Address" name="address" defaultValue={v(shop.address)} error={f.fields.address} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Google Maps link (for directions)" name="mapUrl" defaultValue={v(shop.mapUrl)} error={f.fields.mapUrl} placeholder="https://maps.app.goo.gl/…" />
        <Input label="Google Maps embed URL (for showroom map)" name="mapEmbedUrl" defaultValue={v(shop.mapEmbedUrl)} error={f.fields.mapEmbedUrl} placeholder="https://www.google.com/maps/embed?pb=…" help="Google Maps → Share → Embed a map → copy the src=… URL." />
      </div>
      <Textarea label="About the shop" name="about" defaultValue={v(shop.about)} error={f.fields.about} maxLength={1500} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Default GST %" name="defaultGstPercent" inputMode="decimal" defaultValue={shop.defaultGstPercent} error={f.fields.defaultGstPercent} help="Used for product prices and as the calculator default." />
        <Input label="Hallmarking charge per gold piece (₹)" name="hallmarkCharge" inputMode="decimal" defaultValue={shop.hallmarkCharge} error={f.fields.hallmarkCharge} help="Added to every gold item's estimate. Set 0 to leave it out." />
        <Input label="GST on hallmarking (%)" name="hallmarkGstPercent" inputMode="decimal" defaultValue={shop.hallmarkGstPercent} error={f.fields.hallmarkGstPercent} help="Usually 18%." />
        <Input label="Promo banner text (top of homepage)" name="promoText" defaultValue={v(shop.promoText)} error={f.fields.promoText} />
        <Input label="Homepage headline (optional)" name="heroTitle" defaultValue={v(shop.heroTitle)} error={f.fields.heroTitle} />
        <Input label="Homepage sub-headline (optional)" name="heroSubtitle" defaultValue={v(shop.heroSubtitle)} error={f.fields.heroSubtitle} />
      </div>
      {f.error && Object.keys(f.fields).length === 0 && <p className="err">{f.error}</p>}
      <Submit busy={f.busy}>Save shop information</Submit>
    </form>
  );
}
