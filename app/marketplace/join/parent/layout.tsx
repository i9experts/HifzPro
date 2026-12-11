import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Find a Quran Teacher for Your Child",
  description: "Create a free parent account to message verified Quran teachers, arrange trial lessons and follow your child's Hifz or Nazra progress.",
  path: "/marketplace/join/parent",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
