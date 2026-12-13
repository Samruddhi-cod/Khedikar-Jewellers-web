/**
 * Seed: categories, the 16 sample designs from the original website, shop settings (no invented contact details)
 * and the first admin account (from ADMIN_EMAIL / ADMIN_PASSWORD).
 *
 * Deliberately NOT seeded: metal rates, prices, weights, reviews, customers, phone/address.
 * The reference site only had drawings/sample entries, so products start as "price on request" until the
 * owner enters weight, purity and making charge in the admin dashboard.
 */
import "dotenv/config";
import { PrismaClient, MetalType } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const slugify = (s: string) => s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-");

const categories: { name: string; nameMr: string; description: string }[] = [
  { name: "Gold Necklaces", nameMr: "सोन्याचे हार", description: "Haar and necklaces in gold for weddings and festivals." },
  { name: "Mangalsutra", nameMr: "मंगळसूत्र", description: "Vati and daily-wear mangalsutra." },
  { name: "Bangles", nameMr: "बांगड्या", description: "Tode, patlya and bajuband." },
  { name: "Earrings", nameMr: "कर्णभूषणे", description: "Jhumke, bugadi and studs." },
  { name: "Nath", nameMr: "नथ", description: "Traditional Maharashtrian nath." },
  { name: "Rings", nameMr: "अंगठी", description: "Ladies and gents rings." },
  { name: "Thushi", nameMr: "ठुशी", description: "Close-fitting choker of gold beads." },
  { name: "Kolhapuri Saaj", nameMr: "कोल्हापुरी साज", description: "The classic Kolhapuri saaj necklace." },
  { name: "Mohan Mala", nameMr: "मोहन माळ", description: "Long multi-strand chain of round gold beads." },
  { name: "Laxmi Haar", nameMr: "लक्ष्मी हार", description: "Haar of coins stamped with Goddess Laxmi." },
  { name: "Silver Jewellery", nameMr: "चांदीचे दागिने", description: "Silver jewellery and gifts." },
  { name: "Anklets", nameMr: "पैंजण", description: "Silver anklets, plain or with ghungroo." },
  { name: "Toe Rings", nameMr: "जोडवी", description: "Silver toe rings in pairs." },
  { name: "Pooja Articles", nameMr: "पूजेची भांडी", description: "Silver pooja articles and gifts." },
];

// [name, marathi, category, metal, description, image, featured]
const products: [string, string, string, MetalType, string, string, boolean][] = [
  ["Thushi", "ठुशी", "Thushi", "GOLD", "Close-fitting choker of tightly strung gold beads.", "thushi.jpg", true],
  ["Kolhapuri Saaj", "कोल्हापुरी साज", "Kolhapuri Saaj", "GOLD", "Necklace of small symbolic pendants around a central stone.", "saaj.jpg", true],
  ["Mohan Mala", "मोहन माळ", "Mohan Mala", "GOLD", "Long multi-strand chain of round gold beads.", "mohan.jpg", false],
  ["Laxmi Haar", "लक्ष्मी हार", "Laxmi Haar", "GOLD", "Long haar of coins stamped with Goddess Laxmi.", "laxmi.jpg", true],
  ["Putli Haar", "पुतळी हार", "Gold Necklaces", "GOLD", "Flat gold coins strung on silk thread.", "putli.jpg", false],
  ["Vati Mangalsutra", "वाटी मंगळसूत्र", "Mangalsutra", "GOLD", "Black beads with two gold vatis, short or long.", "vati.jpg", true],
  ["Daily Wear Mangalsutra", "मंगळसूत्र", "Mangalsutra", "GOLD", "Light chain with a small pendant for everyday use.", "daily-mangal.jpg", false],
  ["Tode", "तोडे", "Bangles", "GOLD", "Thick carved bangles, usually worn as a pair.", "tode.jpg", true],
  ["Patlya", "पाटल्या", "Bangles", "GOLD", "Broad flat bangles worn with green glass chuda.", "patlya.jpg", false],
  ["Bajuband", "बाजूबंद", "Bangles", "GOLD", "Armlet for weddings and festivals.", "bajuband.jpg", false],
  ["Nath", "नथ", "Nath", "GOLD", "Pearl and stone nose ring, clip-on or pierced.", "nath.jpg", true],
  ["Bugadi", "बुगडी", "Earrings", "GOLD", "Small studs for the upper ear.", "bugadi.jpg", false],
  ["Jhumke", "झुमके", "Earrings", "GOLD", "Bell-shaped drop earrings in several sizes.", "jhumke.jpg", true],
  ["Ladies Ring", "अंगठी", "Rings", "GOLD", "Plain, stone-set and name rings.", "ladies-ring.jpg", false],
  ["Gents Ring", "अंगठी", "Rings", "GOLD", "Heavier bands, with or without a stone.", "gents-ring.jpg", false],
  ["Painjan", "पैंजण", "Anklets", "SILVER", "Silver anklets, plain or with ghungroo.", "painjan.jpg", false],
  ["Jodvi", "जोडवी", "Toe Rings", "SILVER", "Silver toe rings in pairs.", "jodvi.jpg", false],
  ["Pooja Articles", "पूजेची भांडी", "Pooja Articles", "SILVER", "Silver diyas, bowls, coins and idols for gifting.", "pooja.jpg", false],
];

