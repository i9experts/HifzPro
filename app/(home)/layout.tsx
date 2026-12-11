// Homepage-only metadata and structured data. The route group keeps the URL
// at "/" while letting the homepage carry its own canonical and JSON-LD.
import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME, jsonLd, softwareApplicationJsonLd } from "@/lib/seo";

const title = "HifzPro — Hifz & Nazra Management and Online Quran Teachers";
const description =
  "Replace the paper Hifz diary with Sabaq, Sabqi and Manzil tracking, attendance, tests and WhatsApp parent updates — or find a verified Qari or Mu'allimah for your child.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: {
    canonical: "/",
    // Urdu counterpart for Pakistani madrasas: app/ur/page.tsx
    languages: { en: "/", ur: "/ur", "x-default": "/" },
  },
  openGraph: { title, description, url: "/", siteName: SITE_NAME, type: "website", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(softwareApplicationJsonLd) }} />
      {children}
    </>
  );
}
