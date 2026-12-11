// Program landing pages: /quran-teachers/hifz, /nazra, /tajweed,
// /quran-revision. Each pairs guidance for parents with the live list of
// listed teachers who offer the program. Rendered on the server so the
// content and the teacher list are in the HTML search engines receive.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MarketingNav from "@/components/ui/MarketingNav";
import MarketingFooter from "@/components/ui/MarketingFooter";
import { listPublicTeachers } from "@/lib/marketplace-public";
import { teacherPath } from "@/lib/marketplace-urls";
import { PROGRAM_PAGES, getProgramPage, type ProgramPage } from "@/lib/program-pages";
import { SITE_URL, jsonLd, pageMetadata } from "@/lib/seo";
import { colors, fonts } from "@/lib/tokens";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ program: string }> };

type Teacher = Awaited<ReturnType<typeof listPublicTeachers>>[number];

const PROGRAM_LABEL: Record<string, string> = { HIFZ: "Hifz", NAZRA: "Nazra", TAJWEED: "Tajweed", GIRDAAN: "Girdaan" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { program } = await params;
  const page = getProgramPage(program);
  if (!page) return {};
  return pageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/quran-teachers/${page.slug}`,
  });
}

function TeacherCard({ t }: { t: Teacher }) {
  const verified = t.verificationTier !== "UNVERIFIED";
  return (
    <Link href={teacherPath(t)} className="qtp-card">
      <div className="qtp-avatar">
        {t.user.avatar
          ? <img src={t.user.avatar} alt={t.user.name} width={56} height={56} />
          : <span aria-hidden="true">{t.gender === "FEMALE" ? "👩" : "👨"}</span>}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <h3 style={{ fontFamily: fonts.heading, fontWeight: 700, fontSize: 16, color: colors.n800, margin: 0 }}>{t.user.name}</h3>
          {verified && <span style={{ fontSize: 11, fontWeight: 700, color: colors.successText, background: colors.successBg, padding: "2px 8px", borderRadius: 999 }}>✓ Verified</span>}
        </div>
        <div style={{ fontSize: 13, color: colors.n600, marginTop: 4 }}>
          {t.gender === "FEMALE" ? "Mu'allimah" : "Qari"}
          {t.qiraat && <> · {t.qiraat}</>} · {t.residenceCountry}
          {t.yearsExperience != null && <> · {t.yearsExperience} yrs experience</>}
        </div>
        {t.avgRating != null && t.totalReviews > 0 && (
          <div style={{ fontSize: 13, color: colors.n600, marginTop: 2 }}>⭐ {t.avgRating.toFixed(1)} ({t.totalReviews} reviews)</div>
        )}
        {t.languages.length > 0 && <div style={{ fontSize: 12.5, color: colors.n500, marginTop: 2 }}>Teaches in {t.languages.join(", ")}</div>}
        {t.bio && <p className="qtp-bio">{t.bio}</p>}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
          {t.programsOffered.map(p => (
            <span key={p} style={{ fontSize: 11, fontWeight: 600, color: colors.primary, background: colors.green50, padding: "2px 8px", borderRadius: 999 }}>{PROGRAM_LABEL[p] ?? p}</span>
          ))}
        </div>
      </div>
      {t.hourlyRate != null && (
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontFamily: fonts.heading, fontWeight: 700, fontSize: 17, color: colors.primary }}>{t.currency} {t.hourlyRate}</div>
          <div style={{ fontSize: 11, color: colors.n500 }}>per hour</div>
        </div>
      )}
    </Link>
  );
}

function structuredData(page: ProgramPage, teachers: Teacher[]) {
  const url = `${SITE_URL}/quran-teachers/${page.slug}`;
  const data: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "HifzPro", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Quran teachers", item: `${SITE_URL}/marketplace` },
        { "@type": "ListItem", position: 3, name: page.name, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faqs.map(f => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];
  if (teachers.length > 0) {
    data.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: page.h1,
      itemListElement: teachers.map((t, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}${teacherPath(t)}`,
        name: t.user.name,
      })),
    });
  }
  return data;
}