async function main() {
  const catIds: Record<string, string> = {};
  for (const [i, c] of categories.entries()) {
    const row = await db.category.upsert({
      where: { slug: slugify(c.name) },
      create: { ...c, slug: slugify(c.name), sortOrder: i },
      update: {},
    });
    catIds[c.name] = row.id;
  }

  let n = 0;
  for (const [name, nameMr, cat, metal, description, img, featured] of products) {
    const slug = slugify(name);
    if (await db.product.findUnique({ where: { slug } })) continue;
    n++;
    await db.product.create({
      data: {
        sku: `KJ-${String(n).padStart(3, "0")}-${slug.toUpperCase().slice(0, 6).replace(/-/g, "")}`,
        name, nameMr, slug, description, metalType: metal, categoryId: catIds[cat], isFeatured: featured,
        images: { create: [{ url: `/img/${img}`, alt: `${name} — sample image`, sortOrder: 0 }] },
      },
    });
  }

  await db.shopSettings.upsert({
    where: { id: "shop" },
    create: {
      id: "shop",
      ownerName: "Rupesh Khedikar",
      phone: "9011878002",
      whatsapp: "919011878002",
      email: "khedikarrupesh@gmail.com",
      address: "Near LIC Office, Main Road",
      city: "Sakoli",
      openingHours: "10:15 am to 8:00 pm",
      mapUrl: "https://share.google/bbS1D2P4nlWhdtuDc",
      about:
        "Khedikar Jewellers sells gold and silver jewellery for weddings, festivals and everyday wear. Walk in to see designs in hand, check the day's rate, and get a clear bill with weight, purity and making charge listed separately.",
    },
    update: {},
  });

  if ((await db.contentBlock.count({ where: { kind: "SHOWROOM" } })) === 0) {
    await db.contentBlock.createMany({
      data: [
        { kind: "SHOWROOM", title: "Showroom front", subtitle: "Main Road, near the LIC office, Sakoli", imageUrl: "/shop/showroom-front.webp", sortOrder: 0 },
        { kind: "SHOWROOM", title: "Entrance", imageUrl: "/shop/showroom-arch.webp", sortOrder: 1 },
        { kind: "SHOWROOM", title: "From the road", imageUrl: "/shop/showroom-street.webp", sortOrder: 2 },
      ],
    });
  }

  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const exists = await db.admin.findUnique({ where: { email } });
    if (!exists) {
      await db.admin.create({
        data: { email, name: process.env.ADMIN_NAME || "Shop Owner", passwordHash: await bcrypt.hash(password, 12) },
      });
      console.log(`Created admin ${email}`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin created. Run `npm run admin:create`.");
  }
  console.log(`Seeded ${categories.length} categories and ${n} new products.`);
}

main().finally(() => db.$disconnect());
