import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About Us",
  description: "Why we built HifzPro: a Karachi team bringing Sabaq, Sabqi and Manzil tracking, parent updates and analytics to Hifz institutes, built with respect for Quran education.",
  path: "/about",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
