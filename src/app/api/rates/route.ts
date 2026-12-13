import { NextResponse } from "next/server";
import { getRates } from "@/lib/server/rates";

export const dynamic = "force-dynamic";
export async function GET() {
  const s = await getRates();
  return NextResponse.json({ rows: s.rows, updatedAt: s.updatedAt, fresh: s.fresh, hasAny: s.hasAny, note: s.note });
}
