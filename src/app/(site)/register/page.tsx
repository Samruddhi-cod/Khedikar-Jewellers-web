import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomer } from "@/lib/server/auth";
import { AuthForm } from "@/components/auth-form";
import { safeNext } from "@/lib/safe-next";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCustomer()) redirect(safeNext(next, "/account"));
  return <AuthShell title="Create your account" sub="Save favourites, request quotations and track your enquiries."><AuthForm mode="register" next={next} /></AuthShell>;
}
