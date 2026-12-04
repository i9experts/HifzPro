import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

// GET /api/marketplace/teacher/students — "My students" derived from the
// teacher's ACCEPTED / PAYMENT_CONFIRMED bookings, grouped per child.
// Needs DATABASE_URL in the environment (used to list the teacher and
// create bookings, which normally need admin approval / Stripe).

const prisma = new PrismaClient();
test.afterAll(async () => { await prisma.$disconnect(); });

test("teacher sees paid/accepted students, grouped per child; others are refused", async ({ browser }) => {
  test.setTimeout(60_000);
  const ts = Date.now();
  const teacherCtx = await browser.newContext();
  const familyCtx = await browser.newContext();

  const tRes = await teacherCtx.request.post("/api/marketplace/signup/teacher", {
    data: { name: `QA Students Teacher ${ts}`, email: `qa.st.t.${ts}@example.com`, phone: `+9230088${String(ts).slice(-5)}`, password: "TeacherPass123", gender: "MALE", residenceCountry: "Pakistan" },
  });
  expect(tRes.ok(), await tRes.text()).toBeTruthy();
  const fRes = await familyCtx.request.post("/api/marketplace/signup/parent", {
    data: { name: `QA Students Family ${ts}`, email: `qa.st.f.${ts}@example.com`, phone: `+1415777${String(ts).slice(-4)}`, password: "ParentPass123", country: "United States" },
  });
  expect(fRes.ok(), await fRes.text()).toBeTruthy();

  // Empty before any booking.
  const empty = await teacherCtx.request.get("/api/marketplace/teacher/students");
  expect(empty.status()).toBe(200);
  expect((await empty.json()).data.students).toEqual([]);

  const teacher = await prisma.teacherProfile.findFirstOrThrow({ where: { user: { email: `qa.st.t.${ts}@example.com` } }, include: { user: true } });
  const family = await prisma.marketplaceParentProfile.findFirstOrThrow({ where: { user: { email: `qa.st.f.${ts}@example.com` } }, include: { user: true } });
  const inquiry = await prisma.teacherInquiry.create({ data: { teacherId: teacher.id, parentId: family.id, status: "ACCEPTED" } });
  const mk = (studentName: string, status: any, dayOfWeek: number) =>
    prisma.booking.create({ data: { inquiryId: inquiry.id, teacherId: teacher.id, parentId: family.id, proposedById: family.userId, dayOfWeek, startTime: "16:00", endTime: "17:00", timezone: "Asia/Karachi", program: "HIFZ", studentName, status } });
  await mk("Zayd", "PAYMENT_CONFIRMED", 1);
  await mk("Zayd", "ACCEPTED", 3);          // same child → same row
  await mk("Maryam", "ACCEPTED", 2);
  await mk("Proposed Only", "PROPOSED", 4);  // not a student yet
  await mk("Declined", "DECLINED", 5);

  const res = await teacherCtx.request.get("/api/marketplace/teacher/students");
  expect(res.status()).toBe(200);
  const { students } = (await res.json()).data as { students: any[] };
  expect(students.map(s => s.name).sort()).toEqual(["Maryam", "Zayd"]);
  const zayd = students.find(s => s.name === "Zayd");
  expect(zayd.parentName).toBe(`QA Students Family ${ts}`);
  expect(zayd.programs).toEqual(["HIFZ"]);
  expect(zayd.sessions).toBe(0);
  expect(zayd.lastSessionAt).toBeNull();
  expect(zayd.nextBooking).toMatchObject({ dayOfWeek: 1, startTime: "16:00", endTime: "17:00" });
  expect(students.find(s => s.name === "Maryam").nextBooking).toBeNull(); // accepted, not yet paid

  // A teacher only ever sees their own students; family and anonymous callers are refused.
  expect((await familyCtx.request.get("/api/marketplace/teacher/students")).status()).toBe(401);
  const anon = await browser.newContext();
  expect((await anon.request.get("/api/marketplace/teacher/students")).status()).toBe(401);
});
