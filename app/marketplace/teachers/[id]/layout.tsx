// Server-side metadata for a public teacher profile. The page itself is still
// a client component; this gives each profile its own title, description and
// share card instead of the marketplace defaults.
import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { OG_IMAGE, pageMetadata } from "@/lib/seo";

const PROGRAM_LABEL: Record<string, string> = {
  HIFZ: "Hifz",
  NAZRA: "Nazra",
  TAJWEED: "Tajweed",
  GIRDAAN: "Girdaan",
};

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

function truncate(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { id } = await params;
  const path = `/marketplace/teachers/${id}`;

  let teacher: {
    bio: string | null;
    residenceCountry: string;
    programsOffered: string[];
    languages: string[];
    user: { name: string; avatar: string | null };
  } | null = null;
  try {
    // Same visibility rule as the public profile API.
    teacher = await prisma.teacherProfile.findFirst({
      where: { id, isListed: true, isActive: true },
      select: {
        bio: true,
        residenceCountry: true,
        programsOffered: true,
        languages: true,
        user: { select: { name: true, avatar: true } },
      },
    });
  } catch (e) {
    console.error("[teacher metadata] DB error:", e);
  }

  if (!teacher) {
    return pageMetadata({
      title: "Quran Teacher",
      description: "This teacher profile is not available.",
      path,
      noindex: true,
    });
  }

  const programs = teacher.programsOffered.map((p) => PROGRAM_LABEL[p] ?? p);
  const subject = programs.length
    ? programs.length === 1
      ? programs[0]
      : `${programs.slice(0, -1).join(", ")} & ${programs[programs.length - 1]}`
    : "Quran";
  const name = teacher.user.name;
  const langs = teacher.languages.length ? ` Teaches in ${teacher.languages.join(", ")}.` : "";
  const description = teacher.bio
    ? truncate(teacher.bio, 160)
    : `${name} teaches ${subject} online from ${teacher.residenceCountry}.${langs} Book a trial lesson on HifzPro.`;

  return pageMetadata({
    title: `${name} — Online ${subject} Teacher`,
    description,
    path,
    ogType: "profile",
    images: teacher.user.avatar
      ? [{ url: teacher.user.avatar, alt: name }, OG_IMAGE]
      : [OG_IMAGE],
  });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
