"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { IconCart, IconClose, IconHeart, IconMenu, IconUser } from "./icons";
import { useStore } from "./store";
import { api } from "@/lib/client";
import { useToast } from "./toast";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/collections", label: "Collections" },
  { href: "/catalogue", label: "Catalogue" },
  { href: "/rates", label: "Rates" },
  { href: "/calculator", label: "Calculator" },
  { href: "/showroom", label: "Showroom" },
  { href: "/about", label: "About" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export function Header({ shopName, shopNameMr }: { shopName: string; shopNameMr: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user, cartCount, wishlist } = useStore();
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));

  async function logout() {
    await api("/api/auth/logout", "POST");
    toast.success("Logged out");
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ivory/95 backdrop-blur">
      <div className="container-x flex h-[68px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <Image src="/logo.png" alt="" width={44} height={44} priority className="h-11 w-11 rounded-full border border-gold-400/50 bg-white object-cover shadow-soft" />
          <span className="leading-tight">
            <b className="block whitespace-nowrap font-display text-[17px] text-velvet-800 sm:text-xl" style={{ fontFamily: "var(--font-display)" }}>{shopName}</b>
            <span className="block text-sm text-gold-600">{shopNameMr}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 xl:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
              className={`rounded-full px-3.5 py-2 text-[15px] font-semibold transition ${active(n.href) ? "bg-velvet-700 text-ivory" : "text-velvet-800 hover:bg-tissue"}`}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link href="/wishlist" aria-label="Wishlist" className="relative grid h-11 w-11 place-items-center rounded-full text-velvet-800 hover:bg-tissue">
            <IconHeart />
            {wishlist.length > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-velvet-950">{wishlist.length}</span>}
          </Link>
          <Link href="/cart" aria-label="Cart" className="relative grid h-11 w-11 place-items-center rounded-full text-velvet-800 hover:bg-tissue">
            <IconCart />
            {cartCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-velvet-950">{cartCount}</span>}
          </Link>
          {user ? (
            <Link href="/account" className="btn btn-ghost btn-sm hidden sm:inline-flex"><IconUser width={18} height={18} />{user.name.split(" ")[0]}</Link>
          ) : (
            <Link href="/login" className="btn btn-primary btn-sm hidden sm:inline-flex">Login</Link>
          )}
          <button className="grid h-11 w-11 place-items-center rounded-full text-velvet-800 hover:bg-tissue xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-line bg-ivory xl:hidden" aria-label="Mobile">
          <div className="container-x grid gap-1 py-3">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
                className={`rounded-xl px-4 py-3 text-base font-semibold ${active(n.href) ? "bg-velvet-700 text-ivory" : "text-velvet-800 hover:bg-tissue"}`}>{n.label}</Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3">
              {user ? (
                <>
                  <Link href="/account" onClick={() => setOpen(false)} className="btn btn-ghost">My account</Link>
                  <button onClick={logout} className="btn btn-primary">Log out</button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="btn btn-ghost">Login</Link>
                  <Link href="/register" onClick={() => setOpen(false)} className="btn btn-primary">Register</Link>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
