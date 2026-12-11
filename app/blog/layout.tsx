import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hifz Education Blog",
  description: "Guides and insights on Quran memorization, Islamic education and running an effective Hifz institution.",
  path: "/blog",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
