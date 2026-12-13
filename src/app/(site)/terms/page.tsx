import type { Metadata } from "next";
import { getShop } from "@/lib/server/settings";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const s = await getShop();
  return (
    <>
      <PageHero crumb="Terms" title="Terms & conditions" />
      <div className="container-x prose-doc max-w-3xl py-12">
        <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">This is a plain-language starter document. Have it reviewed by a legal adviser before you launch commercially.</p>
        <h2>1. Prices and rates</h2>
        <p>Gold and silver rates change daily and are entered by the shop. Prices and calculator results on this website are <b>estimates</b> based on the rate last entered, the stated weight, making charge and GST. The final price is the one on the shop&apos;s bill on the day of purchase. If the rate has not been updated today, the website says so — please confirm with the shop.</p>
        <h2>2. Price on request and quotations</h2>
        <p>Where a piece shows &ldquo;price on request&rdquo;, the price is confirmed by the shop after you send an enquiry or quotation request. A quotation is not a binding order.</p>
        <h2>3. Orders and payment</h2>
        <p>Online payment is offered only when enabled by the shop and is processed by Razorpay. An order is confirmed only after the payment is verified. The shop may cancel and refund an order if an item is unavailable or a pricing error is found.</p>
        <h2>4. Product information</h2>
        <p>Photographs are for illustration; actual pieces may differ slightly in appearance. Weights are approximate until the piece is weighed at billing.</p>
        <h2>5. Accounts</h2>
        <p>Keep your password confidential. You are responsible for activity under your account. We may deactivate accounts that are misused.</p>
        <h2>6. Reviews</h2>
        <p>Reviews must be honest and relate to your own experience. We approve reviews before publication and may reject or remove content that is abusive, misleading or off-topic.</p>
        <h2>7. Exchange, repairs and returns</h2>
        <p>These depend on the piece and are agreed with the shop at the time of purchase. Please ask us before you buy.</p>
        <h2>8. Governing law</h2>
        <p>These terms are governed by the laws of India. Disputes fall under the jurisdiction of the courts at {s.city}.</p>
        <h2>9. Contact</h2>
        <p>{s.shopName}{s.address ? `, ${s.address}` : ""}, {s.city}.{s.phone ? ` Phone: ${s.phone}.` : ""}{s.email ? ` Email: ${s.email}.` : ""}</p>
      </div>
    </>
  );
}
