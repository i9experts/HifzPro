import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Solutions for Madrasas, Halqas and Diaspora Institutes",
  description: "HifzPro for madrasas, mosque halqas and diaspora Quran schools in the UK, UAE and USA — with tools for admins, Asatidha and parents.",
  path: "/solutions",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
