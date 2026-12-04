// app/api/lesson-entries/route.ts
// Auto-sends WhatsApp Sabaq summary to parent after each entry
// (respects NotificationPreferences.sendOnSabaq toggle)
// Auto-detects Mutashabihat confusions from mistake locations

import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getTokenFromRequest, verifyToken } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, serverErrorResponse } from "@/lib/api";
import { canAccessCampus } from "@/lib/tenant-guard";
import { sendWhatsApp } from "@/lib/whatsapp";
import { dailySabaqMessage } from "@/lib/whatsapp-templates";

const schema = z.object({
  studentId:    z.string(),
  lessonType:   z.enum(["SABAQ","SABQI","MANZIL","GIRDAAN"]),
  date:         z.string().optional(),
  juzFrom:      z.number().optional(), surahFrom:  z.number().optional(),
  ayahFrom:     z.number().optional(), pageFrom:   z.number().optional(),
  juzTo:        z.number().optional(), surahTo:    z.number().optional(),
  ayahTo:       z.number().optional(), pageTo:     z.number().optional(),
  grade:        z.enum(["EXCELLENT","GOOD","WEAK","REPEAT"]).optional(),
  durationMins: z.number().optional(),
  mistakeCount: z.number().min(0).default(0),
  notes:        z.string().optional(),
  mistakes:     z.array(z.object({
    mistakeType:  z.enum(["ATAK","TAJWEED","LAHN_JALI","LAHN_KHAFI"]),
    surah:        z.number().optional(),
    ayah:         z.number().optional(),
    description:  z.string().optional(),
  })).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload || (payload.role !== "USTADH" && payload.role !== "MARKETPLACE_TEACHER")) {
      return unauthorizedResponse("Only Asatidha can record lessons");
    }

    const body   = await req.json();
    const result = schema.safeParse(body);
    if (!result.success) return errorResponse(result.error.errors[0].message);
    const data = result.data;

    const ustadh = await prisma.ustadh.findUnique({ where: { userId: payload.userId } });
    if (!ustadh) return unauthorizedResponse("Ustadh profile not found");

    // ── OWNERSHIP CHECK: the student must actually be in one of this
    //    Ustadh's own batches — otherwise any authenticated Ustadh (or,
    //    now, marketplace teacher) could log entries for an arbitrary
    //    studentId just by knowing/guessing it. ──
    const owned = await prisma.student.findFirst({
      where:  { id: data.studentId, batch: { ustadhId: ustadh.id } },
      select: { id: true },
    });
    if (!owned) return notFoundResponse("Student not found or not assigned to you");

    // Create entry
    const entry = await prisma.lessonEntry.create({
      data: {
        studentId: data.studentId, ustadhId: ustadh.id,
        lessonType: data.lessonType,
        date:       data.date ? new Date(data.date) : new Date(),
        juzFrom: data.juzFrom, surahFrom: data.surahFrom, ayahFrom: data.ayahFrom, pageFrom: data.pageFrom,
        juzTo:   data.juzTo,   surahTo:   data.surahTo,   ayahTo:   data.ayahTo,   pageTo:   data.pageTo,
        grade: data.grade, durationMins: data.durationMins,
        mistakeCount: data.mistakeCount, notes: data.notes,
        mistakes: data.mistakes ? {
          create: data.mistakes.map(m => ({
            mistakeType: m.mistakeType, surah: m.surah, ayah: m.ayah, description: m.description,
          })),
        } : undefined,
      },
      include: { mistakes: true },
    });

    // Update student progress if SABAQ
    if (data.lessonType === "SABAQ" && data.juzTo && data.pageTo) {
      await prisma.studentProgress.upsert({
        where:  { studentId: data.studentId },
        update: {
          currentJuz: data.juzTo, currentSurah: data.surahTo, currentAyah: data.ayahTo,
          currentPage: data.pageTo, totalJuzMemorized: Math.max(0, data.juzTo - 1),
          percentComplete: Math.round(((data.juzTo - 1) / 30) * 100), updatedAt: new Date(),
        },
        create: {
          studentId: data.studentId, currentJuz: data.juzTo,
          currentSurah: data.surahTo, currentAyah: data.ayahTo, currentPage: data.pageTo,
          totalJuzMemorized: Math.max(0, data.juzTo - 1),
          percentComplete: Math.round(((data.juzTo - 1) / 30) * 100),
        },
      });
    }

    // Update Manzil health — this metric tracks retention of OLD memorized
    // material, so it should only move when a MANZIL (old revision) lesson
    // is logged. A Sabaq/Sabqi/Girdaan grade says nothing about revision
    // retention and must not be mixed into the average.
    const gradeScores: Record<string,number> = { EXCELLENT:95, GOOD:80, WEAK:55, REPEAT:30 };
    let healthScore: number;
    if (data.lessonType === "MANZIL") {
      // `recent` already includes the entry just created above (it's
      // already committed), so its grade is counted exactly once here —
      // do not also push it separately.
      const recent = await prisma.lessonEntry.findMany({
        where: { studentId: data.studentId, lessonType: "MANZIL" },
        orderBy: { date: "desc" }, take: 10, select: { grade: true },
      });
      const scores = recent.map(e => e.grade ? (gradeScores[e.grade] || 70) : 70);
      healthScore = Math.round(scores.reduce((a,b)=>a+b,0) / scores.length * 10) / 10;
      await prisma.manzilHealth.create({ data: { studentId: data.studentId, score: healthScore } });
    } else {
      const latest = await prisma.manzilHealth.findFirst({
        where: { studentId: data.studentId }, orderBy: { calculatedAt: "desc" }, select: { score: true },
      });
      healthScore = latest?.score ?? 70;
    }

    // ── Auto-detect Mutashabihat confusions ──────────────────
    // Runs silently — never blocks the lesson entry response
    try {
      await autoDetectMutashabihat(data.studentId, entry.id, entry.mistakes);
    } catch (mutErr) {
      console.error("Mutashabihat auto-detect error (non-blocking):", mutErr);
    }

    // ── Auto-send WhatsApp to parent ──
    try {
      await sendSabaqWhatsApp(data.studentId, data, healthScore, payload.name);
    } catch (waError) {
      console.error("WhatsApp send error (non-blocking):", waError);
    }

    return successResponse({ entry }, 201);
  } catch (error) {
    console.error("Create lesson entry error:", error);
    return serverErrorResponse();
  }
}

