import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Pricing — Plans in PKR and GBP",
  description: "Start with a free 14-day trial. HifzPro plans run from PKR 2,999 (£14) a month for small halqas to unlimited students and multi-campus madrasas.",
  path: "/pricing",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
