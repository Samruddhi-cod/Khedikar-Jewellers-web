import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomer } from "@/lib/server/auth";
import { AuthForm } from "@/components/auth-form";
import { safeNext } from "@/lib/safe-next";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCustomer()) redirect(safeNext(next, "/account"));
  return <AuthShell title="Welcome back" sub="Log in to see your cart, wishlist and orders."><AuthForm mode="login" next={next} /></AuthShell>;
}
