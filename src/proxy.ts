import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * First line of defence for /admin: unauthenticated visitors never reach admin pages.
 * (Every admin page, layout and API route ALSO re-checks the session against the database.)
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // The login page and the emailed-code page are the only admin pages reachable without a full session.
  if (!pathname.startsWith("/admin") || pathname === "/admin/login" || pathname === "/admin/login/verify") return NextResponse.next();

  const token = req.cookies.get("kj_admin")?.value;
  let ok = false;
  if (token && process.env.AUTH_SECRET) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET), { algorithms: ["HS256"] });
      ok = payload.kind === "admin" && payload.amr === "pwd+otp"; // password + emailed code
    } catch { /* invalid or expired */ }
  }
  if (!ok) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}

export const config = { matcher: ["/admin/:path*"] };
