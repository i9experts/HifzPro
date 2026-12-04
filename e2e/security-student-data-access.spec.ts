import { test, expect, request as pwRequest, APIRequestContext } from "@playwright/test";
import { PrismaClient, Role, Program } from "@prisma/client";
import bcrypt from "bcryptjs";

// Cross-tenant / ownership regression for student-scoped reads.
// Two throw-away institutions (A, B), each with a campus, ustadh, halqa, student, lesson entry and a
// parent. Needs DATABASE_URL (direct Prisma setup, like the marketplace specs).

const prisma = new PrismaClient();
const BASE = "http://localhost:3000";
const ts = Date.now();
const PASS = "SecPass123";

type Tenant = {
  tag: string; ustadhEmail: string; parentPhone: string;
  studentId: string; entryId: string; otherStudentId: string; parentId: string;
};
let A: Tenant, B: Tenant;

async function makeTenant(tag: string, n: number): Promise<Tenant> {
  const hash = await bcrypt.hash(PASS, 10);
  const inst = await prisma.institution.create({ data: { name: `Sec ${tag} ${ts}`, slug: `sec-${tag}-${ts}`, email: `sec.${tag}.${ts}@example.com`, phone: "+920000000", city: "Karachi", country: "Pakistan" } });
  const campus = await prisma.campus.create({ data: { institutionId: inst.id, name: `Campus ${tag}`, city: "Karachi", phone: "+920000001" } });
  const ustadhEmail = `sec.ustadh.${tag}.${ts}@example.com`;
  const uu = await prisma.user.create({ data: { institutionId: inst.id, campusId: campus.id, role: Role.USTADH, name: `Ustadh ${tag}`, email: ustadhEmail, phone: `+92311${n}${String(ts).slice(-6)}`, passwordHash: hash } });
  const ustadh = await prisma.ustadh.create({ data: { userId: uu.id } });
  const batch = await prisma.batch.create({ data: { campusId: campus.id, ustadhId: ustadh.id, name: `Halqa ${tag}`, program: Program.HIFZ, maxStudents: 10 } });
  // A second ustadh+halqa in the SAME institution, to prove halqa-level scoping.
  const uu2 = await prisma.user.create({ data: { institutionId: inst.id, campusId: campus.id, role: Role.USTADH, name: `Other Ustadh ${tag}`, email: `sec.other.${tag}.${ts}@example.com`, phone: `+92312${n}${String(ts).slice(-6)}`, passwordHash: hash } });
  const ustadh2 = await prisma.ustadh.create({ data: { userId: uu2.id } });
  const batch2 = await prisma.batch.create({ data: { campusId: campus.id, ustadhId: ustadh2.id, name: `Halqa2 ${tag}`, program: Program.HIFZ, maxStudents: 10 } });

  const parentPhone = `+92313${n}${String(ts).slice(-6)}`;
  const pu = await prisma.user.create({ data: { institutionId: inst.id, campusId: campus.id, role: Role.PARENT, name: `Parent ${tag}`, email: `sec.parent.${tag}.${ts}@example.com`, phone: parentPhone, passwordHash: hash } });
  const parent = await prisma.parent.create({ data: { userId: pu.id } });

  const st = await prisma.student.create({ data: { campusId: campus.id, batchId: batch.id, name: `Child ${tag}`, program: Program.HIFZ } });
  await prisma.guardian.create({ data: { studentId: st.id, parentId: parent.id, name: `Parent ${tag}`, relation: "Father", phone: parentPhone } });
  const st2 = await prisma.student.create({ data: { campusId: campus.id, batchId: batch2.id, name: `Other halqa kid ${tag}`, program: Program.HIFZ } });
  const entry = await prisma.lessonEntry.create({ data: { studentId: st.id, ustadhId: ustadh.id, lessonType: "SABAQ", juzFrom: 1, juzTo: 1 } });
  await prisma.lessonEntry.create({ data: { studentId: st2.id, ustadhId: ustadh2.id, lessonType: "SABAQ", juzFrom: 2, juzTo: 2 } });
  return { tag, ustadhEmail, parentPhone, studentId: st.id, entryId: entry.id, otherStudentId: st2.id, parentId: parent.id };
}

async function ustadhCtx(email: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: BASE });
  const r = await ctx.post("/api/auth/signin", { data: { email, password: PASS, expectedRole: "USTADH" } });
  expect(r.ok(), await r.text()).toBeTruthy();
  return ctx;
}
async function parentCtx(phone: string): Promise<APIRequestContext> {
  const user = await prisma.user.findFirstOrThrow({ where: { phone } });
  const otp = "424242";
  await prisma.otpToken.create({ data: { userId: user.id, token: otp, expiresAt: new Date(Date.now() + 600_000) } });
  const ctx = await pwRequest.newContext({ baseURL: BASE });
  const r = await ctx.post("/api/auth/parent/verify-otp", { data: { phone, otp } });
  expect(r.ok(), await r.text()).toBeTruthy();
  return ctx;
}
const ids = async (r: any) => (await r.json()).data.entries.map((e: any) => e.studentId) as string[];

