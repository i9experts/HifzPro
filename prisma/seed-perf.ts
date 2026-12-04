// prisma/seed-perf.ts — LOCAL PERF DATA ONLY (run after prisma/seed.ts).
//   set -a; . ./.env; set +a; npx tsx prisma/seed-perf.ts
// A dedicated ustadh (perf.ustadh@test.hifz / Perf@1234) with ONE halqa of 520 students, so list /
// attendance / dashboard performance can be profiled without touching the other test fixtures.
// Rerunnable: users, batch and students are upserted on natural keys.
import { PrismaClient, Role, Program } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const N = 520;

async function main() {
  const inst = await prisma.institution.findUniqueOrThrow({ where: { slug: "al-noor-institute" } });
  const campus = await prisma.campus.findFirstOrThrow({ where: { institutionId: inst.id } });
  const user = await prisma.user.upsert({
    where: { email: "perf.ustadh@test.hifz" }, update: {},
    create: { institutionId: inst.id, campusId: campus.id, role: Role.USTADH, name: "Perf Ustadh", email: "perf.ustadh@test.hifz", phone: "+923005559999", passwordHash: await bcrypt.hash("Perf@1234", 10) },
  });
  const ustadh = await prisma.ustadh.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
  const batch = (await prisma.batch.findFirst({ where: { campusId: campus.id, ustadhId: ustadh.id, name: "Perf Halqa" } }))
    ?? await prisma.batch.create({ data: { campusId: campus.id, ustadhId: ustadh.id, name: "Perf Halqa", program: Program.HIFZ, maxStudents: 1000 } });
  for (let i = 1; i <= N; i++) {
    const enr = `PERF-${String(i).padStart(4, "0")}`;
    const st = await prisma.student.upsert({
      where: { enrollmentNumber: enr }, update: {},
      create: { campusId: campus.id, batchId: batch.id, enrollmentNumber: enr, name: `Perf Student ${String(i).padStart(3, "0")}`, program: Program.HIFZ },
    });
    const has = await prisma.studentProgress.findUnique({ where: { studentId: st.id } });
    if (!has) await prisma.studentProgress.create({ data: { studentId: st.id, currentJuz: 1 + (i % 30), currentSurah: 2, currentAyah: 1, currentPage: 2 + (i % 590), totalJuzMemorized: i % 30, percentComplete: Math.round(((i % 30) / 30) * 100) } });
  }
  console.log(`Perf data ready: perf.ustadh@test.hifz / Perf@1234 — ${N} students in "Perf Halqa"`);
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
