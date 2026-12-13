"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CartDTO } from "@/lib/server/cart";
import { inr } from "@/lib/pricing";
import { api, Input, Submit, Textarea, useForm } from "./forms";
import { useToast } from "./toast";
import { useStore } from "./store";
import { IconTrash } from "./icons";
import { EmptyState, Notice } from "./ui";

type Profile = { name: string; phone: string; address: string; city: string; pincode: string };

declare global {
  interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

export function CartView({ cart, payments, profile }: { cart: CartDTO; payments: boolean; profile: Profile }) {
  const router = useRouter();
  const toast = useToast();
  const { setCartCount } = useStore();
  const [mode, setMode] = useState<"none" | "quote" | "pay">("none");
  const [done, setDone] = useState<string | null>(null);

  async function update(id: string, quantity: number) {
    try { await api(`/api/cart/${id}`, "PATCH", { quantity }); setCartCount(cart.lines.reduce((s, l) => s + (l.id === id ? quantity : l.quantity), 0)); router.refresh(); }
    catch (e) { toast.error((e as Error).message); }
  }
  async function remove(id: string) {
    try { await api(`/api/cart/${id}`, "DELETE"); setCartCount(cart.count - (cart.lines.find((l) => l.id === id)?.quantity ?? 0)); toast.success("Removed from cart"); router.refresh(); }
    catch (e) { toast.error((e as Error).message); }
  }

  const quote = useForm({
    action: (v) => api("/api/cart/quote", "POST", v),
    onDone: () => { setCartCount(0); setDone("quote"); router.refresh(); },
    success: "Quotation request sent",
  });
  const pay = useForm<{ razorpayOrderId: string; amount: number; keyId: string; orderNumber: string; name: string; phone: string; email: string }>({
    action: (v) => api("/api/checkout", "POST", v),
    onDone: async (o) => {
      if (!(await loadRazorpay()) || !window.Razorpay) return toast.error("Could not load the payment window. Check your connection.");
      const rz = new window.Razorpay({
        key: o.keyId, amount: o.amount, currency: "INR", name: "Khedikar Jewellers", order_id: o.razorpayOrderId, description: `Order ${o.orderNumber}`,
        prefill: { name: o.name, contact: o.phone, email: o.email }, theme: { color: "#3d1a78" },
        handler: async (r: Record<string, string>) => {
          try { await api("/api/checkout/verify", "POST", r); setCartCount(0); setDone(o.orderNumber); router.refresh(); }
          catch (e) { toast.error((e as Error).message); }
        },
      });
      rz.on("payment.failed", () => toast.error("Payment failed. You can try again."));
      rz.open();
    },
  });

  if (done) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <h2 className="h-display text-2xl">{done === "quote" ? "Quotation request sent" : "Payment received"}</h2>
        <p className="mt-3 text-muted">{done === "quote" ? "The shop will review your list and contact you with the final prices." : `Your order ${done} is confirmed. The shop will be in touch about delivery or pickup.`}</p>
        <Link href="/account" className="btn btn-primary mt-6">View in my account</Link>
      </div>
    );
  }
  if (!cart.lines.length) return <EmptyState title="Your cart is empty" text="Browse our designs and add the pieces you like." action={{ href: "/catalogue", label: "Browse the catalogue" }} />;

  const canPay = payments && cart.onRequestCount === 0 && !cart.unavailable && !cart.stale;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <ul className="space-y-4">
        {cart.lines.map((l) => (
          <li key={l.id} className="card flex gap-4 p-4">
            <Link href={`/catalogue/${l.product.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-tissue">
              {l.product.images[0] && <Image src={l.product.images[0].url} alt="" fill sizes="96px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <Link href={`/catalogue/${l.product.slug}`} className="font-display text-lg text-velvet-800" style={{ fontFamily: "var(--font-display)" }}>{l.product.name}</Link>
              <p className="text-sm text-muted">SKU {l.product.sku}{l.product.weightGrams ? ` · ${l.product.weightGrams} g` : ""}</p>
              {!l.product.inStock && <p className="text-sm font-semibold text-bad">Currently unavailable</p>}
              <p className="mt-1 font-semibold text-velvet-800">{l.unit != null ? inr(l.unit) : "Price on request"}</p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                <div className="flex items-center rounded-full border border-line" role="group" aria-label="Quantity">
                  <button className="h-9 w-9" aria-label="Decrease quantity" disabled={l.quantity <= 1} onClick={() => update(l.id, l.quantity - 1)}>−</button>
                  <span className="w-7 text-center text-sm font-semibold">{l.quantity}</span>
                  <button className="h-9 w-9" aria-label="Increase quantity" disabled={l.quantity >= 10} onClick={() => update(l.id, l.quantity + 1)}>+</button>
                </div>
                <button className="flex items-center gap-1 text-sm font-semibold text-bad hover:underline" onClick={() => remove(l.id)}><IconTrash width={16} height={16} /> Remove</button>
              </div>
            </div>
            <div className="hidden text-right font-bold text-velvet-800 sm:block">{l.lineTotal != null ? inr(l.lineTotal) : "—"}</div>
          </li>
        ))}
      </ul>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="card p-6">
          <h2 className="h-display text-xl">Order summary</h2>
          <dl className="mt-4 space-y-2 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Items</dt><dd>{cart.count}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Priced items total</dt><dd className="font-semibold">{inr(cart.subtotal)}</dd></div>
            {cart.onRequestCount > 0 && <div className="flex justify-between"><dt className="text-muted">Price on request</dt><dd>{cart.onRequestCount} item{cart.onRequestCount > 1 ? "s" : ""}</dd></div>}
          </dl>
          <p className="mt-3 border-t border-line pt-3 text-xs text-muted">Totals include making charge and GST and are estimates based on the shop&apos;s latest rate. The shop&apos;s final bill applies.</p>
        </div>
        {cart.stale && <Notice>Today&apos;s rate hasn&apos;t been updated yet, so online payment is paused. You can still request a quotation.</Notice>}
        {cart.onRequestCount > 0 && <Notice kind="info">Some pieces need a quotation (price on request). Send the cart to the shop and they&apos;ll reply with exact prices.</Notice>}

        {mode === "none" && (
          <div className="grid gap-3">
            {payments ? (
              <button className="btn btn-primary" disabled={!canPay} onClick={() => setMode("pay")}>Proceed to secure payment</button>
            ) : (
              <p className="rounded-xl bg-tissue p-3 text-sm text-muted">Online payment isn&apos;t enabled yet. Request a quotation and the shop will confirm your order.</p>
            )}
            <button className="btn btn-gold" onClick={() => setMode("quote")}>Request a quotation</button>
          </div>
        )}

        {mode === "quote" && (
          <form onSubmit={quote.submit} className="card space-y-4 p-6" noValidate>
            <h3 className="font-semibold text-velvet-800">Request a quotation</h3>
            <Input label="Name" name="name" defaultValue={profile.name} required error={quote.fields.name} />
            <Input label="Phone / WhatsApp" name="phone" type="tel" defaultValue={profile.phone} required error={quote.fields.phone} />
            <Textarea label="Notes (size, occasion, date needed…)" name="message" error={quote.fields.message} />
            <div className="flex gap-2"><Submit busy={quote.busy}>Send to shop</Submit><button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>Back</button></div>
          </form>
        )}

        {mode === "pay" && (
          <form onSubmit={pay.submit} className="card space-y-4 p-6" noValidate>
            <h3 className="font-semibold text-velvet-800">Delivery details</h3>
            <Input label="Name" name="name" defaultValue={profile.name} required error={pay.fields.name} />
            <Input label="Phone" name="phone" type="tel" defaultValue={profile.phone} required error={pay.fields.phone} />
            <Textarea label="Address" name="address" defaultValue={profile.address} required error={pay.fields.address} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="City" name="city" defaultValue={profile.city} required error={pay.fields.city} />
              <Input label="Pincode" name="pincode" inputMode="numeric" defaultValue={profile.pincode} required error={pay.fields.pincode} />
            </div>
            <Input label="Note (optional)" name="note" error={pay.fields.note} />
            <div className="flex gap-2"><Submit busy={pay.busy}>Pay {inr(cart.subtotal)}</Submit><button type="button" className="btn btn-ghost" onClick={() => setMode("none")}>Back</button></div>
          </form>
        )}
      </aside>
    </div>
  );
}
