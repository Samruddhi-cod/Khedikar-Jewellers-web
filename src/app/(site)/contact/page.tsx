import type { Metadata } from "next";
import { getShop } from "@/lib/server/settings";
import { PageHero } from "@/components/ui";
import { ShopActions, ShopFacts } from "@/components/shop-facts";
import { ContactForm } from "@/components/contact-form";
import { EnquiryForm } from "@/components/enquiry-form";
import { IconWhatsApp } from "@/components/icons";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Contact Us" };

export default async function ContactPage() {
  const shop = await getShop();
  const custom = whatsappLink(shop.whatsapp, "Hello Khedikar Jewellers, I would like a custom jewellery design made. I can share a photo/sketch. Please guide me.");
  return (
    <>
      <PageHero crumb="Contact" title="Contact us" sub="Message the shop, ask about a design, or enquire about a custom piece." />
      <div className="container-x grid gap-8 py-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <div className="velvet-bg rounded-3xl p-8 text-ivory">
            <h2 className="font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>{shop.shopName}</h2>
            <div className="mt-5"><ShopFacts shop={shop} tone="dark" owner /></div>
            <div className="mt-6"><ShopActions shop={shop} light /></div>
          </div>
          <div className="card p-6">
            <h2 className="h-display text-xl">Custom jewellery?</h2>
            <p className="mt-2 text-muted">Bring a photo or sketch of what you want. We&apos;ll tell you what is possible, with estimated weight and making charge.</p>
            {custom
              ? <a href={custom} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-4"><IconWhatsApp width={18} height={18} /> Custom design enquiry on WhatsApp</a>
              : <p className="mt-3 text-sm italic text-muted">WhatsApp number not added yet — use the enquiry form below.</p>}
          </div>
        </div>
        <div className="space-y-8">
          <div className="card p-6 sm:p-8">
            <h2 className="h-display mb-5 text-2xl">Send us a message</h2>
            <ContactForm />
          </div>
          <div className="card p-6 sm:p-8">
            <h2 className="h-display mb-1 text-2xl">Custom jewellery enquiry</h2>
            <p className="mb-5 text-muted">Describe the piece you have in mind.</p>
            <EnquiryForm type="CUSTOM" />
          </div>
        </div>
      </div>
    </>
  );
}
