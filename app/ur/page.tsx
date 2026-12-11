// /ur — Urdu landing page for Pakistani madrasas and Hifz institutes.
// The Urdu counterpart of the homepage (linked to it with hreflang), so
// Urdu searches have a real Urdu page to land on. Server-rendered, static.
import type { Metadata } from "next";
import Link from "next/link";
import MarketingNav from "@/components/ui/MarketingNav";
import MarketingFooter from "@/components/ui/MarketingFooter";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { colors, fonts } from "@/lib/tokens";

const title = "حفظ پرو — مدارس کے لیے حفظ و ناظرہ مینجمنٹ سسٹم";
const description =
  "کاغذی حفظ ڈائری کی جگہ سبق، سبقی اور منزل کا مکمل ریکارڈ، حاضری، ٹیسٹ، فیس، اسناد اور والدین کو واٹس ایپ پر روزانہ رپورٹ۔ 14 دن مفت آزمائیں۔";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: {
    canonical: "/ur",
    languages: { en: "/", ur: "/ur", "x-default": "/" },
  },
  openGraph: { title, description, url: "/ur", siteName: SITE_NAME, type: "website", locale: "ur_PK", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
};

const FEATURES = [
  { t: "سبق، سبقی، منزل", d: "ہر طالب علم کا روزانہ سبق، سبقی اور منزل گریڈ اور غلطیوں کے ساتھ محفوظ۔ کون سا پارہ کمزور ہو رہا ہے، فوراً نظر آتا ہے۔" },
  { t: "منزل کی صحت", d: "ہر طالب علم کی منزل کا اسکور، تاکہ استاد کو معلوم ہو کہ کن پاروں کی دہرائی پہلے کروانی ہے۔" },
  { t: "حاضری", d: "ایک ٹچ میں پورے حلقے کی حاضری، غیر حاضری کی وجہ، اور والدین کو خودکار اطلاع۔" },
  { t: "والدین کو واٹس ایپ رپورٹ", d: "سبق درج ہوتے ہی والدین کو اردو یا انگریزی میں واٹس ایپ پیغام — بچے کی پیش رفت روزانہ گھر تک۔" },
  { t: "ٹیسٹ اور امتحانات", d: "پارہ ٹیسٹ، ترتیب ٹیسٹ اور دیگر امتحانات کا ریکارڈ، 30 پاروں کا بصری بورڈ، اور نتائج والدین کو۔" },
  { t: "فیس مینجمنٹ", d: "فیس اسٹرکچر، وصولی، رسیدیں، بقایا جات اور اسکالرشپ — سب ایک جگہ۔" },
  { t: "سند اور سرٹیفکیٹ", d: "حفظ یا ناظرہ مکمل ہونے پر QR تصدیق کے ساتھ دو لسانی سند۔" },
  { t: "متشابہات", d: "ملتے جلتے آیات کی نشاندہی، تاکہ منزل میں سب سے عام غلطیوں پر خاص توجہ دی جا سکے۔" },
  { t: "کئی کیمپس", d: "ایک ادارہ، کئی کیمپس — سب کی رپورٹیں اور تجزیہ ایک ہی ڈیش بورڈ پر۔" },
];

const PROGRAMS = [
  { t: "حفظ القرآن", d: "پہلے سبق سے ختم اور سند تک مکمل حفظ کا سفر۔" },
  { t: "ناظرہ", d: "قاعدہ سے لے کر قرآن مجید کے مکمل ختم تک روانی اور تجوید کے ساتھ۔" },
  { t: "تجوید / قاعدہ", d: "قاعدہ کے ہر سبق اور تجوید کے ہر قاعدے کی پیش رفت۔" },
  { t: "گردان / دہرائی", d: "حفاظ کے لیے منظم دہرائی کے دور، کمزور پاروں کی نشاندہی کے ساتھ۔" },
];

const STEPS = [
  { t: "مفت اکاؤنٹ بنائیں", d: "دو منٹ میں اپنے ادارے کا اکاؤنٹ بنائیں۔ کوئی کریڈٹ کارڈ نہیں۔" },
  { t: "پانچ منٹ میں سیٹ اپ", d: "کیمپس، اساتذہ اور حلقے شامل کریں اور پہلے طالب علم کا داخلہ کریں۔" },
  { t: "پہلے دن سے کام شروع", d: "سبق درج کرنا شروع کریں — والدین کو واٹس ایپ رپورٹیں خود بخود جانا شروع ہو جائیں گی۔" },
];

// Mirrors the PKR plans on app/pricing/page.tsx.
const PLANS = [
  { t: "مفت آزمائش", price: "مفت", period: "14 دن", students: "20 طلبہ تک" },
  { t: "بنیادی", price: "2,999 روپے", period: "ماہانہ", students: "50 طلبہ تک" },
  { t: "پروفیشنل", price: "5,999 روپے", period: "ماہانہ", students: "200 طلبہ تک", highlight: true },
  { t: "انٹرپرائز", price: "9,999 روپے", period: "ماہانہ", students: "لامحدود طلبہ" },
];