// ─────────────────────────────────────────────────────────────
// Mutashabihat Auto-Detection
// For each mistake that has a surah+ayah location, check if
// that ayah appears in any Mutashabihat pair. If yes, upsert
// a StudentMutashabihat record (increment confusionCount if
// already exists, create if new).
// Priority formula: min(100, 50 + confusionCount * 10)
// Only ATAK mistakes are checked — these are hesitation/
// confusion mistakes most likely caused by Mutashabihat.
// ─────────────────────────────────────────────────────────────
async function autoDetectMutashabihat(
  studentId:  string,
  entryId:    string,
  mistakes:   { mistakeType: string; surah: number | null; ayah: number | null }[]
) {
  // Only process ATAK mistakes that have surah+ayah location
  const atakMistakes = mistakes.filter(
    m => m.mistakeType === "ATAK" && m.surah && m.ayah
  );
  if (atakMistakes.length === 0) return;

  for (const mistake of atakMistakes) {
    const surah = mistake.surah!;
    const ayah  = mistake.ayah!;

    // Find any Mutashabihat pair where this ayah appears
    // (either as ayah1 or ayah2 in the pair)
    const pair = await prisma.mutashabihatPair.findFirst({
      where: {
        OR: [
          { surah1: surah, ayah1: ayah },
          { surah2: surah, ayah2: ayah },
        ],
      },
    });

    if (!pair) continue; // No known Mutashabihat pair for this ayah

    // Determine which is "correct" and which is "confused with"
    // The ayah the student was AT is the one they got wrong
    // The OTHER ayah in the pair is what they confused it with
    const isFirst    = pair.surah1 === surah && pair.ayah1 === ayah;
    const correctSurah      = isFirst ? pair.surah1 : pair.surah2;
    const correctAyah       = isFirst ? pair.ayah1  : pair.ayah2;
    const correctJuz        = isFirst ? pair.juz1   : pair.juz2;
    const correctText       = isFirst ? pair.text1  : pair.text2;
    const confusedWithSurah = isFirst ? pair.surah2 : pair.surah1;
    const confusedWithAyah  = isFirst ? pair.ayah2  : pair.ayah1;
    const confusedWithJuz   = isFirst ? pair.juz2   : pair.juz1;
    const confusedText      = isFirst ? pair.text2  : pair.text1;

    // Check if this exact confusion already exists for this student
    const existing = await prisma.studentMutashabihat.findFirst({
      where: {
        studentId,
        correctSurah,
        correctAyah,
        confusedWithSurah,
        confusedWithAyah,
        isResolved: false,
      },
    });

    if (existing) {
      // Increment confusion count and raise priority
      const newCount    = existing.confusionCount + 1;
      const newPriority = Math.min(100, 50 + newCount * 10);
      await prisma.studentMutashabihat.update({
        where: { id: existing.id },
        data: {
          confusionCount: newCount,
          lastConfusedAt: new Date(),
          priority:       newPriority,
          lessonEntryId:  entryId,
        },
      });
    } else {
      // Create new confusion record
      await prisma.studentMutashabihat.create({
        data: {
          studentId,
          pairId:           pair.id,
          correctSurah,
          correctAyah,
          correctJuz,
          correctText:      correctText || null,
          confusedWithSurah,
          confusedWithAyah,
          confusedWithJuz,
          confusedText:     confusedText || null,
          confusionCount:   1,
          priority:         60, // starts higher than default (50) since it's a confirmed confusion
          lessonEntryId:    entryId,
          firstConfusedAt:  new Date(),
          lastConfusedAt:   new Date(),
        },
      });
    }
  }
}

