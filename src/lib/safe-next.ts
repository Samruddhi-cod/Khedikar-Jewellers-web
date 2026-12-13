/**
 * Only same-site relative paths are allowed as a post-login redirect (blocks open-redirect tricks).
 * Plain module (no "use client") so both server pages and client components can call it.
 */
export function safeNext(n: string | null | undefined, fallback: string) {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : fallback;
}
