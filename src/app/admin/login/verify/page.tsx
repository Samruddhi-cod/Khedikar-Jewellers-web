import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/server/auth";
import { readPending, maskEmail, OTP_MAX_SENDS, OTP_RESEND_COOLDOWN_MS } from "@/lib/server/admin-otp";
import { OtpForm } from "@/components/admin/otp-form";

export const metadata = { title: "Enter sign-in code" };

/** Step 2 of admin sign-in. Only reachable while a password-verified, unexpired sign-in is pending in this browser. */
export default async function AdminVerifyPage() {
  if (await getAdmin()) redirect("/admin");
  const ch = await readPending();
  if (!ch || ch.consumedAt || ch.invalidatedAt) redirect("/admin/login");

  const now = Date.now();
  const resendIn = Math.max(0, Math.ceil((ch.lastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS - now) / 1000));
  return (
    <div className="velvet-bg grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <Image src="/logo.png" alt="" width={64} height={64} className="mb-3 h-16 w-16 rounded-full border border-line object-cover" />
        <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">Khedikar Jewellers</p>
        <h1 className="h-display mb-1 text-3xl">Check your email</h1>
        <p className="mb-6 text-muted">
          We sent a 6-digit code to <b className="whitespace-nowrap text-velvet-800">{maskEmail(ch.admin.email)}</b>. Enter it below to finish signing in.
        </p>
        <OtpForm
          resendIn={resendIn}
          canResend={ch.sendCount < OTP_MAX_SENDS}
          expiresInitially={Math.max(0, Math.ceil((ch.expiresAt.getTime() - now) / 1000))}
        />
      </div>
    </div>
  );
}
