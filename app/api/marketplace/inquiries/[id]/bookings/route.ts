// app/api/marketplace/inquiries/[id]/bookings/route.ts
// Booking confirmation (PRD §7/§9 Phase 1): either side of an inquiry
// proposes a day/time + rate; the other side accepts or declines.
// Payment collection stays manual/admin-assisted (see /superadmin/marketplace) —
// Phase 2 replaces this with the real booking/offer state machine + Stripe Connect.
import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getTokenFromRequest, verifyToken } from "@/lib/auth";
import { successResponse, unauthorizedResponse, notFoundResponse, errorResponse, serverErrorResponse } from "@/lib/api";
import { notifyBookingProposed, inquiryUrlFor, DAY_LABELS } from "@/lib/marketplace-notify";

const PROGRAMS = ["HIFZ", "NAZRA", "TAJWEED", "GIRDAAN"] as const;

const proposeSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm format"),
  endTime:   z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm format"),
  timezone:  z.string().min(2),
  program:   z.enum(PROGRAMS).optional(),
  hourlyRate: z.number().min(0).optional(),
  currency:   z.string().min(3).max(3).optional(),
  notes:      z.string().max(1000).optional(),
});

async function loadParticipant(id: string, userId: string) {
  const inquiry = await prisma.teacherInquiry.findUnique({
    where: { id },
    include: {
      teacher: { select: { userId: true, user: { select: { name: true, email: true, whatsapp: true } } } },
      parent:  { select: { userId: true, user: { select: { name: true, email: true, whatsapp: true } } } },
    },
  });
  if (!inquiry) return null;
  const isTeacher = inquiry.teacher.userId === userId;
  const isParent  = inquiry.parent.userId === userId;
  if (!isTeacher && !isParent) return null;
  return { inquiry, isTeacher };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload) return unauthorizedResponse();

    const { id } = await params;
    const found = await loadParticipant(id, payload.userId);
    if (!found) return notFoundResponse("Inquiry not found");

    const bookings = await prisma.booking.findMany({
      where: { inquiryId: id },
      orderBy: { createdAt: "desc" },
      include: {
        review: { select: { id: true, rating: true, comment: true } },
        disputes: { where: { status: "OPEN" }, take: 1, select: { id: true, reason: true, createdAt: true } },
      },
    });
    // The teacher's weekly availability, so either side can propose a time
    // straight off a visual calendar instead of typing day/time by hand.
    const availabilitySlots = await prisma.teacherAvailabilitySlot.findMany({
      where: { teacherId: found.inquiry.teacherId, isActive: true },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      select: { id: true, dayOfWeek: true, startTime: true, endTime: true, timezone: true },
    });
    return successResponse({ bookings, availabilitySlots });
  } catch (error) {
    console.error("List bookings error:", error);
    return serverErrorResponse();
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload) return unauthorizedResponse();

    const { id } = await params;
    const found = await loadParticipant(id, payload.userId);
    if (!found) return notFoundResponse("Inquiry not found");

    const body = await req.json();
    const result = proposeSchema.safeParse(body);
    if (!result.success) return errorResponse(result.error.errors[0].message);
    if (result.data.startTime >= result.data.endTime) return errorResponse("End time must be after start time");

    const openBooking = await prisma.booking.findFirst({
      where: { inquiryId: id, status: "PROPOSED" },
    });
    if (openBooking) return errorResponse("There's already a pending proposal on this thread — respond to it before proposing a new one.");

    // The mobile/web client does not always know the teacher's rate; default to the rate
    // on the teacher's profile so the family can pay (pay/route.ts refuses a booking with no rate).
    const teacherRate = await prisma.teacherProfile.findUnique({
      where: { id: found.inquiry.teacherId },
      select: { hourlyRate: true, currency: true },
    });
    const booking = await prisma.booking.create({
      data: {
        ...result.data,
        hourlyRate: result.data.hourlyRate ?? teacherRate?.hourlyRate ?? undefined,
        currency: result.data.currency ?? teacherRate?.currency ?? undefined,
        inquiryId: id,
        teacherId: found.inquiry.teacherId,
        parentId:  found.inquiry.parentId,
        proposedById: payload.userId,
      },
    });

    const recipient = found.isTeacher ? found.inquiry.parent.user : found.inquiry.teacher.user;
    const inquiryUrl = inquiryUrlFor(found.isTeacher ? "parent" : "teacher", id);
    await notifyBookingProposed(recipient, {
      proposerName: payload.name,
      dayLabel: DAY_LABELS[result.data.dayOfWeek],
      startTime: result.data.startTime,
      endTime: result.data.endTime,
      timezone: result.data.timezone,
      inquiryUrl,
    }).catch((err) => console.error("[bookings] notify failed:", err));

    return successResponse({ booking }, 201);
  } catch (error) {
    console.error("Propose booking error:", error);
    return serverErrorResponse();
  }
}
