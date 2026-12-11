import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Features — 18 Hifz Management Modules",
  description: "Sabaq, Sabqi and Manzil tracking, Manzil health scoring, attendance, para tests, fees, digital Sanad certificates, WhatsApp parent updates and multi-campus analytics.",
  path: "/features",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
