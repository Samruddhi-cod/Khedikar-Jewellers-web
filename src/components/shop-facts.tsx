import type { Shop } from "@/lib/server/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { IconClock, IconMail, IconPhone, IconPin, IconUser, IconWhatsApp } from "./icons";

export function mapLinkFor(shop: Shop): string | null {
  if (shop.mapUrl) return shop.mapUrl;
  if (shop.address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.shopName} ${shop.address} ${shop.city}`)}`;
  return null;
}

export function directionsLinkFor(shop: Shop): string | null {
  if (shop.address) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.shopName} ${shop.address} ${shop.city}`)}`;
  return shop.mapUrl;
}

const Missing = ({ what }: { what: string }) => <span className="italic text-muted">{what} not added yet</span>;

/** Shop details straight from the admin settings. Missing fields say so instead of showing made-up values. */
export function ShopFacts({ shop, tone = "light", owner = false }: { shop: Shop; tone?: "light" | "dark"; owner?: boolean }) {
  const cls = tone === "dark" ? "text-ivory/90 [&_svg]:text-gold-300" : "text-ink [&_svg]:text-gold-600";
  const row = "flex gap-3";
  return (
    <ul className={`space-y-3 ${cls}`}>
      {owner && <li className={row}><IconUser className="mt-1 shrink-0" /><span>{shop.ownerName ?? <Missing what="Owner name" />}</span></li>}
      <li className={row}><IconPin className="mt-1 shrink-0" /><span>{shop.address ? `${shop.address}, ${shop.city}` : <Missing what="Address" />}</span></li>
      <li className={row}><IconClock className="mt-1 shrink-0" /><span>{shop.openingHours ?? <Missing what="Opening hours" />}</span></li>
      <li className={row}><IconPhone className="mt-1 shrink-0" /><span>{shop.phone ? <a className="hover:underline" href={`tel:${shop.phone}`}>{shop.phone}</a> : <Missing what="Phone" />}</span></li>
      <li className={row}><IconMail className="mt-1 shrink-0" /><span>{shop.email ? <a className="hover:underline" href={`mailto:${shop.email}`}>{shop.email}</a> : <Missing what="Email" />}</span></li>
    </ul>
  );
}

export function ShopActions({ shop, light }: { shop: Shop; light?: boolean }) {
  const wa = whatsappLink(shop.whatsapp, "Hello Khedikar Jewellers, I would like to visit your showroom. Can you share details?");
  const dir = directionsLinkFor(shop);
  return (
    <div className="flex flex-wrap gap-3">
      {dir && <a href={dir} target="_blank" rel="noopener noreferrer" className={`btn ${light ? "btn-gold" : "btn-primary"}`}><IconPin width={18} height={18} /> Get directions</a>}
      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><IconWhatsApp width={18} height={18} /> WhatsApp</a>}
      {!dir && !wa && <p className={light ? "text-ivory/80" : "text-muted"}>Directions and WhatsApp will appear here once the shop adds its address and WhatsApp number.</p>}
    </div>
  );
}
