// app/api/marketplace/inquiries/route.ts
// In-platform messaging between a marketplace parent and teacher (PRD §7).
// POST starts (or reuses) a thread with the parent's opening message;
// GET lists the signed-in user's threads, whichever side they're on.
import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getTokenFromRequest, verifyToken } from "@/lib/auth";
import { successResponse, unauthorizedResponse, notFoundResponse, errorResponse, serverErrorResponse } from "@/lib/api";
import { notifyNewInquiry, notifyNewMessage, inquiryUrlFor } from "@/lib/marketplace-notify";

const createSchema = z.object({
  teacherId: z.string().min(1),
  message:   z.string().min(1).max(4000),
});

export async function POST(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload || payload.role !== "MARKETPLACE_PARENT") return unauthorizedResponse();

    const body = await req.json();
    const result = createSchema.safeParse(body);
    if (!result.success) return errorResponse(result.error.errors[0].message);
    const { teacherId, message } = result.data;

    const [parentProfile, teacherProfile] = await Promise.all([
      prisma.marketplaceParentProfile.findUnique({ where: { userId: payload.userId } }),
      prisma.teacherProfile.findFirst({
        where: { id: teacherId, isListed: true, isActive: true },
        include: { user: { select: { name: true, email: true, whatsapp: true } } },
      }),
    ]);
    if (!parentProfile) return notFoundResponse("Parent profile not found");
    if (!teacherProfile) return notFoundResponse("Teacher not found or not listed");

    const inquiry = await prisma.teacherInquiry.upsert({
      where: { teacherId_parentId: { teacherId: teacherProfile.id, parentId: parentProfile.id } },
      update: {},
      create: { teacherId: teacherProfile.id, parentId: parentProfile.id },
    });

    const sentMessage = await prisma.teacherMessage.create({
      data: { inquiryId: inquiry.id, senderId: payload.userId, body: message },
    });

    // First message on a freshly-created thread reads as "a new inquiry";
    // a later message to the same teacher (upsert reused the thread) reads
    // as an ordinary new message instead.
    const messageCount = await prisma.teacherMessage.count({ where: { inquiryId: inquiry.id } });
    const inquiryUrl = inquiryUrlFor("teacher", inquiry.id);
    const notifyFn = messageCount === 1 ? notifyNewInquiry : notifyNewMessage;
    await notifyFn(teacherProfile.user, { senderName: payload.name, preview: message, inquiryUrl })
      .catch((err) => console.error("[inquiries] notify failed:", err));

    return successResponse({ inquiry, message: sentMessage }, 201);
  } catch (error) {
    console.error("Create inquiry error:", error);
    return serverErrorResponse();
  }
}

export async function GET(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload) return unauthorizedResponse();

    let inquiries;
    if (payload.role === "MARKETPLACE_TEACHER") {
      const profile = await prisma.teacherProfile.findUnique({ where: { userId: payload.userId } });
      if (!profile) return notFoundResponse("Teacher profile not found");
      inquiries = await prisma.teacherInquiry.findMany({
        where: { teacherId: profile.id },
        include: {
          parent: { select: { user: { select: { name: true } } } },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { updatedAt: "desc" },
      });
    } else if (payload.role === "MARKETPLACE_PARENT") {
      const profile = await prisma.marketplaceParentProfile.findUnique({ where: { userId: payload.userId } });
      if (!profile) return notFoundResponse("Parent profile not found");
      inquiries = await prisma.teacherInquiry.findMany({
        where: { parentId: profile.id },
        include: {
          teacher: { select: { user: { select: { name: true } } } },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { updatedAt: "desc" },
      });
    } else {
      return unauthorizedResponse();
    }

    // Unread = messages from the other side that this user has not opened yet
    // (GET /inquiries/:id/messages stamps readAt).
    const unread = inquiries.length
      ? await prisma.teacherMessage.groupBy({
          by: ["inquiryId"],
          where: { inquiryId: { in: inquiries.map((i) => i.id) }, senderId: { not: payload.userId }, readAt: null },
          _count: { _all: true },
        })
      : [];
    const unreadBy = new Map(unread.map((u) => [u.inquiryId, u._count._all]));
    return successResponse({
      inquiries: inquiries.map((i) => ({ ...i, unreadCount: unreadBy.get(i.id) ?? 0 })),
    });
  } catch (error) {
    console.error("List inquiries error:", error);
    return serverErrorResponse();
  }
}
