import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { getAdmin, getCustomer, type SessionAdmin, type SessionUser } from "./auth";
import { rateLimit } from "./rate-limit";

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

export const ok = (data: unknown = { ok: true }, status = 200) => NextResponse.json(data, { status });

function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Reject cross-site state-changing requests (defence in depth on top of SameSite=Lax cookies). */
function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

type Ctx<P> = { params: Promise<P> };
type Opts = {
  auth?: "customer" | "admin" | "optional";
  /** [maxRequests, windowSeconds] per IP and route */
  limit?: [number, number];
};
type Env<P> = {
  req: NextRequest;
  params: P;
  user: SessionUser;
  admin: SessionAdmin;
  body: <S extends z.ZodType>(schema: S) => Promise<z.infer<S>>;
};

/** Wraps a route handler with auth, origin check, rate limiting and uniform error output. */
export function route<P = Record<string, string>>(opts: Opts, fn: (e: Env<P>) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      if (req.method !== "GET" && !sameOrigin(req)) throw new ApiError(403, "Cross-site request blocked");
      if (opts.limit) {
        const rl = rateLimit(`${req.method}:${req.nextUrl.pathname}:${clientIp(req)}`, opts.limit[0], opts.limit[1] * 1000);
        if (!rl.ok) throw new ApiError(429, `Too many requests. Try again in ${rl.retryAfter}s.`);
      }
      let user = null as unknown as SessionUser;
      let admin = null as unknown as SessionAdmin;
      if (opts.auth === "customer") {
        const u = await getCustomer();
        if (!u) throw new ApiError(401, "Please log in to continue");
        user = u;
      } else if (opts.auth === "optional") {
        user = (await getCustomer()) as SessionUser;
      } else if (opts.auth === "admin") {
        const a = await getAdmin();
        if (!a) throw new ApiError(401, "Admin login required");
        admin = a;
      }
      const params = (ctx?.params ? await ctx.params : {}) as P;
      const body = async <S extends z.ZodType>(schema: S) => {
        let raw: unknown;
        try {
          raw = await req.json();
        } catch {
          throw new ApiError(400, "Invalid request body");
        }
        return schema.parse(raw);
      };
      return await fn({ req, params, user, admin, body });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message, fields: e.fields }, { status: e.status });
      if (e instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const i of e.issues) fields[i.path.join(".") || "_"] ??= i.message;
        return NextResponse.json({ error: Object.values(fields)[0] ?? "Invalid input", fields }, { status: 400 });
      }
      console.error("[api]", req.method, req.nextUrl.pathname, e);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}
