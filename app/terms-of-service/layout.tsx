import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Service",
  description: "The terms and conditions for using HifzPro and the HifzPro Quran teacher marketplace.",
  path: "/terms-of-service",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
