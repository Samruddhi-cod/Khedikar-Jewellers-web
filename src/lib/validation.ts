import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional());
const optNum = (min = 0, max = 1e9) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().finite().min(min).max(max).nullable().optional(),
  );
const phone = z
  .string()
  .trim()
  .regex(/^[+0-9][0-9\s-]{6,17}$/, "Enter a valid phone number");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100)
  .regex(/[A-Za-z]/, "Password needs a letter")
  .regex(/[0-9]/, "Password needs a number");

export const registerSchema = z.object({
  name: text(80).min(2, "Enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  phone: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()),
  password: passwordSchema,
});
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(100),
});
export const profileSchema = z.object({
  name: text(80).min(2),
  phone: optText(20),
  address: optText(300),
  city: optText(80),
  pincode: z.preprocess((v) => (v === "" ? null : v), z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits").nullable().optional()),
});
export const passwordChangeSchema = z.object({ current: z.string().min(1).max(100), next: passwordSchema });

export const calcSchema = z.object({
  metal: z.enum(["GOLD_24K", "GOLD_22K", "GOLD_20K", "GOLD_18K", "SILVER"]),
  weight: z.coerce.number({ error: "Enter the weight" }).positive("Weight must be more than 0").max(100000, "Weight is too large"),
  /** Gold: making charge as % of metal value. */
  makingPercent: z.coerce.number({ error: "Enter the making charge" }).min(0, "Cannot be negative").max(100, "Making charge cannot exceed 100%").optional(),
  /** Silver: making charge in ₹ per gram (e.g. ₹100/g → 2 g = ₹200). */
  makingPerGram: z.coerce.number({ error: "Enter the making charge" }).min(0, "Cannot be negative").max(100000, "Making charge is too large").optional(),
  gstPercent: z.coerce.number().min(0, "Cannot be negative").max(30, "GST cannot exceed 30%"),
  /** Add the shop's hallmarking charge (+ its GST). Gold only; ignored for silver. */
  includeHallmark: z.boolean().default(true),
  /** Number of gold pieces — hallmarking is charged on each piece. */
  pieces: z.coerce.number({ message: "Enter the number of pieces" }).int("Whole pieces only").min(1, "At least 1 piece").max(100, "Up to 100 pieces").default(1),
}).superRefine((d, ctx) => {
  if (d.metal === "SILVER") {
    if (d.makingPerGram == null && d.makingPercent == null) ctx.addIssue({ code: "custom", path: ["makingPerGram"], message: "Enter the making charge per gram" });
  } else if (d.makingPercent == null) {
    ctx.addIssue({ code: "custom", path: ["makingPercent"], message: "Enter the making charge" });
  }
});

export const enquirySchema = z.object({
  type: z.enum(["PRODUCT", "CUSTOM", "GENERAL"]).default("GENERAL"),
  productId: z.string().max(40).optional().nullable(),
  name: text(80).min(2, "Enter your name"),
  phone,
  email: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().toLowerCase().email().max(120).optional()),
  message: text(1500).min(5, "Tell us a little more"),
});
export const contactSchema = z.object({
  name: text(80).min(2, "Enter your name"),
  phone: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()),
  email: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().toLowerCase().email().max(120).optional()),
  message: text(2000).min(5, "Please write a message"),
  /** honeypot — real users never fill this */
  website: z.string().max(0).optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  topic: z.enum(["QUALITY", "STORE", "SERVICE"]),
  categoryId: z.preprocess((v) => (v === "" ? null : v), z.string().max(40).nullable().optional()),
  itemBought: optText(60),
  body: text(600).min(10, "Please write at least 10 characters"),
});

export const checkoutSchema = z.object({
  name: text(80).min(2),
  phone,
  address: text(300).min(5, "Enter your delivery address"),
  city: text(80).min(2),
  pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits"),
  note: optText(500),
});
export const quoteSchema = z.object({
  name: text(80).min(2),
  phone,
  message: optText(1000),
});

export const productSchema = z
  .object({
    name: text(120).min(2),
    nameMr: optText(120),
    sku: text(40).min(2).regex(/^[A-Za-z0-9._-]+$/, "SKU: letters, numbers, . _ - only"),
    description: text(3000).min(5),
    categoryId: z.string().min(1, "Choose a category"),
    metalType: z.enum(["GOLD", "SILVER", "OTHER"]),
    purityKarat: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().refine((n) => [24, 22, 20, 18].includes(n), "Use 24, 22, 20 or 18").nullable()),
    purityLabel: optText(40),
    weightGrams: optNum(0.001, 100000),
    makingChargeType: z.enum(["PERCENT", "FLAT"]),
    makingCharge: optNum(0, 1e7),
    fixedPrice: optNum(1, 1e9),
    inStock: z.boolean(),
    stockQuantity: z.coerce.number().int().min(0).max(100000),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
  })
  .refine((p) => p.makingChargeType !== "PERCENT" || p.makingCharge == null || p.makingCharge <= 100, {
    path: ["makingCharge"],
    message: "Percent cannot exceed 100",
  })
  .refine((p) => p.metalType !== "GOLD" || p.purityKarat != null || p.fixedPrice != null, {
    path: ["purityKarat"],
    message: "Choose gold purity (or set a fixed price)",
  });

export const categorySchema = z.object({
  name: text(80).min(2),
  nameMr: optText(80),
  description: optText(500),
  imageUrl: optText(500),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

const rateField = z.preprocess(
  (v) => (v === "" || v == null ? undefined : Number(v)),
  z.number().positive("Must be more than 0").max(100000000).optional(),
);
export const ratesSchema = z
  .object({ GOLD_24K: rateField, GOLD_22K: rateField, GOLD_20K: rateField, GOLD_18K: rateField, SILVER: rateField, note: optText(120) })
  .refine((r) => r.GOLD_24K || r.GOLD_22K || r.GOLD_20K || r.GOLD_18K || r.SILVER, { message: "Enter at least one rate" });

export const settingsSchema = z.object({
  shopName: text(80).min(2),
  shopNameMr: text(80).min(1),
  ownerName: optText(80),
  phone: optText(20),
  whatsapp: z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().trim().regex(/^[+0-9][0-9\s-]{8,17}$/, "Enter a valid WhatsApp number").nullable().optional(),
  ),
  email: z.preprocess((v) => (v === "" ? null : v), z.string().trim().email().max(120).nullable().optional()),
  address: optText(300),
  city: text(60).min(1),
  openingHours: optText(160),
  mapUrl: z.preprocess((v) => (v === "" ? null : v), z.string().trim().url().startsWith("https://", "Must start with https://").max(500).nullable().optional()),
  mapEmbedUrl: z.preprocess((v) => (v === "" ? null : v), z.string().trim().url().startsWith("https://", "Must start with https://").max(1000).nullable().optional()),
  about: optText(1500),
  defaultGstPercent: z.coerce.number().min(0).max(30),
  hallmarkCharge: z.coerce.number().min(0, "Cannot be negative").max(10000),
  hallmarkGstPercent: z.coerce.number().min(0, "Cannot be negative").max(30),
  heroTitle: optText(120),
  heroSubtitle: optText(300),
  promoText: optText(200),
});

export const contentBlockSchema = z.object({
  kind: z.enum(["BANNER", "GALLERY", "PROMO", "SHOWROOM"]),
  title: optText(120),
  subtitle: optText(300),
  imageUrl: optText(500),
  linkUrl: optText(300),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const adminLoginSchema = loginSchema;
export const replySchema = z.object({ body: text(800).min(2) });
