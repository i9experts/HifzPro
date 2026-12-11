// Server-rendered directory: the teacher list is in the HTML search engines
// receive. Filtering still happens in the browser via the public API.
import MarketplaceClient, { type Teacher } from "./MarketplaceClient";
import { listPublicTeachers } from "@/lib/marketplace-public";
import { teacherPath } from "@/lib/marketplace-urls";
import { SITE_URL, jsonLd } from "@/lib/seo";

// Read the database per request (new teachers show up immediately, and the
// build never needs a database connection).
export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  let teachers: Teacher[] | null = null;
  try {
    teachers = JSON.parse(JSON.stringify(await listPublicTeachers()));
  } catch (e) {
    console.error("[marketplace] DB error:", e);
  }

  const itemList = teachers && teachers.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Online Quran teachers on HifzPro",
    itemListElement: teachers.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}${teacherPath(t)}`,
      name: t.user.name,
    })),
  } : null;

  return (
    <>
      {itemList && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />}
      <MarketplaceClient initialTeachers={teachers} />
    </>
  );
}
