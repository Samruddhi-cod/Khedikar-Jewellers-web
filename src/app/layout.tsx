import type { Metadata, Viewport } from "next";
import { Rozha_One, Mukta } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast";

const rozha = Rozha_One({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-rozha", display: "swap" });
const mukta = Mukta({ weight: ["400", "500", "600", "700"], subsets: ["latin", "devanagari"], variable: "--font-mukta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Khedikar Jewellers — Gold & Silver Jewellery, Sakoli", template: "%s | Khedikar Jewellers" },
  description: "Gold and silver jewellery billed at today's rate. Browse designs, check live rates and visit our showroom in Sakoli.",
  openGraph: { siteName: "Khedikar Jewellers", type: "website", images: ["/img/laxmi.jpg"] },
};
export const viewport: Viewport = { themeColor: "#3d1a78", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${rozha.variable} ${mukta.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
