import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.exo-explorer.com";

// Static routes only for now. Per-planet detail pages (6,000+) are a follow-up
// once ISR/SSG lands for /planet/[id] — enumerating them here today would mean
// either a build-time fetch of the full NASA catalog or a stale hardcoded list.
const ROUTES = [
  "",
  "/about",
  "/dashboard",
  "/rankings",
  "/map",
  "/exohunter",
  "/exohunter/ml",
  "/exohunter/gooper1",
  "/exohunter/toi-scout",
  "/life",
  "/life/design-your-alien",
  "/life/gallery",
  "/favorites",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
  }));
}
