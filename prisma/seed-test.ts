// prisma/seed-test.ts — LOCAL TEST DATA ONLY (run after prisma/seed.ts).
//   set -a; . ./.env; set +a; npx tsx prisma/seed-test.ts
// Creates: a parent (phone login, OTP read from otp_tokens), fees,
// announcements, two marketplace teachers, a marketplace family, and
// bookings so every role in the mobile app has data to show.
// RERUNNABLE: every record is upserted / find-or-created on a natural key, so running it twice
// (or on top of a test-mutated database) never throws and never duplicates; seeded booking
// statuses are reset to their seed values.
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const inst = await prisma.institution.findUniqueOrThrow({ where: { slug: "al-noor-institute" } });
  const campus = await prisma.campus.findFirstOrThrow({ where: { institutionId: inst.id } });
  const batch = await prisma.batch.findFirstOrThrow({ where: { campusId: campus.id } });
  const kids = await prisma.student.findMany({ where: { batchId: batch.id }, orderBy: { name: "asc" }, take: 2 });

  // ── Parent (PARENT role, phone + OTP) ──
  const parentUser = await prisma.user.upsert({
    where: { phone: "+923005550001" },
    update: {},
    create: { institutionId: inst.id, campusId: campus.id, role: Role.PARENT, name: "Test Parent", phone: "+923005550001", whatsapp: "+923005550001" },
  });
  const parent = await prisma.parent.upsert({ where: { userId: parentUser.id }, update: {}, create: { userId: parentUser.id } });
  for (const k of kids) await prisma.guardian.updateMany({ where: { studentId: k.id }, data: { parentId: parent.id } });

  // ── Fees for first child: paid / pending / overdue ──
  const fs = (await prisma.feeStructure.findFirst({ where: { campusId: campus.id, name: "Monthly Tuition" } }))
    ?? await prisma.feeStructure.create({ data: { campusId: campus.id, name: "Monthly Tuition", amount: 3000 } });
  const now = new Date();
  const mk = async (i: number, month: number, status: string, paid: number) => {
    const where = { studentId: kids[0].id, feeStructureId: fs.id, month, year: now.getFullYear() };
    const data = {
      ...where, amount: 3000, paidAmount: paid, status,
      paymentDate: paid > 0 ? new Date() : null, paymentMethod: paid > 0 ? "CASH" : null, receiptNumber: `TEST-SEED-${kids[0].id}-${i}`,
    };
    const ex = await prisma.feePayment.findFirst({ where });
    return ex ? prisma.feePayment.update({ where: { id: ex.id }, data: { amount: data.amount, paidAmount: data.paidAmount, status: data.status } }) : prisma.feePayment.create({ data: data as any });
  };
  await mk(1, 9, "PAID", 3000); await mk(2, 10, "OVERDUE", 0); await mk(3, 11, "PENDING", 0);

  // ── Announcements (only #1–#3 must reach this parent) ──
  const n = async (title: string, audience: string, mins: number) =>
    (await prisma.notification.findFirst({ where: { institutionId: inst.id, title } }))
      ?? prisma.notification.create({ data: { institutionId: inst.id, title, body: `${title} — body text`, audience, createdAt: new Date(Date.now() - mins * 60000) } });
  await n("Eid holiday", "All Parents", 10);
  await n("Halqa A exam week", `Batch: ${batch.name}`, 60);
  await n("Hifz parents meeting", "Program: HIFZ", 120);
  await n("Nazrah-only notice", "Program: NAZRA", 5);
  await n("Other batch notice", "Batch: Some Other Batch", 3);

  // ── Super admin (used by app integration tests to approve/reject teacher applications) ──
  await prisma.user.upsert({
    where: { email: "super@test.hifz" }, update: {},
    create: { role: Role.SUPER_ADMIN, name: "Super Test", email: "super@test.hifz", passwordHash: await bcrypt.hash("Super@123", 10) },
  });

  // ── Marketplace teachers ──
  const pw = await bcrypt.hash("Teacher@123", 10);
  const mkTeacher = async (email: string, phone: string, name: string, listed: boolean) => {
    const u = await prisma.user.upsert({
      where: { email }, update: {},
      create: { role: Role.MARKETPLACE_TEACHER, name, email, phone, whatsapp: phone, passwordHash: pw, teacherProfile: { create: {
        gender: "MALE", residenceCountry: "Pakistan", bio: "Experienced Quran teacher.", qualification: "Hafiz, Alim", qiraat: "Hafs", yearsExperience: 8,
        languages: ["Urdu", "English"], countriesServed: ["UK", "USA"], ageGroupsTaught: ["5-8", "9-12"], programsOffered: ["HIFZ", "NAZRA"],
        hourlyRate: 12, verificationTier: "ID_VERIFIED", isListed: listed, avgRating: 4.8, totalReviews: 12, avgResponseMinutes: 15,
      } } },
      include: { teacherProfile: true },
    });
    return prisma.teacherProfile.findUniqueOrThrow({ where: { userId: u.id } });
  };
  const t1 = await mkTeacher("teacher@test.hifz", "+923005550002", "Qari Test Teacher", true);
  const t2 = await mkTeacher("teacher2@test.hifz", "+923005550003", "Ustadha Second Teacher", true);
  for (const [d, s, e] of [[1, "16:00", "17:00"], [3, "18:00", "19:00"]] as const)
    if (!(await prisma.teacherAvailabilitySlot.findFirst({ where: { teacherId: t1.id, dayOfWeek: d, startTime: s, endTime: e } })))
      await prisma.teacherAvailabilitySlot.create({ data: { teacherId: t1.id, dayOfWeek: d, startTime: s, endTime: e, timezone: "Asia/Karachi" } });

  // ── Marketplace family + inquiry + bookings ──
  const famUser = await prisma.user.upsert({
    where: { email: "family@test.hifz" }, update: {},
    create: { role: Role.MARKETPLACE_PARENT, name: "Test Family", email: "family@test.hifz", phone: "+923005550004", whatsapp: "+923005550004", passwordHash: await bcrypt.hash("Family@123", 10), marketplaceParent: { create: { country: "UK" } } },
  });
  const fam = await prisma.marketplaceParentProfile.findUniqueOrThrow({ where: { userId: famUser.id } });
  const inq = await prisma.teacherInquiry.upsert({
    where: { teacherId_parentId: { teacherId: t1.id, parentId: fam.id } },
    update: { status: "ACCEPTED" },
    create: { teacherId: t1.id, parentId: fam.id, status: "ACCEPTED" },
  });
  const t1User = await prisma.user.findUniqueOrThrow({ where: { id: t1.userId } });
  if ((await prisma.teacherMessage.count({ where: { inquiryId: inq.id } })) === 0) {
    await prisma.teacherMessage.create({ data: { inquiryId: inq.id, senderId: famUser.id, body: "Assalamu alaikum, I'd like lessons for my son." } });
    await prisma.teacherMessage.create({ data: { inquiryId: inq.id, senderId: t1User.id, body: "Wa alaikum assalam! Happy to help." } });
  }
  const bk = async (studentName: string, status: "PAYMENT_CONFIRMED" | "ACCEPTED" | "PROPOSED", day: number) => {
    const ex = await prisma.booking.findFirst({ where: { inquiryId: inq.id, studentName, dayOfWeek: day } });
    if (ex) return prisma.booking.update({ where: { id: ex.id }, data: { status } });   // reset to seed state
    return prisma.booking.create({ data: { inquiryId: inq.id, teacherId: t1.id, parentId: fam.id, proposedById: famUser.id, dayOfWeek: day, startTime: "16:00", endTime: "17:00", timezone: "Asia/Karachi", program: "HIFZ", hourlyRate: 12, studentName, status } });
  };
  await bk("Zayd", "PAYMENT_CONFIRMED", 1);
  await bk("Maryam", "ACCEPTED", 3);
  await bk("Ignored (proposed)", "PROPOSED", 5);
  console.log("Test data ready:\n  Parent phone +923005550001 (OTP in otp_tokens)\n  Teacher teacher@test.hifz / Teacher@123\n  Family family@test.hifz / Family@123");
  void t2;
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