test.beforeAll(async () => { A = await makeTenant("a", 1); B = await makeTenant("b", 2); });
test.afterAll(async () => { await prisma.$disconnect(); });

test("unauthenticated read is refused", async () => {
  const ctx = await pwRequest.newContext({ baseURL: BASE });
  expect((await ctx.get(`/api/lesson-entries?studentId=${A.studentId}`)).status()).toBe(401);
});

test("ustadh: own halqa → 200; other institution and other halqa → 404; list is scoped", async () => {
  const ctx = await ustadhCtx(A.ustadhEmail);
  const own = await ctx.get(`/api/lesson-entries?studentId=${A.studentId}`);
  expect(own.status()).toBe(200);
  expect(await ids(own)).toEqual([A.studentId]);

  expect((await ctx.get(`/api/lesson-entries?studentId=${B.studentId}`)).status()).toBe(404);       // other institution
  expect((await ctx.get(`/api/lesson-entries?studentId=${A.otherStudentId}`)).status()).toBe(404);  // same institution, other ustadh's halqa

  const all = await ctx.get("/api/lesson-entries");
  expect(all.status()).toBe(200);
  const seen = await ids(all);
  expect(seen).toContain(A.studentId);
  expect(seen).not.toContain(B.studentId);
  expect(seen).not.toContain(A.otherStudentId);
});

test("parent: own child → 200; another family's child (even same institution) → 404", async () => {
  const ctx = await parentCtx(A.parentPhone);
  const own = await ctx.get(`/api/lesson-entries?studentId=${A.studentId}`);
  expect(own.status()).toBe(200);
  expect(await ids(own)).toEqual([A.studentId]);
  expect((await ctx.get(`/api/lesson-entries?studentId=${B.studentId}`)).status()).toBe(404);
  expect((await ctx.get(`/api/lesson-entries?studentId=${A.otherStudentId}`)).status()).toBe(404);
  const all = await ids(await ctx.get("/api/lesson-entries"));
  expect(all).toEqual([A.studentId]);
});

test("marketplace teacher and family roles → 403", async () => {
  const tctx = await pwRequest.newContext({ baseURL: BASE });
  const t = await tctx.post("/api/marketplace/signup/teacher", { data: { name: `Sec Teacher ${ts}`, email: `sec.t.${ts}@example.com`, phone: `+9230099${String(ts).slice(-5)}`, password: "TeacherPass123", gender: "MALE", residenceCountry: "Pakistan" } });
  expect(t.ok(), await t.text()).toBeTruthy();
  const fctx = await pwRequest.newContext({ baseURL: BASE });
  const f = await fctx.post("/api/marketplace/signup/parent", { data: { name: `Sec Family ${ts}`, email: `sec.f.${ts}@example.com`, phone: `+1415888${String(ts).slice(-4)}`, password: "ParentPass123", country: "United States" } });
  expect(f.ok(), await f.text()).toBeTruthy();
  for (const c of [tctx, fctx]) {
    expect((await c.get(`/api/lesson-entries?studentId=${A.studentId}`)).status()).toBe(403);
    expect((await c.get("/api/lesson-entries")).status()).toBe(403);
    // same hole class: admin-only reads and the WhatsApp relay must be closed to these roles
    expect((await c.get("/api/admin/tests")).status()).toBe(401);
    expect((await c.get("/api/admin/mutashabihat")).status()).toBe(401);
    expect((await c.get("/api/whatsapp/log")).status()).toBe(401);
    expect((await c.post("/api/whatsapp/send", { data: { to: "+923001234567", message: "hi" } })).status()).toBe(401);
  }
});

test("ustadh and parent cannot read admin aggregates", async () => {
  for (const c of [await ustadhCtx(A.ustadhEmail), await parentCtx(A.parentPhone)]) {
    expect((await c.get("/api/admin/tests")).status()).toBe(401);
    expect((await c.get("/api/admin/mutashabihat")).status()).toBe(401);
    expect((await c.get("/api/whatsapp/log")).status()).toBe(401);
  }
});

test("other student-scoped endpoints refuse cross-tenant ids", async () => {
  const u = await ustadhCtx(A.ustadhEmail);
  for (const path of [`/api/students/${B.studentId}/last-entry`, `/api/students/${B.studentId}/qaida`]) {
    const r = await u.get(path);
    expect([403, 404], `${path} → ${r.status()}`).toContain(r.status());
  }
  const post = await u.post(`/api/students/${B.studentId}/qaida/attempts`, { data: { takhti: 1, result: "PASS" } });
  expect([403, 404], `qaida/attempts POST → ${post.status()}`).toContain(post.status());
  const p = await parentCtx(A.parentPhone);
  const fees = await p.get(`/api/parent/fees?studentId=${B.studentId}`);
  expect([403, 404]).toContain(fees.status());
  const att = await u.get(`/api/attendance?batchId=`);   // sanity: own scope works
  expect(att.status()).toBe(200);
});