// ─────────────────────────────────────────────────────────────
// WhatsApp parent notification
// Checks NotificationPreferences.sendOnSabaq before sending —
// if the institution has disabled Daily Sabaq Report, this
// returns early without sending anything.
// ─────────────────────────────────────────────────────────────
async function sendSabaqWhatsApp(
  studentId: string,
  data:      any,
  healthScore: number,
  ustadhName: string
) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      guardians: { where: { receiveUpdates: true }, take: 3 },
      campus:    { include: { institution: true } },
    },
  });

  if (!student || student.guardians.length === 0) return;

  const institutionId = student?.campus?.institution?.id ?? null;
  let lang: "ur" | "en" = "ur";

  // ── Check notification preferences ──
  if (institutionId) {
    const prefs = await prisma.notificationPreferences.findUnique({
      where: { institutionId },
      select: { sendOnSabaq: true, language: true },
    });
    // If a preferences row exists and sendOnSabaq is explicitly false, skip
    if (prefs && prefs.sendOnSabaq === false) return;
    if (prefs?.language === "en") lang = "en";
  }

  const sabaqData = data.lessonType === "SABAQ" && data.juzFrom ? {
    juz: data.juzFrom, pageFrom: data.pageFrom || 0,
    pageTo: data.pageTo || 0, grade: data.grade || "GOOD",
    mistakes: data.mistakeCount || 0,
  } : undefined;

  const sabqiData = data.lessonType === "SABQI" && data.juzFrom ? {
    juz: data.juzFrom, pageFrom: data.pageFrom || 0,
    pageTo: data.pageTo || 0, grade: data.grade || "GOOD",
  } : undefined;

  const manzilData = data.lessonType === "MANZIL" && data.juzFrom ? {
    juzFrom: data.juzFrom, juzTo: data.juzTo || data.juzFrom,
    grade: data.grade || "GOOD",
  } : undefined;

  const message = dailySabaqMessage({
    studentName:   student.name,
    instituteName: student.campus?.institution?.name || "HifzPro Institute",
    ustadhName,
    date:          new Date(),
    sabaq:         sabaqData,
    sabqi:         sabqiData,
    manzil:        manzilData,
    manzilHealth:  healthScore,
    notes:         data.notes,
    lang,
  });

  for (const guardian of student.guardians) {
    const phone = guardian.whatsapp || guardian.phone;
    if (!phone) continue;

    const result = await sendWhatsApp({
      institutionId,
      to: phone,
      message,
    });

    await prisma.notificationDelivery.create({
      data: {
        recipientId: phone,
        channel:     "WHATSAPP",
        type:        "sabaq",
        body:        message,
        status:      result.ok ? "SENT" : "FAILED",
        sentAt:      result.ok ? new Date() : null,
        error:       result.error || null,
        metadata:    { studentId, lessonType: data.lessonType },
      },
    });
  }
}

