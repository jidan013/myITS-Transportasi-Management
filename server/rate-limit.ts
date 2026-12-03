import { HttpError } from "./http";

/**
 * Rate limiter in-memory (cukup untuk 1 server/VPS).
 * Di serverless / multi-instance gunakan Redis (mis. @upstash/ratelimit).
 */
const hits = new Map<string, number[]>();

export function clientIp(req: Request): string {
  // Percaya header ini HANYA jika app berada di belakang reverse proxy tepercaya (Nginx/Vercel/Cloudflare)
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export function rateLimit(id: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    throw new HttpError(429, "Terlalu banyak percobaan, coba lagi nanti");
  }
  recent.push(now);
  hits.set(id, recent);

  if (hits.size > 10_000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    }
  }
}
