"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/client";
import { useToast } from "./toast";

type Init = {
  user: { id: string; name: string; email: string } | null;
  cartCount: number;
  wishlist: string[];
  whatsapp: string | null;
  siteUrl: string;
};
type Store = Init & {
  toggleWishlist: (productId: string) => Promise<void>;
  addToCart: (productId: string, qty?: number) => Promise<boolean>;
  setCartCount: (n: number) => void;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("StoreProvider missing");
  return c;
};

/** Holds the logged-in user plus cart/wishlist state so buttons update instantly across the page. */
export function StoreProvider({ init, children }: { init: Init; children: ReactNode }) {
  const [cartCount, setCartCount] = useState(init.cartCount);
  const [wishlist, setWishlist] = useState(init.wishlist);
  const toast = useToast();
  const router = useRouter();

  const needLogin = useCallback(() => {
    toast.info("Please log in first");
    router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  }, [router, toast]);

  const toggleWishlist = useCallback(async (productId: string) => {
    if (!init.user) return needLogin();
    try {
      const r = await api<{ wishlisted: boolean }>("/api/wishlist", "POST", { productId });
      setWishlist((w) => (r.wishlisted ? [...w, productId] : w.filter((x) => x !== productId)));
      toast.success(r.wishlisted ? "Saved to your wishlist" : "Removed from wishlist");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not update wishlist");
    }
  }, [init.user, needLogin, router, toast]);

  const addToCart = useCallback(async (productId: string, qty = 1) => {
    if (!init.user) { needLogin(); return false; }
    try {
      const r = await api<{ cartCount: number }>("/api/cart", "POST", { productId, quantity: qty });
      setCartCount(r.cartCount);
      toast.success("Added to your cart");
      return true;
    } catch (e) {
      toast.error(e instanceof ApiClientError ? e.message : "Could not add to cart");
      return false;
    }
  }, [init.user, needLogin, toast]);

  return <Ctx.Provider value={{ ...init, cartCount, wishlist, toggleWishlist, addToCart, setCartCount }}>{children}</Ctx.Provider>;
}
