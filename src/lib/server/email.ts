import "server-only";

/**
 * Transactional email via Resend (https://resend.com) using its REST API — no extra dependency.
 *
 * Env:
 *   RESEND_API_KEY  — API key from Resend (required in production)
 *   EMAIL_FROM      — verified sender, e.g. "Khedikar Jewellers <security@khedikarjewellers.com>"
 *
 * Local development without RESEND_API_KEY: the message is printed to the dev server terminal
 * (never in production — there, a missing key is an error and nothing is sent).
 */

export class EmailError extends Error {
  constructor(message: string, public reason: "not_configured" | "rejected" | "network") {
    super(message);
  }
}

export type Email = { to: string; subject: string; html: string; text: string };

export function emailConfigured(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(msg: Email): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!key || !from) {
    if (process.env.NODE_ENV === "development") {
      // Dev-only delivery so the flow can be tried on localhost without an email account.
      console.info(`\n[dev email — not sent] To: ${msg.to}\nSubject: ${msg.subject}\n${msg.text}\n`);
      return;
    }
    throw new EmailError("Email is not configured (RESEND_API_KEY / EMAIL_FROM missing).", "not_configured");
  }

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new EmailError("Could not reach the email service.", "network");
  }
  if (!res.ok) {
    // Log only the provider's status and error name — never the message body (it contains the code).
    let name = "";
    try {
      const j = (await res.json()) as { name?: string; message?: string };
      name = [j.name, j.message].filter(Boolean).join(": ").slice(0, 200);
    } catch { /* ignore */ }
    console.error(`[email] Resend rejected the message: HTTP ${res.status} ${name}`);
    throw new EmailError("The email service rejected the message.", "rejected");
  }
}
