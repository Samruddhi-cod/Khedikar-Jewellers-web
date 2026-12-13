"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { IconClose, IconMenu } from "../icons";

const ITEMS: [string, string, keyof Badges | null][] = [
  ["/admin", "Dashboard", null],
  ["/admin/products", "Products", null],
  ["/admin/categories", "Categories", null],
  ["/admin/rates", "Gold & silver rates", null],
  ["/admin/orders", "Orders", "orders"],
  ["/admin/enquiries", "Enquiries", "enquiries"],
  ["/admin/customers", "Customers", null],
  ["/admin/reviews", "Reviews", "reviews"],
  ["/admin/messages", "Contact messages", "messages"],
  ["/admin/content", "Website content", null],
  ["/admin/settings", "Shop information", null],
];
type Badges = { enquiries: number; reviews: number; messages: number; orders: number };

export function AdminNav({ adminName, badges }: { adminName: string; badges: Badges }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  async function logout() { await api("/api/admin/auth/logout", "POST"); router.push("/admin/login"); router.refresh(); }

  const links = (
    <nav className="flex flex-col gap-1 p-3" aria-label="Admin">
      {ITEMS.map(([h, l, b]) => (
        <Link key={h} href={h} onClick={() => setOpen(false)} aria-current={active(h) ? "page" : undefined}
          className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-semibold ${active(h) ? "bg-gold-500 text-velvet-950" : "text-ivory/85 hover:bg-white/10"}`}>
          {l}
          {b && badges[b] > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold text-velvet-800">{badges[b]}</span>}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      <div className="velvet-bg sticky top-0 z-40 flex items-center justify-between px-4 py-3 text-ivory lg:hidden">
        <b className="font-display text-lg" style={{ fontFamily: "var(--font-display)" }}>Khedikar Admin</b>
        <button aria-label="Menu" onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center">{open ? <IconClose /> : <IconMenu />}</button>
      </div>
      <aside className={`velvet-bg ${open ? "block" : "hidden"} text-ivory lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto`}>
        <div className="hidden px-5 pb-1 pt-6 lg:block">
          <b className="block font-display text-2xl text-gold-300" style={{ fontFamily: "var(--font-display)" }}>Khedikar</b>
          <span className="text-sm text-ivory/70">Admin dashboard</span>
        </div>
        {links}
        <div className="border-t border-white/10 p-4 text-sm">
          <p className="mb-2 text-ivory/70">Signed in as <b className="text-ivory">{adminName}</b></p>
          <div className="flex gap-2">
            <Link href="/" target="_blank" className="btn btn-ghost-light btn-sm">View site</Link>
            <button onClick={logout} className="btn btn-gold btn-sm">Log out</button>
          </div>
        </div>
      </aside>
    </>
  );
}
