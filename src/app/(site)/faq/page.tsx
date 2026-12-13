import Link from "next/link";
import type { Metadata } from "next";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Frequently Asked Questions" };

const FAQ: [string, React.ReactNode][] = [
  ["How are the prices on this website calculated?", <>Each piece&apos;s price = (today&apos;s metal rate per gram × weight) + making charge + GST. The weight, purity and making charge are set by the shop for each piece, and the rate comes from the daily rate the shop enters. You can see the full breakdown on every product page.</>],
  ["Why does a product say “Price on request”?", <>Some pieces don&apos;t yet have a confirmed weight or making charge on the website, and we never guess a price. Send an enquiry or request a quotation and the shop will reply with the exact figure.</>],
  ["How often are gold and silver rates updated?", <>The shop enters the rate each day. The <Link href="/rates" className="text-velvet-700 underline">rates page</Link> shows when it was last updated. If today&apos;s rate hasn&apos;t been entered yet, the website says so and asks you to contact the shop.</>],
  ["Is the calculator result my final price?", <>No. It&apos;s an estimate. The final bill depends on the exact weight, purity, the design&apos;s making charge and the rate on the day you buy.</>],
  ["Can I buy online?", <>You can add pieces to your cart and request a quotation. Online payment is available only when the shop has switched on secure Razorpay payments. If it is not enabled, the cart sends your list to the shop as a quotation request.</>],
  ["How do I order custom jewellery?", <>Use the custom enquiry form on the <Link href="/contact" className="text-velvet-700 underline">contact page</Link> or message the shop on WhatsApp with a photo or sketch.</>],
  ["Do I need an account?", <>You can browse, check rates, use the calculator and send enquiries without one. An account is needed for the cart, wishlist, order history and writing a review.</>],
  ["How do reviews work?", <>Registered customers can post one review. The shop approves reviews before they appear publicly. Posting again replaces your earlier review.</>],
  ["What about exchange, repairs or returns?", <>Policies depend on the piece. Please ask the shop directly — contact details are on the <Link href="/contact" className="text-velvet-700 underline">contact page</Link>.</>],
];

export default function FaqPage() {
  return (
    <>
      <PageHero crumb="FAQ" title="Frequently asked questions" />
      <div className="container-x max-w-3xl space-y-3 py-12">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group p-5 open:shadow-soft">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-velvet-800">
              {q}<span className="text-xl text-gold-600 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-ink/85">{a}</p>
          </details>
        ))}
      </div>
    </>
  );
}
