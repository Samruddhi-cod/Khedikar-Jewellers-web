import { getCustomer } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getShop, siteUrl } from "@/lib/server/settings";
import { getRates } from "@/lib/server/rates";
import { StoreProvider } from "@/components/store";
import { RateStrip } from "@/components/rate-widgets";
import { Header } from "@/components/header";
import { Footer, WhatsAppFloat } from "@/components/footer";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [user, shop, snap] = await Promise.all([getCustomer(), getShop(), getRates()]);
  const [cart, wish] = user
    ? await Promise.all([
        db.cartItem.aggregate({ where: { cart: { userId: user.id } }, _sum: { quantity: true } }),
        db.wishlistItem.findMany({ where: { wishlist: { userId: user.id } }, select: { productId: true } }),
      ])
    : [null, []];
  return (
    <StoreProvider
      init={{
        user: user ? { id: user.id, name: user.name, email: user.email } : null,
        cartCount: cart?._sum.quantity ?? 0,
        wishlist: wish.map((w) => w.productId),
        whatsapp: shop.whatsapp,
        siteUrl: siteUrl(),
      }}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <RateStrip snap={snap} />
      <Header shopName={shop.shopName} shopNameMr={shop.shopNameMr} />
      <main id="main">{children}</main>
      <Footer shop={shop} />
      <WhatsAppFloat shop={shop} />
    </StoreProvider>
  );
}
