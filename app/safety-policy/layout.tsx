import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Child Safety Policy",
  description: "How HifzPro protects children and student data across institutes and the Quran teacher marketplace.",
  path: "/safety-policy",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
