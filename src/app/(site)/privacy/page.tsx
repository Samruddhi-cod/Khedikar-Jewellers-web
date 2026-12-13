import type { Metadata } from "next";
import { getShop } from "@/lib/server/settings";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const s = await getShop();
  return (
    <>
      <PageHero crumb="Privacy" title="Privacy policy" />
      <div className="container-x prose-doc max-w-3xl py-12">
        <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm font-medium text-warn">This is a plain-language starter policy. Have it reviewed by a legal adviser before you launch commercially.</p>
        <p>{s.shopName} (&ldquo;we&rdquo;) respects your privacy. This page explains what information this website collects and how it is used.</p>
        <h2>Information we collect</h2>
        <ul>
          <li><b>Account details:</b> name, email, phone number and an encrypted (hashed) password when you register.</li>
          <li><b>Profile and order details:</b> delivery address, city, pincode and order history.</li>
          <li><b>Enquiries and messages:</b> what you send through contact, quotation and product enquiry forms.</li>
          <li><b>Reviews:</b> your rating and review text. Only your first name and last initial are shown publicly.</li>
        </ul>
        <h2>How we use it</h2>
        <ul>
          <li>To run your account, cart, wishlist and orders.</li>
          <li>To reply to enquiries and quotation requests.</li>
          <li>To keep the website secure and prevent spam or misuse.</li>
        </ul>
        <p>We do not sell your personal information.</p>
        <h2>Cookies</h2>
        <p>We use only a secure session cookie to keep you logged in. We do not use advertising cookies.</p>
        <h2>Third-party services</h2>
        <ul>
          <li><b>Razorpay</b> processes online payments when enabled. We never see or store your card or UPI details.</li>
          <li><b>Cloudinary</b> may host product images.</li>
          <li><b>WhatsApp</b> and <b>Google Maps</b> open in their own apps/sites when you tap those buttons and follow their policies.</li>
        </ul>
        <h2>Your choices</h2>
        <p>You can update your profile from your account page. To have your account or data deleted, contact us{s.email ? ` at ${s.email}` : s.phone ? ` on ${s.phone}` : ""}.</p>
        <h2>Contact</h2>
        <p>{s.shopName}{s.address ? `, ${s.address}` : ""}, {s.city}.{s.phone ? ` Phone: ${s.phone}.` : ""}{s.email ? ` Email: ${s.email}.` : ""}</p>
      </div>
    </>
  );
}
