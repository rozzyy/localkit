import type { MetadataRoute } from "next";
import { TOOLS } from "@/lib/tools";

const SITE = "https://localkit.tanyadev.my.id";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/`, lastModified: now, priority: 1 },
    ...TOOLS.map((t) => ({
      url: `${SITE}/${t.slug}`,
      lastModified: now,
      priority: 0.8,
    })),
  ];
}
