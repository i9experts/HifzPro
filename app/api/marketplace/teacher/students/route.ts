// app/api/marketplace/teacher/students/route.ts
// GET — the teacher's "My students": one row per child (family + student
// name) with at least one ACCEPTED or PAYMENT_CONFIRMED booking.
//
// A Booking is a recurring weekly slot, not a dated lesson, so dated data
// (sessions, last session) comes only from the Student record that
// lib/marketplace-provisioning.ts creates once a booking is paid
// (Booking.provisionedStudentId). Unprovisioned bookings report
// sessions: 0 and lastSessionAt: null. The schema stores no child age.
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { getTokenFromRequest, verifyToken } from "@/lib/auth";
import { successResponse, unauthorizedResponse, notFoundResponse, serverErrorResponse } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload || payload.role !== "MARKETPLACE_TEACHER") return unauthorizedResponse();

    const profile = await prisma.teacherProfile.findUnique({ where: { userId: payload.userId }, select: { id: true } });
    if (!profile) return notFoundResponse("Teacher profile not found");

    const bookings = await prisma.booking.findMany({
      where: { teacherId: profile.id, status: { in: ["ACCEPTED", "PAYMENT_CONFIRMED"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, inquiryId: true, parentId: true, studentName: true, program: true, status: true,
        dayOfWeek: true, startTime: true, endTime: true, timezone: true, provisionedStudentId: true,
        parent: { select: { user: { select: { name: true } } } },
      },
    });

    const studentIds = bookings.map(b => b.provisionedStudentId).filter((x): x is string => !!x);
    const [sessionCounts, lastLessons] = studentIds.length
      ? await Promise.all([
          prisma.attendanceRecord.groupBy({
            by: ["studentId"],
            where: { studentId: { in: studentIds }, status: "PRESENT" },
            _count: { _all: true },
          }),
          prisma.lessonEntry.groupBy({
            by: ["studentId"],
            where: { studentId: { in: studentIds } },
            _max: { date: true },
          }),
        ])
      : [[], []];
    const sessionsByStudent = new Map(sessionCounts.map(r => [r.studentId, r._count._all]));
    const lastByStudent = new Map(lastLessons.map(r => [r.studentId, r._max.date]));

    // Group per child: same family + same child name (or no name recorded).
    const grouped = new Map<string, {
      studentName: string | null; parentName: string; inquiryId: string; programs: Set<string>;
      sessions: number; lastSessionAt: Date | null;
      nextBooking: { dayOfWeek: number; startTime: string; endTime: string; timezone: string } | null;
    }>();

    for (const b of bookings) {
      const key = `${b.parentId}::${(b.studentName ?? "").trim().toLowerCase()}`;
      let g = grouped.get(key);
      if (!g) {
        g = {
          studentName: b.studentName?.trim() || null,
          parentName: b.parent.user.name,
          inquiryId: b.inquiryId,
          programs: new Set(),
          sessions: 0,
          lastSessionAt: null,
          nextBooking: null,
        };
        grouped.set(key, g);
      }
      if (b.program) g.programs.add(b.program);
      if (b.provisionedStudentId) {
        g.sessions += sessionsByStudent.get(b.provisionedStudentId) ?? 0;
        const last = lastByStudent.get(b.provisionedStudentId);
        if (last && (!g.lastSessionAt || last > g.lastSessionAt)) g.lastSessionAt = last;
      }
      // "Next confirmed booking": the weekly slot that is paid and underway.
      if (b.status === "PAYMENT_CONFIRMED" && !g.nextBooking) {
        g.nextBooking = { dayOfWeek: b.dayOfWeek, startTime: b.startTime, endTime: b.endTime, timezone: b.timezone };
      }
    }

    const students = [...grouped.values()].map(g => ({
      name: g.studentName ?? g.parentName,
      parentName: g.parentName,
      inquiryId: g.inquiryId,
      programs: [...g.programs],
      sessions: g.sessions,
      lastSessionAt: g.lastSessionAt,
      nextBooking: g.nextBooking,
    }));

    return successResponse({ students });
  } catch (error) {
    console.error("Teacher students error:", error);
    return serverErrorResponse();
  }
}
