import type { Metadata } from "next";
import { OG_IMAGE, SITE_URL, jsonLd, pageMetadata } from "@/lib/seo";

const title = "The Importance of Quran Education in the Modern Age: Why Hifz Is More Vital Than Ever";
const description =
  "Why Hifz still matters today, what Quran memorization builds in a child, and how Hifz institutes can protect what students memorize with Sabaq, Sabqi and Manzil.";
const path = "/blog/quran-education";

export const metadata: Metadata = pageMetadata({
  title: "Why Hifz Is More Vital Than Ever",
  description,
  path,
  ogType: "article",
});

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: title,
  description,
  image: `${SITE_URL}${OG_IMAGE.url}`,
  datePublished: "2026-06-01",
  author: { "@type": "Organization", name: "HifzPro Editorial Team", url: SITE_URL },
  publisher: { "@id": `${SITE_URL}/#organization` },
  mainEntityOfPage: `${SITE_URL}${path}`,
  inLanguage: "en",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd) }} />
      {children}
    </>
  );
}
