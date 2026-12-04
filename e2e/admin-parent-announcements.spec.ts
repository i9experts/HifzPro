import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

// GET /api/parent/announcements — a parent sees admin broadcasts addressed
// to "All Parents", their child's Halqa (batch) or their child's program,
// and nothing else. Needs DATABASE_URL in the environment (same DB as the
// dev server) so the spec can create an isolated parent + student.

const prisma = new PrismaClient();
test.afterAll(async () => { await prisma.$disconnect(); });

test("parent announcements are filtered by audience and role-guarded", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const ts = Date.now();
  const admin = await prisma.user.findFirstOrThrow({ where: { email: "admin@alnoor.edu.pk" } });
  const campus = await prisma.campus.findFirstOrThrow({ where: { institutionId: admin.institutionId! } });
  const batchA = await prisma.batch.create({ data: { campusId: campus.id, name: `QA Ann Batch A ${ts}`, program: "HIFZ" } });
  const batchB = await prisma.batch.create({ data: { campusId: campus.id, name: `QA Ann Batch B ${ts}`, program: "HIFZ" } });

  // Parent whose only child is a HIFZ student in batch A.
  const phone = `+92300${String(ts).slice(-7)}`;
  const parentUser = await prisma.user.create({
    data: { institutionId: admin.institutionId, campusId: campus.id, role: "PARENT", name: `QA Parent ${ts}`, phone, whatsapp: phone },
  });
  const parent = await prisma.parent.create({ data: { userId: parentUser.id } });
  const student = await prisma.student.create({
    data: { campusId: campus.id, batchId: batchA.id, name: `QA Kid ${ts}`, program: "HIFZ", status: "ACTIVE", enrolledAt: new Date() },
  });
  await prisma.guardian.create({ data: { studentId: student.id, parentId: parent.id, name: "QA Father", relation: "Father", phone } });

  // Admin broadcasts through the real endpoint (existing behaviour).
  const send = async (title: string, extra: Record<string, unknown>) => {
    const res = await page.request.post("/api/admin/notifications", { data: { title, message: `${title} body`, ...extra } });
    expect(res.ok(), await res.text()).toBeTruthy();
  };
  await send(`All ${ts}`, { audience: "ALL" });
  await send(`BatchA ${ts}`, { audience: "BATCH", batchId: batchA.id });
  await send(`Hifz ${ts}`, { audience: "PROGRAM", program: "HIFZ" });
  // Other audiences: must NOT reach this parent. (BatchB has no parents,
  // so the broadcast route refuses it — write the row directly instead.)
  await prisma.notification.create({ data: { institutionId: admin.institutionId!, title: `BatchB ${ts}`, body: "x", audience: `Batch: ${batchB.name}` } });
  await prisma.notification.create({ data: { institutionId: admin.institutionId!, title: `Nazrah ${ts}`, body: "x", audience: "Program: NAZRA" } });

  // Parent logs in via OTP (devOtp is only returned when NODE_ENV=development).
  const ctx = await browser.newContext();
  const otpRes = await ctx.request.post("/api/auth/parent/send-otp", { data: { phone } });
  const otp = (await otpRes.json()).data.devOtp as string;
  expect(otp).toBeTruthy();
  const verify = await ctx.request.post("/api/auth/parent/verify-otp", { data: { phone, otp } });
  expect(verify.ok()).toBeTruthy();

  const res = await ctx.request.get("/api/parent/announcements");
  expect(res.status()).toBe(200);
  const { announcements } = (await res.json()).data as { announcements: { title: string; audience: string; body: string; id: string; url: string | null; createdAt: string }[] };
  const titles = announcements.map(a => a.title);
  expect(titles).toContain(`All ${ts}`);
  expect(titles).toContain(`BatchA ${ts}`);
  expect(titles).toContain(`Hifz ${ts}`);
  expect(titles).not.toContain(`BatchB ${ts}`);
  expect(titles).not.toContain(`Nazrah ${ts}`);
  expect(Object.keys(announcements[0]).sort()).toEqual(["audience", "body", "createdAt", "id", "title", "url"]);
  // newest first
  const times = announcements.map(a => +new Date(a.createdAt));
  expect([...times].sort((a, b) => b - a)).toEqual(times);

  // Role guard: unauthenticated and non-parent callers are refused.
  const anon = await browser.newContext();
  expect((await anon.request.get("/api/parent/announcements")).status()).toBe(401);
  expect((await page.request.get("/api/parent/announcements")).status()).toBe(401); // admin session
});
