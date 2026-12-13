import Image from "next/image";
import Link from "next/link";
import type { Shop } from "@/lib/server/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { IconClock, IconMail, IconPhone, IconPin, IconWhatsApp } from "./icons";

export function Footer({ shop }: { shop: Shop }) {
  const wa = whatsappLink(shop.whatsapp, "Hello Khedikar Jewellers, I have a question.");
  const todo = <span className="text-ivory/50">Not added yet</span>;
  return (
    <footer className="velvet-bg mt-20 text-ivory/85">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/logo.png" alt="" width={64} height={64} className="mb-3 h-16 w-16 rounded-full bg-white object-cover" />
          <h3 className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>{shop.shopName}</h3>
          <p className="text-gold-100">{shop.shopNameMr}</p>
          <p className="mt-3 text-sm">Gold and silver jewellery, billed at the day&apos;s rate — with weight, purity and making charge shown separately.</p>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm mt-4"><IconWhatsApp width={18} height={18} /> WhatsApp us</a>}
        </div>
        <FooterCol title="Shop" links={[["Collections", "/collections"], ["Catalogue", "/catalogue"], ["Gold & silver rates", "/rates"], ["Price calculator", "/calculator"], ["Wishlist", "/wishlist"], ["Cart", "/cart"]]} />
        <FooterCol title="Information" links={[["About us", "/about"], ["Showroom", "/showroom"], ["Customer reviews", "/reviews"], ["FAQ", "/faq"], ["Contact us", "/contact"], ["Privacy policy", "/privacy"], ["Terms & conditions", "/terms"]]} />
        <div>
          <h3 className="mb-3 font-semibold text-gold-300">Visit & contact</h3>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2"><IconPin width={18} height={18} className="mt-0.5 shrink-0 text-gold-300" />{shop.address ?? todo}</li>
            <li className="flex gap-2"><IconClock width={18} height={18} className="mt-0.5 shrink-0 text-gold-300" />{shop.openingHours ?? todo}</li>
            <li className="flex gap-2"><IconPhone width={18} height={18} className="mt-0.5 shrink-0 text-gold-300" />{shop.phone ? <a href={`tel:${shop.phone}`} className="hover:underline">{shop.phone}</a> : todo}</li>
            <li className="flex gap-2"><IconMail width={18} height={18} className="mt-0.5 shrink-0 text-gold-300" />{shop.email ? <a href={`mailto:${shop.email}`} className="hover:underline">{shop.email}</a> : todo}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap justify-between gap-2 py-4 text-sm text-ivory/60">
          <span>© {new Date().getFullYear()} {shop.shopName}, {shop.city}. All rights reserved.</span>
          <span>Prices shown are estimates based on the day&apos;s rate; the final bill is issued by the shop.</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="mb-3 font-semibold text-gold-300">{title}</h3>
      <ul className="space-y-2 text-sm">
        {links.map(([l, h]) => <li key={h}><Link href={h} className="hover:text-gold-300 hover:underline">{l}</Link></li>)}
      </ul>
    </div>
  );
}

export function WhatsAppFloat({ shop }: { shop: Shop }) {
  const wa = whatsappLink(shop.whatsapp, "Hello Khedikar Jewellers, I have a question about your jewellery.");
  if (!wa) return null; // no number configured in admin → no dead button
  return (
    <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full bg-[#1faa52] px-4 py-3 font-semibold text-white shadow-xl transition hover:scale-105 sm:right-6">
      <IconWhatsApp width={26} height={26} /><span className="hidden sm:inline">Chat on WhatsApp</span>
    </a>
  );
}
