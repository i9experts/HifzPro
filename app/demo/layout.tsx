import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Book a Live Demo",
  description: "A 30-minute live walkthrough of HifzPro tailored to your madrasa, halqa or Quran school.",
  path: "/demo",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
