"use client";
import { useState } from "react";
import { api, Input, Submit, Textarea, useForm } from "./forms";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const f = useForm({
    action: (v) => api("/api/contact", "POST", v),
    onDone: () => setSent(true),
    success: "Message sent",
  });
  if (sent) return <p className="rounded-xl bg-green-50 p-4 font-medium text-ok">Thank you — your message has been received. We&apos;ll reply as soon as we can.</p>;
  return (
    <form onSubmit={f.submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Your name" name="name" required error={f.fields.name} autoComplete="name" />
        <Input label="Phone (optional)" name="phone" type="tel" error={f.fields.phone} autoComplete="tel" />
      </div>
      <Input label="Email (optional)" name="email" type="email" error={f.fields.email} autoComplete="email" help="Give a phone number or email so we can reply." />
      {/* honeypot: hidden from people, bots fill it */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <Textarea label="Message" name="message" required error={f.fields.message} maxLength={2000} />
      <Submit busy={f.busy}>Send message</Submit>
    </form>
  );
}
