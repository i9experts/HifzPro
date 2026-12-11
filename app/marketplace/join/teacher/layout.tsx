import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Teach Quran Online — Join as a Qari or Mu'allimah",
  description: "Independent Quran teachers can list Hifz, Nazra and Tajweed lessons on HifzPro, set their availability and rates, and get booked by families worldwide.",
  path: "/marketplace/join/teacher",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
