import "server-only";

/** HTML + plain-text email for the admin sign-in code. Inline styles and tables for email-client compatibility. */
export function otpEmail({ code, minutes, logoUrl, siteUrl }: { code: string; minutes: number; logoUrl: string; siteUrl: string }) {
  const when = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date());
  const host = siteUrl.replace(/^https?:\/\//, "");
  const subject = `${code} is your Khedikar Jewellers admin sign-in code`;
  const digits = code
    .split("")
    .map((d) => `<td style="width:44px;height:56px;border:1px solid #e3d4a8;border-radius:10px;background:#fffaf0;font:700 28px/56px 'Courier New',monospace;color:#3d1a78;text-align:center;">${d}</td>`)
    .join('<td style="width:8px"></td>');

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f4eefa;">
<div style="display:none;max-height:0;overflow:hidden;">Your sign-in code is ${code}. It expires in ${minutes} minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4eefa;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 18px rgba(59,22,80,.08);">
    <tr><td style="background:#3d1a78;padding:24px;text-align:center;">
      <img src="${logoUrl}" width="64" height="64" alt="Khedikar Jewellers" style="display:inline-block;border-radius:50%;background:#ffffff;border:2px solid #c9a24b;">
      <div style="font:700 22px Georgia,serif;color:#e8cf8f;margin-top:10px;">Khedikar Jewellers</div>
      <div style="font:14px Arial,sans-serif;color:#e9dff2;margin-top:2px;">खेडीकर ज्वेलर्स · Admin sign-in</div>
    </td></tr>
    <tr><td style="padding:28px 28px 8px;font:16px/1.55 Arial,sans-serif;color:#2b2233;">
      <p style="margin:0 0 12px;">Use this code to finish signing in to the admin panel:</p>
      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:18px auto;"><tr>${digits}</tr></table>
      <p style="margin:0 0 16px;text-align:center;color:#6b5a78;font-size:14px;">This code expires in <b>${minutes} minutes</b> and can be used once.</p>
    </td></tr>
    <tr><td style="padding:0 28px 24px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff6e5;border:1px solid #f0d9a6;border-radius:10px;">
        <tr><td style="padding:14px 16px;font:14px/1.5 Arial,sans-serif;color:#6a4b00;">
          <b>Security notice:</b> never share this code with anyone — Khedikar Jewellers will never ask you for it by phone, WhatsApp or email.
          If you did not just try to sign in, someone may know your admin password — have it changed as soon as possible.
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:16px 28px 24px;border-top:1px solid #eee5f3;font:12px/1.5 Arial,sans-serif;color:#8a7b96;text-align:center;">
      Requested ${when} (IST) · <a href="${siteUrl}" style="color:#52299a;text-decoration:none;">${host}</a><br>
      This is an automated security email. Please do not reply.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = [
    "Khedikar Jewellers — admin sign-in code",
    "",
    `Your code: ${code}`,
    `It expires in ${minutes} minutes and can be used once.`,
    "",
    "Never share this code. Khedikar Jewellers will never ask you for it.",
    "If you did not just try to sign in, have your admin password changed as soon as possible.",
    "",
    `Requested ${when} (IST) · ${host}`,
  ].join("\n");

  return { subject, html, text };
}