export async function GET(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) return unauthorizedResponse();
    const payload = verifyToken(token);
    if (!payload) return unauthorizedResponse();

    // ── ACCESS CONTROL ──
    // Marketplace teachers/families (and any other role) have no business reading institutional
    // diaries. Ustadh: only students in their own batches. Parent: only their own children.
    // Campus/Super admins: only students inside their campus/institution.
    const ROLES = ["USTADH", "PARENT", "CAMPUS_ADMIN", "SUPER_ADMIN"];
    if (!ROLES.includes(payload.role)) return errorResponse("Not allowed", 403);

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const limit     = Math.min(Math.max(parseInt(searchParams.get("limit") || "20") || 20, 1), 100);

    let where: Record<string, unknown>;
    if (payload.role === "USTADH") {
      const ustadh = await prisma.ustadh.findUnique({ where: { userId: payload.userId } });
      if (!ustadh) return errorResponse("Not allowed", 403);
      const studentScope = { batch: { ustadhId: ustadh.id } };
      if (studentId) {
        const owned = await prisma.student.findFirst({ where: { id: studentId, ...studentScope }, select: { id: true } });
        if (!owned) return notFoundResponse("Student not found");
        where = { studentId };
      } else {
        where = { student: studentScope };
      }
    } else if (payload.role === "PARENT") {
      const parent = await prisma.parent.findUnique({ where: { userId: payload.userId } });
      if (!parent) return errorResponse("Not allowed", 403);
      const childScope = { guardians: { some: { parentId: parent.id } } };
      if (studentId) {
        const own = await prisma.student.findFirst({ where: { id: studentId, ...childScope }, select: { id: true } });
        if (!own) return notFoundResponse("Student not found");
        where = { studentId };
      } else {
        where = { student: childScope };
      }
    } else {
      // admins: scope by campus/institution
      const campusScope = (t: { campusId: string | null; campus?: { institutionId: string | null } | null }) =>
        canAccessCampus(payload, t.campusId, t.campus?.institutionId ?? null);
      if (studentId) {
        const st = await prisma.student.findUnique({ where: { id: studentId }, select: { campusId: true, campus: { select: { institutionId: true } } } });
        if (!st || !campusScope(st)) return notFoundResponse("Student not found");
        where = { studentId };
      } else if (payload.role === "CAMPUS_ADMIN") {
        where = { student: { campusId: payload.campusId ?? "__none__" } };
      } else if (payload.institutionId) {
        where = { student: { campus: { institutionId: payload.institutionId } } };
      } else {
        where = {}; // platform super admin
      }
    }

    const entries = await prisma.lessonEntry.findMany({
      where,
      orderBy: { date: "desc" },
      take:    limit,
      include: { student: { select: { name: true } }, mistakes: true },
    });

    return successResponse({ entries });
  } catch (error) {
    console.error("Get entries error:", error);
    return serverErrorResponse();
  }
}
