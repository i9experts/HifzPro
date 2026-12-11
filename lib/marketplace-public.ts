// lib/marketplace-public.ts
// Public marketplace data, shared by the public API routes and the
// server-rendered marketplace pages so both apply the same visibility rule:
// only profiles the teacher has listed (isListed) and that are still active.
// Server only: imports Prisma. URL helpers live in lib/marketplace-urls.ts.
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";

export const LISTED_TEACHER_WHERE = { isListed: true, isActive: true } as const;

export const TEACHER_CARD_SELECT = {
  id: true, gender: true, residenceCountry: true, bio: true, qiraat: true,
  yearsExperience: true, languages: true, countriesServed: true, ageGroupsTaught: true,
  programsOffered: true, hourlyRate: true, currency: true, verificationTier: true,
  avgRating: true, totalReviews: true, avgResponseMinutes: true, responseSampleCount: true,
  user: { select: { name: true, avatar: true } },
} satisfies Prisma.TeacherProfileSelect;

export type TeacherFilters = {
  program?: string | null;
  gender?: string | null;
  language?: string | null;
  country?: string | null;
  ageGroup?: string | null;
  maxRate?: string | null;
};

export async function listPublicTeachers(filters: TeacherFilters = {}) {
  const where: Prisma.TeacherProfileWhereInput = { ...LISTED_TEACHER_WHERE };
  if (filters.program)  where.programsOffered = { has: filters.program as any };
  if (filters.gender)   where.gender = filters.gender as any;
  if (filters.language) where.languages = { has: filters.language };
  if (filters.country)  where.countriesServed = { has: filters.country };
  if (filters.ageGroup) where.ageGroupsTaught = { has: filters.ageGroup };
  if (filters.maxRate)  where.hourlyRate = { lte: Number(filters.maxRate) };

  return prisma.teacherProfile.findMany({
    where,
    select: TEACHER_CARD_SELECT,
    orderBy: [{ avgRating: "desc" }, { createdAt: "desc" }],
    take: 60,
  });
}

/** One public profile with availability, reviews and completion rate, or null. */
export const getPublicTeacher = cache(async (id: string) => {
  const teacher = await prisma.teacherProfile.findFirst({
    where: { id, ...LISTED_TEACHER_WHERE },
    select: {
      ...TEACHER_CARD_SELECT,
      qualification: true,
      availabilitySlots: { where: { isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true, rating: true, comment: true, createdAt: true,
          parent: { select: { user: { select: { name: true } } } },
        },
      },
    },
  });
  if (!teacher) return null;

  // Completion rate: of the bookings that got as far as both sides
  // agreeing (ACCEPTED or later), what share actually went through
  // (PAYMENT_CONFIRMED/REFUNDED) rather than falling through after
  // acceptance (CANCELLED). PROPOSED/DECLINED never reached an
  // agreement, so they don't count against or for the teacher here.
  const statusCounts = await prisma.booking.groupBy({
    by: ["status"],
    where: { teacherId: id, status: { in: ["ACCEPTED", "PAYMENT_CONFIRMED", "REFUNDED", "CANCELLED"] } },
    _count: true,
  });
  const counts = Object.fromEntries(statusCounts.map(s => [s.status, s._count]));
  const agreedTotal = (counts.ACCEPTED ?? 0) + (counts.PAYMENT_CONFIRMED ?? 0) + (counts.REFUNDED ?? 0) + (counts.CANCELLED ?? 0);
  const completed = (counts.PAYMENT_CONFIRMED ?? 0) + (counts.REFUNDED ?? 0);
  const completionRate = agreedTotal > 0 ? completed / agreedTotal : null;

  return { ...teacher, completionRate, completionSampleSize: agreedTotal };
});

export type PublicTeacher = NonNullable<Awaited<ReturnType<typeof getPublicTeacher>>>;
