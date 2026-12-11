// Public teacher profile, rendered on the server so the name, bio, details
// and reviews are in the HTML search engines receive.
//
// URL: /marketplace/teachers/<name-slug>-<id>. Only the id is looked up;
// id-only and outdated-name URLs redirect permanently to the current one.
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import TeacherProfileClient, { type Teacher } from "./TeacherProfileClient";
import { getPublicTeacher, type PublicTeacher } from "@/lib/marketplace-public";
import { teacherIdFromParam, teacherPath } from "@/lib/marketplace-urls";
import { OG_IMAGE, SITE_URL, jsonLd, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const PROGRAM_LABEL: Record<string, string> = {
  HIFZ: "Hifz",
  NAZRA: "Nazra",
  TAJWEED: "Tajweed",
  GIRDAAN: "Girdaan",
};

function subjectOf(programs: string[]): string {
  const labels = programs.map((p) => PROGRAM_LABEL[p] ?? p);
  if (labels.length === 0) return "Quran";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} & ${labels[labels.length - 1]}`;
}

function truncate(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

async function loadTeacher(param: string): Promise<PublicTeacher | null> {
  try {
    return await getPublicTeacher(teacherIdFromParam(param));
  } catch (e) {
    console.error("[teacher profile] DB error:", e);
    return null;
  }
}

function describe(t: PublicTeacher): string {
  if (t.bio) return truncate(t.bio, 160);
  const langs = t.languages.length ? ` Teaches in ${t.languages.join(", ")}.` : "";
  return `${t.user.name} teaches ${subjectOf(t.programsOffered)} online from ${t.residenceCountry}.${langs} Book a trial lesson on HifzPro.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const teacher = await loadTeacher(id);
  if (!teacher) {
    return pageMetadata({
      title: "Quran Teacher",
      description: "This teacher profile is not available.",
      path: `/marketplace/teachers/${id}`,
      noindex: true,
    });
  }
  return pageMetadata({
    title: `${teacher.user.name} — Online ${subjectOf(teacher.programsOffered)} Teacher`,
    description: describe(teacher),
    path: teacherPath(teacher),
    ogType: "profile",
    images: teacher.user.avatar
      ? [{ url: teacher.user.avatar, alt: teacher.user.name }, OG_IMAGE]
      : [OG_IMAGE],
  });
}

function structuredData(t: PublicTeacher) {
  const url = `${SITE_URL}${teacherPath(t)}`;
  const subject = subjectOf(t.programsOffered);
  const person = {
    "@type": "Person",
    "@id": `${url}#person`,
    name: t.user.name,
    url,
    image: t.user.avatar ?? undefined,
    description: t.bio ?? undefined,
    jobTitle: `${subject} teacher`,
    knowsLanguage: t.languages.length ? t.languages : undefined,
    homeLocation: { "@type": "Country", name: t.residenceCountry },
  };
  const service = {
    "@type": "Service",
    name: `Online ${subject} lessons with ${t.user.name}`,
    serviceType: "Quran tutoring",
    provider: { "@id": `${url}#person` },
    url,
    areaServed: t.countriesServed.length
      ? t.countriesServed.map((c) => ({ "@type": "Country", name: c }))
      : undefined,
    offers: t.hourlyRate != null ? {
      "@type": "Offer",
      price: String(t.hourlyRate),
      priceCurrency: t.currency,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: String(t.hourlyRate),
        priceCurrency: t.currency,
        unitText: "hour",
      },
    } : undefined,
    aggregateRating: t.avgRating != null && t.totalReviews > 0 ? {
      "@type": "AggregateRating",
      ratingValue: t.avgRating.toFixed(1),
      reviewCount: t.totalReviews,
      bestRating: 5,
      worstRating: 1,
    } : undefined,
    review: t.reviews.length ? t.reviews.map((r) => ({
      "@type": "Review",
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
      author: { "@type": "Person", name: r.parent.user.name },
      datePublished: r.createdAt.toISOString().slice(0, 10),
      reviewBody: r.comment ?? undefined,
    })) : undefined,
  };
  return [
    { "@context": "https://schema.org", "@type": "ProfilePage", url, mainEntity: person },
    { "@context": "https://schema.org", ...service },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "HifzPro", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Quran teachers", item: `${SITE_URL}/marketplace` },
        { "@type": "ListItem", position: 3, name: t.user.name, item: url },
      ],
    },
  ];
}

export default async function TeacherProfilePage({ params }: Props) {
  const { id } = await params;
  const teacher = await loadTeacher(id);
  if (!teacher) notFound();

  const canonical = teacherPath(teacher);
  if (`/marketplace/teachers/${decodeURIComponent(id)}` !== canonical) permanentRedirect(canonical);

  // Plain JSON for the client component (Dates become ISO strings).
  const props: Teacher = JSON.parse(JSON.stringify(teacher));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData(teacher)) }} />
      <TeacherProfileClient teacher={props} />
    </>
  );
}
