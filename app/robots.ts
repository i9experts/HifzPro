import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Signed-in areas and APIs. Public pages that should stay out of
        // results (sign-in, sign-up) use a noindex tag instead, which only
        // works if crawlers are allowed to fetch them.
        disallow: ["/dashboard", "/superadmin", "/billing", "/onboarding", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
