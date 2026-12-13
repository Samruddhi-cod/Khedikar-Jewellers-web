/** Builds a wa.me link from the shop's number (editable in admin). Returns null when no number is configured. */
export function whatsappLink(number: string | null | undefined, text: string): string | null {
  let d = String(number ?? "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = "91" + d;
  if (d.length < 11 || d.length > 15) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

export function productWhatsAppText(p: { name: string; sku: string }, siteUrl: string, slug: string, priceLine?: string) {
  return [
    `Hello Khedikar Jewellers, I am interested in this piece:`,
    `${p.name} (SKU: ${p.sku})`,
    priceLine ?? "",
    `${siteUrl.replace(/\/$/, "")}/catalogue/${slug}`,
    `Please share the details.`,
  ]
    .filter(Boolean)
    .join("\n");
}
