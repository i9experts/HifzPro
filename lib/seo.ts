// lib/seo.ts — shared helpers for page metadata, sitemap and JSON-LD.
import type { Metadata } from "next";

export const SITE_URL = "https://hifzpro.com";
export const SITE_NAME = "HifzPro";
export const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "HifzPro — Hifz & Nazra management and verified Quran teachers",
};

type PageMetaInput = {
  /** Short page title; " | HifzPro" is appended here. */
  title: string;
  description: string;
  /** Path of the page, e.g. "/pricing". Used for the canonical URL. */
  path: string;
  /** Keep the page out of search results (sign-in, forms, private pages). */
  noindex?: boolean;
  ogType?: "website" | "article" | "profile";
  images?: { url: string; width?: number; height?: number; alt?: string }[];
};

/**
 * Builds the metadata for one page: title, description, canonical URL and
 * matching Open Graph / Twitter tags. Every route should go through this so
 * no page falls back to the homepage's title and description.
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
  ogType = "website",
  images = [OG_IMAGE],
}: PageMetaInput): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    // Absolute, because the root layout's title template does not reach
    // pages nested under another layout that sets its own title.
    title: { absolute: fullTitle },
    description,
    // A noindexed page needs no canonical; it would only point Google at it.
    alternates: noindex ? undefined : { canonical: path },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      type: ogType,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: images.map((i) => i.url),
    },
  };
}

/** Serialises JSON-LD safely for a <script type="application/ld+json"> tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icons/icon-512.png`,
  email: "info@i9experts.com",
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer support",
      telephone: "+92-300-2517280",
      email: "info@i9experts.com",
      availableLanguage: ["English", "Urdu"],
    },
  ],
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#organization` },
  inLanguage: ["en", "ur"],
};

// Mirrors the PKR plans on app/pricing/page.tsx. Update both together.
export const softwareApplicationJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web, Android, iOS",
  description:
    "Hifz and Nazra management for madrasas, mosque halqas and Quran teachers: Sabaq, Sabqi and Manzil tracking, attendance, tests, fees, certificates and WhatsApp parent updates.",
  publisher: { "@id": `${SITE_URL}/#organization` },
  offers: [
    { "@type": "Offer", name: "Free Trial", price: "0", priceCurrency: "PKR" },
    { "@type": "Offer", name: "Basic", price: "2999", priceCurrency: "PKR" },
    { "@type": "Offer", name: "Professional", price: "5999", priceCurrency: "PKR" },
    { "@type": "Offer", name: "Enterprise", price: "9999", priceCurrency: "PKR" },
  ],
};
