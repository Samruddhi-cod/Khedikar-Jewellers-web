import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomer } from "@/lib/server/auth";
import { getCart } from "@/lib/server/cart";
import { razorpayConfigured } from "@/lib/server/razorpay";
import { db } from "@/lib/server/db";
import { PageHero } from "@/components/ui";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Shopping Cart" };

export default async function CartPage() {
  const user = await getCustomer();
  if (!user) redirect("/login?next=/cart");
  const [cart, profile] = await Promise.all([getCart(user.id), db.user.findUniqueOrThrow({ where: { id: user.id } })]);
  return (
    <>
      <PageHero crumb="Cart" title="Your cart" />
      <div className="container-x py-10">
        <CartView
          cart={JSON.parse(JSON.stringify(cart))}
          payments={razorpayConfigured()}
          profile={{ name: profile.name, phone: profile.phone ?? "", address: profile.address ?? "", city: profile.city ?? "", pincode: profile.pincode ?? "" }}
        />
      </div>
    </>
  );
}