const urdu = "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif";

export default function UrduLandingPage() {
  return (
    <div style={{ background: colors.white, minHeight: "100vh", color: colors.n800, fontFamily: fonts.body }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap" />
      <MarketingNav />

      <main lang="ur" dir="rtl" className="ur-page">
        {/* Hero */}
        <section style={{ background: `linear-gradient(180deg, ${colors.green50} 0%, ${colors.white} 100%)` }}>
          <div className="ur-wrap" style={{ paddingTop: 48, paddingBottom: 56, textAlign: "center" }}>
            <p className="ur-kicker">حفظ و ناظرہ مینجمنٹ سسٹم</p>
            <h1 className="ur-h1">مدرسے کی حفظ ڈائری، اب ڈیجیٹل</h1>
            <p className="ur-lead">
              سبق، سبقی اور منزل کا مکمل ریکارڈ، حاضری، ٹیسٹ، فیس اور اسناد — اور والدین کو ہر روز واٹس ایپ پر بچے کی رپورٹ۔
              پاکستان کے حفظ کے اداروں، مسجد کے حلقوں اور اساتذہ کے لیے بنایا گیا۔
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 28 }}>
              <Link href="/signup" className="ur-btn ur-btn-primary">14 دن مفت آزمائیں</Link>
              <Link href="/demo" className="ur-btn ur-btn-outline">لائیو ڈیمو بک کریں</Link>
            </div>
            <p style={{ marginTop: 18, fontSize: 14, color: colors.n500 }}>
              <Link href="/" lang="en" dir="ltr" style={{ color: colors.primary }}>Read in English</Link>
            </p>
          </div>
        </section>

        {/* Problem */}
        <section className="ur-wrap" style={{ paddingTop: 40, paddingBottom: 16 }}>
          <div style={{ maxWidth: 760, margin: "0 auto" }}>
            <h2 className="ur-h2">کاغذی ڈائری کہاں کمزور پڑتی ہے؟</h2>
            <p className="ur-p">
              کاغذی ڈائری میں آج کا سبق تو لکھا جاتا ہے، مگر یہ معلوم کرنا مشکل ہوتا ہے کہ کس طالب علم کی منزل کمزور ہو رہی ہے، کون سے پارے بار بار غلط سنائے جا رہے ہیں، یا کون سا بچہ مسلسل غیر حاضر ہے۔
              والدین کو بچے کی پیش رفت کا علم اکثر مہینوں بعد ہوتا ہے۔
            </p>
            <p className="ur-p">
              حفظ پرو ہر سبق کو محفوظ کر کے یہ سب ایک نظر میں دکھاتا ہے — استاد کو، ناظم کو اور والدین کو۔
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="ur-wrap" style={{ paddingTop: 32, paddingBottom: 40 }}>
          <h2 className="ur-h2" style={{ textAlign: "center" }}>حفظ پرو میں کیا کچھ ہے</h2>
          <div className="ur-grid">
            {FEATURES.map(f => (
              <div key={f.t} className="ur-card">
                <h3 className="ur-h3">{f.t}</h3>
                <p className="ur-small">{f.d}</p>
              </div>
            ))}
          </div>
          <p style={{ textAlign: "center", marginTop: 20 }}>
            <Link href="/features" style={{ color: colors.primary, fontWeight: 600 }}>تمام 18 ماڈیولز دیکھیں (انگریزی)</Link>
          </p>
        </section>

        {/* Programs */}
        <section style={{ background: colors.n50 }}>
          <div className="ur-wrap" style={{ paddingTop: 44, paddingBottom: 44 }}>
            <h2 className="ur-h2" style={{ textAlign: "center" }}>تمام شعبے، ایک نظام</h2>
            <div className="ur-grid ur-grid-4">
              {PROGRAMS.map(p => (
                <div key={p.t} className="ur-card">
                  <h3 className="ur-h3">{p.t}</h3>
                  <p className="ur-small">{p.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Steps */}
        <section className="ur-wrap" style={{ paddingTop: 44, paddingBottom: 24 }}>
          <h2 className="ur-h2" style={{ textAlign: "center" }}>آغاز کیسے کریں</h2>
          <ol className="ur-steps">
            {STEPS.map((s, i) => (
              <li key={s.t} className="ur-card">
                <div className="ur-step-no">{(i + 1).toLocaleString("ur-PK")}</div>
                <h3 className="ur-h3">{s.t}</h3>
                <p className="ur-small">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Pricing */}
        <section className="ur-wrap" style={{ paddingTop: 36, paddingBottom: 40 }}>
          <h2 className="ur-h2" style={{ textAlign: "center" }}>قیمتیں</h2>
          <div className="ur-grid ur-grid-4">
            {PLANS.map(p => (
              <div key={p.t} className="ur-card" style={p.highlight ? { borderColor: colors.primary, boxShadow: "0 6px 20px rgba(13,92,58,0.12)" } : undefined}>
                <h3 className="ur-h3">{p.t}</h3>
                <div style={{ fontFamily: fonts.heading, fontSize: 24, fontWeight: 700, color: colors.primary, margin: "4px 0" }}>{p.price}</div>
                <p className="ur-small">{p.period} · {p.students}</p>
              </div>
            ))}
          </div>
          <p style={{ textAlign: "center", marginTop: 16 }}>
            <Link href="/pricing" style={{ color: colors.primary, fontWeight: 600 }}>تفصیلی موازنہ دیکھیں</Link>
          </p>
        </section>

        {/* Marketplace */}
        <section className="ur-wrap" style={{ paddingBottom: 40 }}>
          <div className="ur-card" style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
            <h2 className="ur-h2" style={{ marginBottom: 8 }}>اپنے بچے کے لیے قرآن کے استاد تلاش کر رہے ہیں؟</h2>
            <p className="ur-small" style={{ marginBottom: 16 }}>
              حفظ پرو مارکیٹ پلیس پر تصدیق شدہ قاری اور معلمات آن لائن حفظ، ناظرہ اور تجوید پڑھاتے ہیں۔
            </p>
            <Link href="/marketplace" className="ur-btn ur-btn-outline">اساتذہ دیکھیں</Link>
          </div>
        </section>

        {/* CTA */}
        <section style={{ background: `linear-gradient(160deg, ${colors.deep} 0%, ${colors.primary} 100%)` }}>
          <div className="ur-wrap" style={{ paddingTop: 44, paddingBottom: 48, textAlign: "center", color: colors.white }}>
            <h2 className="ur-h2" style={{ color: colors.white }}>آج ہی اپنے مدرسے کو حفظ پرو پر لائیں</h2>
            <p className="ur-p" style={{ color: "rgba(255,255,255,0.82)", maxWidth: 640, margin: "0 auto 24px" }}>
              سوالات ہیں؟ ہماری کراچی کی ٹیم سے واٹس ایپ پر بات کریں: <span dir="ltr" lang="en">+92 300 2517280</span>
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/signup" className="ur-btn ur-btn-gold">مفت آزمائش شروع کریں</Link>
              <a href="https://wa.me/923002517280" className="ur-btn ur-btn-ghost" rel="noopener">واٹس ایپ کریں</a>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />

      <style dangerouslySetInnerHTML={{ __html: `
        main.ur-page, main.ur-page h1, main.ur-page h2, main.ur-page h3, main.ur-page p, main.ur-page a, main.ur-page li { font-family: ${urdu}; }
        main.ur-page [lang="en"] { font-family: ${fonts.body}; }
        .ur-wrap { max-width: 1080px; margin: 0 auto; padding-left: 20px; padding-right: 20px; box-sizing: border-box; }
        .ur-kicker { font-size: 15px; color: ${colors.primary}; font-weight: 600; margin: 0 0 8px; }
        .ur-h1 { font-size: clamp(30px, 5.5vw, 50px); font-weight: 700; color: ${colors.n800}; margin: 0; line-height: 1.9; }
        .ur-lead { font-size: 18px; line-height: 2.2; color: ${colors.n600}; max-width: 720px; margin: 12px auto 0; }
        .ur-h2 { font-size: 26px; font-weight: 700; color: ${colors.n800}; margin: 0 0 18px; line-height: 1.9; }
        .ur-h3 { font-size: 18px; font-weight: 700; color: ${colors.n800}; margin: 0 0 6px; line-height: 1.9; }
        .ur-p { font-size: 17px; line-height: 2.3; color: ${colors.n700}; margin: 0 0 14px; }
        .ur-small { font-size: 15px; line-height: 2.1; color: ${colors.n600}; margin: 0; }
        .ur-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
        .ur-grid-4 { grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
        .ur-card { background: ${colors.white}; border: 1px solid ${colors.n200}; border-radius: 14px; padding: 18px 20px; }
        .ur-steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
        .ur-step-no { font-size: 22px; font-weight: 700; color: ${colors.gold}; }
        .ur-btn { display: inline-flex; align-items: center; padding: 10px 22px; border-radius: 10px; font-weight: 700; font-size: 16px; text-decoration: none; line-height: 2; }
        .ur-btn-primary { background: ${colors.primary}; color: ${colors.white}; }
        .ur-btn-outline { border: 1.5px solid ${colors.primary}; color: ${colors.primary}; background: ${colors.white}; }
        .ur-btn-gold { background: ${colors.gold}; color: ${colors.white}; }
        .ur-btn-ghost { border: 1.5px solid rgba(255,255,255,0.5); color: ${colors.white}; }
      ` }} />
    </div>
  );
}