export default async function ProgramTeachersPage({ params }: Props) {
  const { program } = await params;
  const page = getProgramPage(program);
  if (!page) notFound();

  let teachers: Teacher[] = [];
  try {
    teachers = await listPublicTeachers({ program: page.program });
  } catch (e) {
    console.error("[program page] DB error:", e);
  }

  const others = PROGRAM_PAGES.filter(p => p.slug !== page.slug);

  return (
    <div style={{ background: colors.white, minHeight: "100vh", color: colors.n800, fontFamily: fonts.body }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData(page, teachers)) }} />
      <MarketingNav />

      {/* Hero */}
      <section style={{ background: `linear-gradient(160deg, ${colors.deep} 0%, ${colors.primary} 100%)`, color: colors.white }}>
        <div className="qtp-wrap" style={{ paddingTop: 40, paddingBottom: 48 }}>
          <nav aria-label="Breadcrumb" style={{ display: "flex", gap: 8, fontFamily: fonts.mono, fontSize: 11, marginBottom: 20, flexWrap: "wrap" }}>
            <Link href="/" style={{ color: "rgba(255,255,255,0.65)", textDecoration: "none" }}>Home</Link>
            <span style={{ color: "rgba(255,255,255,0.4)" }}>/</span>
            <Link href="/marketplace" style={{ color: "rgba(255,255,255,0.65)", textDecoration: "none" }}>Quran teachers</Link>
            <span style={{ color: "rgba(255,255,255,0.4)" }}>/</span>
            <span style={{ color: colors.goldLight }}>{page.name}</span>
          </nav>
          <div lang="ar" dir="rtl" style={{ fontFamily: "'Scheherazade New', serif", fontSize: 26, color: colors.goldLight, marginBottom: 6, textAlign: "left" }}>{page.arabic}</div>
          <h1 style={{ fontFamily: fonts.display, fontSize: "clamp(30px,5vw,46px)", fontWeight: 700, margin: 0, lineHeight: 1.12, textWrap: "balance" as any }}>{page.h1}</h1>
          <p style={{ fontSize: 16.5, lineHeight: 1.65, color: "rgba(255,255,255,0.82)", maxWidth: 620, margin: "14px 0 0" }}>{page.lead}</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
            <a href="#teachers" className="qtp-btn qtp-btn-gold">
              {teachers.length > 0 ? `See ${teachers.length} ${teachers.length === 1 ? "teacher" : "teachers"}` : "See teachers"}
            </a>
            <Link href="/marketplace/join/parent" className="qtp-btn qtp-btn-ghost">Create a free parent account</Link>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="qtp-wrap" style={{ paddingTop: 40, paddingBottom: 8 }}>
        <div style={{ maxWidth: 720, display: "grid", gap: 14 }}>
          {page.intro.map((para, i) => (
            <p key={i} style={{ fontSize: 16, lineHeight: 1.75, color: colors.n700, margin: 0 }}>{para}</p>
          ))}
        </div>
      </section>

      {/* Teachers */}
      <section id="teachers" className="qtp-wrap" style={{ paddingTop: 32, paddingBottom: 24, scrollMarginTop: 80 }}>
        <h2 className="qtp-h2">{page.name} teachers on HifzPro</h2>
        {teachers.length > 0 ? (
          <div style={{ display: "grid", gap: 12 }}>
            {teachers.map(t => <TeacherCard key={t.id} t={t} />)}
          </div>
        ) : (
          <div style={{ background: colors.n50, border: `1px solid ${colors.n200}`, borderRadius: 14, padding: 20, fontSize: 14.5, color: colors.n600, lineHeight: 1.6 }}>
            No teachers are listing {page.name} lessons right now.{" "}
            <Link href="/marketplace" style={{ color: colors.primary, fontWeight: 600 }}>Browse all Quran teachers</Link>, many of whom teach several programs.
          </div>
        )}
        <div style={{ marginTop: 14, fontSize: 14 }}>
          <Link href="/marketplace" style={{ color: colors.primary, fontWeight: 600 }}>Filter all teachers by language, country, gender and age group →</Link>
        </div>
      </section>

      {/* How it works */}
      <section style={{ background: colors.n50, marginTop: 24 }}>
        <div className="qtp-wrap" style={{ paddingTop: 44, paddingBottom: 44 }}>
          <h2 className="qtp-h2">{page.stepsTitle}</h2>
          <ol className="qtp-steps">
            {page.steps.map((s, i) => (
              <li key={i} className="qtp-step">
                <div style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.gold, fontWeight: 700, letterSpacing: 1 }}>STEP {i + 1}</div>
                <h3 style={{ fontFamily: fonts.heading, fontSize: 16.5, fontWeight: 700, margin: "6px 0 6px", color: colors.n800 }}>{s.title}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.65, color: colors.n600, margin: 0 }}>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* What to look for */}
      <section className="qtp-wrap" style={{ paddingTop: 44, paddingBottom: 8 }}>
        <h2 className="qtp-h2">What to look for in {page.teacherNoun}</h2>
        <ul style={{ maxWidth: 720, margin: 0, paddingLeft: 20, display: "grid", gap: 10 }}>
          {page.lookFor.map((item, i) => (
            <li key={i} style={{ fontSize: 15.5, lineHeight: 1.65, color: colors.n700 }}>{item}</li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="qtp-wrap" style={{ paddingTop: 44, paddingBottom: 24 }}>
        <h2 className="qtp-h2">Frequently asked questions</h2>
        <div style={{ maxWidth: 760, display: "grid", gap: 10 }}>
          {page.faqs.map((f, i) => (
            <details key={i} className="qtp-faq" open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Other programs + CTA */}
      <section className="qtp-wrap" style={{ paddingTop: 24, paddingBottom: 64 }}>
        <h2 className="qtp-h2">Other programs</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {others.map(o => (
            <Link key={o.slug} href={`/quran-teachers/${o.slug}`} className="qtp-chip">{o.name} teachers</Link>
          ))}
        </div>
        <div className="qtp-cta">
          <div>
            <h2 style={{ fontFamily: fonts.heading, fontSize: 20, fontWeight: 700, margin: 0, color: colors.white }}>Are you a Quran teacher?</h2>
            <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.78)", fontSize: 14.5, lineHeight: 1.6 }}>List your {page.name} lessons on HifzPro and get booked by families worldwide.</p>
          </div>
          <Link href="/marketplace/join/teacher" className="qtp-btn qtp-btn-gold">Teach on HifzPro</Link>
        </div>
      </section>

      <MarketingFooter />

      <style dangerouslySetInnerHTML={{ __html: `
        .qtp-wrap { max-width: 1000px; margin: 0 auto; padding-left: 20px; padding-right: 20px; box-sizing: border-box; }
        .qtp-h2 { font-family: 'Outfit', sans-serif; font-size: 22px; font-weight: 700; color: ${colors.n800}; margin: 0 0 16px; }
        .qtp-btn { display: inline-flex; align-items: center; padding: 11px 20px; border-radius: 10px; font-weight: 700; font-size: 14.5px; text-decoration: none; }
        .qtp-btn-gold { background: ${colors.gold}; color: ${colors.white}; }
        .qtp-btn-ghost { border: 1.5px solid rgba(255,255,255,0.45); color: ${colors.white}; }
        .qtp-card { display: flex; gap: 14px; align-items: flex-start; background: ${colors.white}; border: 1px solid ${colors.n200}; border-radius: 16px; padding: 18px; text-decoration: none; transition: box-shadow .15s ease, transform .15s ease; }
        .qtp-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.08); transform: translateY(-1px); }
        .qtp-avatar { width: 56px; height: 56px; border-radius: 50%; background: ${colors.green100}; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; overflow: hidden; }
        .qtp-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .qtp-bio { font-size: 13.5px; color: ${colors.n700}; margin: 6px 0 0; line-height: 1.55; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
        .qtp-steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
        .qtp-step { background: ${colors.white}; border: 1px solid ${colors.n200}; border-radius: 14px; padding: 18px; }
        .qtp-faq { border: 1px solid ${colors.n200}; border-radius: 12px; padding: 0 18px; background: ${colors.white}; }
        .qtp-faq summary { cursor: pointer; font-weight: 700; font-size: 15.5px; color: ${colors.n800}; padding: 15px 0; }
        .qtp-faq p { margin: 0 0 16px; font-size: 15px; line-height: 1.7; color: ${colors.n600}; }
        .qtp-chip { padding: 9px 16px; border-radius: 999px; border: 1.5px solid ${colors.n200}; color: ${colors.primary}; font-weight: 600; font-size: 14px; text-decoration: none; background: ${colors.white}; }
        .qtp-chip:hover { border-color: ${colors.primary}; }
        .qtp-cta { margin-top: 36px; display: flex; gap: 18px; align-items: center; justify-content: space-between; flex-wrap: wrap; background: linear-gradient(160deg, ${colors.deep} 0%, ${colors.primary} 100%); border-radius: 18px; padding: 24px; }
        @media (max-width: 560px) {
          .qtp-card { flex-wrap: wrap; }
          .qtp-card > div:last-child { text-align: left !important; }
        }
      ` }} />
    </div>
  );
}
