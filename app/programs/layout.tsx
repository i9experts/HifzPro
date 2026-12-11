import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hifz, Nazra, Tajweed and Girdaan Programs",
  description: "Track Hifz ul Quran, Nazra, Tajweed / Qaidah and Girdaan revision in one platform, from the first Sabaq to the Sanad, with milestones and certificates.",
  path: "/programs",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
