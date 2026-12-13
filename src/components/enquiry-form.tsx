"use client";
import { useState } from "react";
import { api, Input, Submit, Textarea, useForm } from "./forms";
import { useStore } from "./store";

/** Product / custom jewellery / general enquiry. Saved in the database and visible to the shop in the admin dashboard. */
export function EnquiryForm({ productId, type = "GENERAL", defaultMessage = "" }: { productId?: string; type?: "PRODUCT" | "CUSTOM" | "GENERAL"; defaultMessage?: string }) {
  const { user } = useStore();
  const [sent, setSent] = useState(false);
  const f = useForm({
    action: (v) => api("/api/enquiries", "POST", { ...v, type, productId: productId ?? null }),
    onDone: () => setSent(true),
    success: "Enquiry sent — the shop will contact you soon",
  });
  if (sent) return <p className="rounded-xl bg-green-50 p-4 font-medium text-ok">Thank you! Your enquiry has been received. The shop will get back to you on the phone number you gave.</p>;
  return (
    <form onSubmit={f.submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Your name" name="name" defaultValue={user?.name} required error={f.fields.name} autoComplete="name" />
        <Input label="Phone / WhatsApp" name="phone" type="tel" required error={f.fields.phone} autoComplete="tel" />
      </div>
      <Input label="Email (optional)" name="email" type="email" defaultValue={user?.email} error={f.fields.email} autoComplete="email" />
      <Textarea label="Your message" name="message" required defaultValue={defaultMessage} error={f.fields.message} maxLength={1500} />
      <Submit busy={f.busy}>Send enquiry</Submit>
    </form>
  );
}
