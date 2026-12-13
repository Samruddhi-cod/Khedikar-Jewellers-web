import Link from "next/link";
import { IconStar } from "./icons";
import { ON_REQUEST_TEXT, inr, type ProductPrice } from "@/lib/pricing";

export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex text-gold-500" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <IconStar key={i} filled={i <= Math.round(value)} width={size} height={size} />)}
    </span>
  );
}

export function SectionHead({ eyebrow, title, sub, action, center }: { eyebrow?: string; title: string; sub?: string; action?: { href: string; label: string }; center?: boolean }) {
  return (
    <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 ${center ? "flex-col items-center text-center" : ""}`}>
      <div className={center ? "flex flex-col items-center" : ""}>
        {eyebrow && <span className="eyebrow mb-2">{eyebrow}</span>}
        <h2 className="h-display text-3xl sm:text-4xl">{title}</h2>
        {sub && <p className="mt-2 max-w-2xl text-muted">{sub}</p>}
      </div>
      {action && <Link href={action.href} className="btn btn-ghost btn-sm">{action.label} →</Link>}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-tissue text-gold-600">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18" /></svg>
      </div>
      <h3 className="h-display text-xl">{title}</h3>
      {text && <p className="max-w-md text-muted">{text}</p>}
      {action && <Link href={action.href} className="btn btn-primary mt-2">{action.label}</Link>}
    </div>
  );
}

export function PageHero({ title, sub, crumb }: { title: string; sub?: string; crumb?: string }) {
  return (
    <div className="velvet-bg relative overflow-hidden text-ivory">
      <div className="motif absolute inset-0 opacity-60" aria-hidden />
      <div className="container-x relative py-12 sm:py-16">
        {crumb && <p className="mb-2 text-sm text-gold-300">Home / {crumb}</p>}
        <h1 className="rise font-display text-4xl sm:text-5xl" style={{ fontFamily: "var(--font-display)" }}>{title}</h1>
        {sub && <p className="rise rise-2 mt-3 max-w-2xl text-lg text-ivory/80">{sub}</p>}
      </div>
    </div>
  );
}

export function PriceTag({ price, stale, size = "md" }: { price: ProductPrice; stale?: boolean; size?: "md" | "lg" }) {
  if (price.status === "on_request") {
    return <span className={`font-semibold text-velvet-700 ${size === "lg" ? "text-lg" : "text-[15px]"}`}>{ON_REQUEST_TEXT[price.reason]}</span>;
  }
  return (
    <span className="flex flex-col">
      <span className={`font-bold text-velvet-800 ${size === "lg" ? "text-3xl" : "text-lg"}`}>{inr(price.total)}</span>
      {stale && <span className="text-xs font-medium text-warn">Rate not updated today — confirm with shop</span>}
    </span>
  );
}

export function Notice({ kind = "warn", children }: { kind?: "warn" | "info" | "ok"; children: React.ReactNode }) {
  const c = kind === "warn" ? "bg-warn-bg text-warn" : kind === "ok" ? "bg-green-50 text-ok" : "bg-tissue text-velvet-800";
  return <div className={`rounded-xl px-4 py-3 text-[15px] font-medium ${c}`}>{children}</div>;
}
