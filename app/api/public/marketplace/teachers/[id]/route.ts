// app/api/public/marketplace/teachers/[id]/route.ts
// Public profile view (PRD §6) — no auth required.
import { NextRequest } from "next/server";
import { successResponse, notFoundResponse, serverErrorResponse } from "@/lib/api";
import { getPublicTeacher } from "@/lib/marketplace-public";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const teacher = await getPublicTeacher(id);
    if (!teacher) return notFoundResponse("Teacher not found or not listed");
    return successResponse({ teacher });
  } catch (error) {
    console.error("Marketplace teacher profile error:", error);
    return serverErrorResponse();
  }
}
