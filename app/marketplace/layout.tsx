import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Find an Online Quran Teacher — Qari & Mu'allimah",
  description: "Browse Quran teachers for Hifz, Nazra, Tajweed and Qaidah. Filter by language, country, gender and age group, read reviews and book a trial lesson.",
  path: "/marketplace",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
