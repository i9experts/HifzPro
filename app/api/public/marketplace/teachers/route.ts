// app/api/public/marketplace/teachers/route.ts
// Public search/filter directory (PRD §6) — no auth required. Only
// profiles the teacher has explicitly listed (isListed: true) and that
// are still active show up here.
import { NextRequest } from "next/server";
import { successResponse, serverErrorResponse } from "@/lib/api";
import { listPublicTeachers } from "@/lib/marketplace-public";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const teachers = await listPublicTeachers({
      program:  sp.get("program"),
      gender:   sp.get("gender"),
      language: sp.get("language"),
      country:  sp.get("country"),
      ageGroup: sp.get("ageGroup"),
      maxRate:  sp.get("maxRate"),
    });
    return successResponse({ teachers });
  } catch (error) {
    console.error("Marketplace teacher search error:", error);
    return serverErrorResponse();
  }
}
