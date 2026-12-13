import { getShop } from "@/lib/server/settings";
import { AdminTitle } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { cloudinaryConfigured } from "@/lib/server/storage";
import { razorpayConfigured } from "@/lib/server/razorpay";
import { Notice } from "@/components/ui";

export const metadata = { title: "Shop information" };

export default async function AdminSettings() {
  const shop = await getShop();
  return (
    <>
      <AdminTitle title="Shop information" sub="Everything here appears on the public website — contact page, footer, WhatsApp buttons and maps." />
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        <Notice kind={cloudinaryConfigured() ? "ok" : "info"}>Image storage: {cloudinaryConfigured() ? "Cloudinary connected" : "using local disk (set CLOUDINARY_* in .env for production)"}</Notice>
        <Notice kind={razorpayConfigured() ? "ok" : "info"}>Online payments: {razorpayConfigured() ? "Razorpay enabled" : "disabled (set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to enable)"}</Notice>
      </div>
      <SettingsForm shop={shop} />
    </>
  );
}
