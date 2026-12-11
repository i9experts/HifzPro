import type { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { LISTED_TEACHER_WHERE } from "@/lib/marketplace-public";
import { SITE_URL } from "@/lib/seo";
import { teacherPath } from "@/lib/marketplace-urls";
import { PROGRAM_PAGES } from "@/lib/program-pages";

// Built per request so new teachers and institutes appear without a
// redeploy, and so the build never needs a database connection.
export const dynamic = "force-dynamic";

// The shared institution that holds provisioned marketplace students.
const MARKETPLACE_INSTITUTION_SLUG = "hifzpro-marketplace";

const STATIC_ROUTES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { path: "/",                         priority: 1.0, changeFrequency: "weekly" },
  { path: "/ur",                       priority: 0.8, changeFrequency: "monthly" },
  { path: "/marketplace",              priority: 0.9, changeFrequency: "daily" },
  ...PROGRAM_PAGES.map((p) => ({ path: `/quran-teachers/${p.slug}`, priority: 0.9, changeFrequency: "daily" as const })),
  { path: "/features",                 priority: 0.8, changeFrequency: "monthly" },
  { path: "/programs",                 priority: 0.8, changeFrequency: "monthly" },
  { path: "/pricing",                  priority: 0.8, changeFrequency: "monthly" },
  { path: "/solutions",                priority: 0.7, changeFrequency: "monthly" },
  { path: "/marketplace/join/teacher", priority: 0.7, changeFrequency: "monthly" },
  { path: "/marketplace/join/parent",  priority: 0.6, changeFrequency: "monthly" },
  { path: "/demo",                     priority: 0.6, changeFrequency: "monthly" },
  { path: "/about",                    priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact",                  priority: 0.5, changeFrequency: "yearly" },
  { path: "/blog",                     priority: 0.6, changeFrequency: "weekly" },
  { path: "/blog/quran-education",     priority: 0.6, changeFrequency: "yearly" },
  { path: "/help/fees",                priority: 0.4, changeFrequency: "monthly" },
  { path: "/privacy-policy",           priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms-of-service",         priority: 0.2, changeFrequency: "yearly" },
  { path: "/safety-policy",            priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: `${SITE_URL}${r.path === "/" ? "" : r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const [teachers, institutions] = await Promise.all([
      prisma.teacherProfile.findMany({
        // Same visibility rule as the public marketplace pages.
        where: LISTED_TEACHER_WHERE,
        select: { id: true, updatedAt: true, user: { select: { name: true } } },
      }),
      prisma.institution.findMany({
        where: { isActive: true, slug: { not: MARKETPLACE_INSTITUTION_SLUG } },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    for (const t of teachers) {
      entries.push({
        url: `${SITE_URL}${teacherPath(t)}`,
        lastModified: t.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const i of institutions) {
      entries.push({
        url: `${SITE_URL}/${encodeURIComponent(i.slug)}`,
        lastModified: i.updatedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  } catch (e) {
    // Still serve the static pages if the database is unavailable.
    console.error("[sitemap] DB error:", e);
  }

  return entries;
}
