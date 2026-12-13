import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/server/auth";
import { AdminLoginForm } from "@/components/admin/login-form";

export const metadata = { title: "Admin login" };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="velvet-bg grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-md p-8">
        <Image src="/logo.png" alt="" width={64} height={64} className="mb-3 h-16 w-16 rounded-full border border-line object-cover" />
        <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">Khedikar Jewellers</p>
        <h1 className="h-display mb-1 text-3xl">Admin login</h1>
        <p className="mb-6 text-muted">Authorised staff only.</p>
        <AdminLoginForm />
      </div>
    </div>
  );
}
