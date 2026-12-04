// app/api/parent/announcements/route.ts
// GET — recent admin broadcasts (see app/api/admin/notifications/route.ts)
// that apply to this parent: "All Parents", plus "Batch: <name>" and
// "Program: <program>" broadcasts matching one of their children.
// Read-only; delivery counters and sender identity are not exposed.
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { getTokenFromRequest, verifyToken } from "@/lib/auth";
import { successResponse, unauthorizedResponse, serverErrorResponse } from "@/lib/api";

const LIMIT = 30;

export async function GET(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload?.institutionId || payload.role !== "PARENT") return unauthorizedResponse();

    // Every child linked to this parent's login.
    const guardians = await prisma.guardian.findMany({
      where: { parent: { userId: payload.userId } },
      select: { student: { select: { program: true, batch: { select: { name: true } } } } },
    });

    // Audience labels are written by the admin broadcast route as
    // "All Parents" | "Batch: <name>" | "Program: <program>".
    const audiences = new Set<string>(["All Parents"]);
    for (const g of guardians) {
      if (g.student?.batch?.name) audiences.add(`Batch: ${g.student.batch.name}`);
      if (g.student?.program) audiences.add(`Program: ${g.student.program}`);
    }

    const rows = await prisma.notification.findMany({
      where: { institutionId: payload.institutionId, audience: { in: [...audiences] } },
      orderBy: { createdAt: "desc" },
      take: LIMIT,
      select: { id: true, title: true, body: true, url: true, audience: true, createdAt: true },
    });

    return successResponse({ announcements: rows });
  } catch (error) {
    console.error("Parent announcements error:", error);
    return serverErrorResponse();
  }
}
