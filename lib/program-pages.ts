// lib/program-pages.ts
// Copy for the /quran-teachers/<program> landing pages. Each page pairs this
// guidance with the live list of listed teachers who offer the program.
// Keep claims general and accurate: no invented statistics or prices.

export type ProgramSlug = "hifz" | "nazra" | "tajweed" | "quran-revision";

export interface ProgramPage {
  slug: ProgramSlug;
  /** Program enum value used to filter teachers. */
  program: "HIFZ" | "NAZRA" | "TAJWEED" | "GIRDAAN";
  /** Short name for links and breadcrumbs. */
  name: string;
  /** "a Hifz teacher", used in headings. */
  teacherNoun: string;
  arabic: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  lead: string;
  intro: string[];
  stepsTitle: string;
  steps: { title: string; body: string }[];
  lookFor: string[];
  faqs: { q: string; a: string }[];
}

export const PROGRAM_PAGES: ProgramPage[] = [
  {
    slug: "hifz",
    teacherNoun: "a Hifz teacher",
    program: "HIFZ",
    name: "Hifz",
    arabic: "حفظ القرآن",
    metaTitle: "Online Hifz Teachers — Memorize the Quran with a Hafiz",
    metaDescription:
      "Find an online Hifz teacher for your child or yourself. Daily Sabaq, Sabqi and Manzil with a Hafiz or Hafiza, verified profiles, parent reviews and trial lessons.",
    h1: "Online Hifz teachers",
    lead: "Memorize the Quran one lesson at a time, with a Hafiz or Hafiza who listens to every Sabaq live.",
    intro: [
      "Hifz is the memorization of the whole Quran. It is built on three daily parts: the Sabaq (the new lesson), the Sabqi (the portion memorized over the last few days or weeks) and the Manzil (older memorization that has to be revised regularly so it is not lost).",
      "Online Hifz works when the teacher hears the student recite every day, corrects mistakes immediately and keeps the three parts in balance. A student who adds new Sabaq quickly but neglects Manzil will forget earlier Paras; a good teacher watches both.",
      "The teachers below offer Hifz lessons online. Each profile shows their qiraah, experience, the age groups they teach, their languages, availability and reviews from parents who booked them.",
    ],
    stepsTitle: "How online Hifz lessons usually work",
    steps: [
      { title: "Trial and assessment", body: "The teacher listens to the student read to check fluency and Tajweed. Hifz normally starts once a student can read from the Mushaf fluently (Nazra); if not, the teacher may start there first." },
      { title: "Daily Sabaq", body: "The student memorizes a new portion, sized to their age and ability, and recites it to the teacher from memory." },
      { title: "Sabqi", body: "The recently memorized portion is recited again so it settles before it joins the Manzil." },
      { title: "Manzil", body: "Older Paras are revised on a rotation, so the whole of what has been memorized stays strong all the way to the Khatm." },
    ],
    lookFor: [
      "A Hafiz or Hafiza, ideally with an ijazah or sanad, who has taken students through Hifz before.",
      "Experience with your child's age group; teaching a seven-year-old is very different from teaching a teenager.",
      "Availability on five or six days a week at a time that suits your time zone, because Hifz needs daily practice.",
      "A teacher who gives as much attention to Sabqi and Manzil as to the new Sabaq.",
      "A language you and your child share, so the teacher can explain corrections and talk to you about progress.",
    ],
    faqs: [
      { q: "How long does it take to complete Hifz online?", a: "It varies a great deal with the student's age, the size of the daily lesson and how consistent the lessons are. Full-time students in a madrasa often take two to three years; students memorizing part-time alongside school usually take longer. Steady daily lessons and strong Manzil revision matter more than speed." },
      { q: "What age can a child start Hifz?", a: "Many children start between five and seven, once they can read the Quran fluently. There is no upper age limit: teenagers and adults memorize the Quran online too, usually with smaller daily lessons that fit around school or work." },
      { q: "How many lessons a week does Hifz need?", a: "Most Hifz students have lessons five or six days a week, because the Sabaq, Sabqi and Manzil all need daily attention. Agree a schedule with the teacher during the trial lesson." },
      { q: "Can my daughter learn with a female teacher?", a: "Yes. Use the gender filter to see Mu'allimahs (female teachers) only, or choose a Hafiza from the list on this page." },
      { q: "How do I know a teacher is genuine?", a: "Profiles show a badge when HifzPro has verified the teacher's ID, credentials or background. Reviews can only be left by parents who booked lessons with that teacher, and you can message a teacher and arrange a trial before committing." },
    ],
  },
  {
    slug: "nazra",
    teacherNoun: "a Nazra or Qaida teacher",
    program: "NAZRA",
    name: "Nazra & Qaida",
    arabic: "ناظرہ",
    metaTitle: "Online Nazra & Qaida Teachers — Learn to Read the Quran",
    metaDescription:
      "Online Nazra and Noorani Qaida lessons for children and adults. Learn the Arabic letters, then read the Quran fluently with correct Tajweed, with a verified teacher.",
    h1: "Online Nazra and Qaida teachers",
    lead: "From the first Arabic letter to reading the whole Quran fluently, with a teacher who corrects every line.",
    intro: [
      "Nazra (also written Nazrah or Nazira) is reading the Quran correctly from the Mushaf. Most children start with a Qaida, such as the Noorani Qaida, which teaches the Arabic letters, their sounds and the vowel marks, and how letters join into words.",
      "Once the Qaida is complete, the student begins reading the Quran itself, usually starting with Juz Amma, and works through to a full Khatm. Throughout, the teacher listens and corrects pronunciation and basic Tajweed so that mistakes do not become habits.",
      "Fluent Nazra is also the foundation for Hifz: students memorize far more easily when they can already read the page accurately.",
    ],
    stepsTitle: "How online Nazra lessons usually work",
    steps: [
      { title: "Qaida", body: "Letters, their correct sounds (Makharij), vowel marks, Tanween, Sukoon and Shaddah, then joining letters into words." },
      { title: "Juz Amma", body: "The student starts reading the Quran with the short Surahs of the 30th Juz, building confidence and speed." },
      { title: "Reading through the Quran", body: "The student reads a set portion each lesson while the teacher corrects pronunciation and applies basic Tajweed rules." },
      { title: "Khatm", body: "Completing the first full reading of the Quran, ready for Tajweed study or Hifz." },
    ],
    lookFor: [
      "Patience and experience with beginners, especially young children who are still learning the letters.",
      "Clear pronunciation of the Arabic letters, since students copy their teacher's sounds exactly.",
      "A teacher who corrects mistakes gently but consistently, so they do not become habits.",
      "Short, regular lessons for young children; three to five times a week is common.",
      "A shared language for explaining rules to the student and progress to parents.",
    ],
    faqs: [
      { q: "What is the difference between Nazra and Hifz?", a: "Nazra is reading the Quran from the Mushaf correctly and fluently. Hifz is memorizing it. Most students complete Nazra first, because accurate reading makes memorization much easier." },
      { q: "What age should my child start the Qaida?", a: "Many children start around four or five, with short lessons. Older children and adults can start at any age; adults often move through the Qaida faster." },
      { q: "Can adults learn to read the Quran online?", a: "Yes. Many teachers on HifzPro teach adults, including complete beginners. Check the age groups on a teacher's profile, or message them to ask." },
      { q: "How long does the Noorani Qaida take?", a: "With regular lessons, many children finish the Qaida within a few months, but it depends on age, lesson frequency and practice at home. A teacher can give you a better estimate after a trial lesson." },
      { q: "Which Qaida do teachers use?", a: "The Noorani Qaida is the most common; some teachers use the Qaida Baghdadia or their own material. Ask the teacher which one they use when you message them." },
    ],
  },
  {
    slug: "tajweed",
    teacherNoun: "a Tajweed teacher",
    program: "TAJWEED",
    name: "Tajweed",
    arabic: "تجوید",
    metaTitle: "Online Tajweed Teachers — Correct Your Quran Recitation",
    metaDescription:
      "Improve your Quran recitation with an online Tajweed teacher. Makharij, Sifaat, Noon and Meem Sakinah, Madd and Waqf, rule by rule, for children and adults.",
    h1: "Online Tajweed teachers",
    lead: "Recite the Quran as it was revealed, with a teacher who takes you through the rules one at a time.",
    intro: [
      "Tajweed is the set of rules for reciting the Quran correctly: where each letter is pronounced from (Makharij), the qualities of the letters (Sifaat), and rules such as those for Noon Sakinah and Tanween, Meem Sakinah, Madd (lengthening) and Waqf (stopping and starting).",
      "Tajweed is learned by listening and reciting, not only by reading about the rules. A teacher hears your recitation, points out exactly which rule was missed and has you repeat it until it is right.",
      "Teachers on HifzPro list the qiraah they teach (most commonly Hafs 'an 'Asim), the age groups they work with and their credentials, so you can choose someone suited to your level.",
    ],
    stepsTitle: "How online Tajweed lessons usually work",
    steps: [
      { title: "Recitation check", body: "The teacher listens to you recite and identifies which rules need the most work." },
      { title: "Makharij and Sifaat", body: "Correct articulation points and letter qualities, the foundation for every other rule." },
      { title: "Rules in practice", body: "Noon and Meem Sakinah, Qalqalah, Madd, Raa and Laam rules, each practised in real verses." },
      { title: "Waqf and fluency", body: "Where to stop and restart, and bringing the rules together in smooth, confident recitation." },
    ],
    lookFor: [
      "A teacher with a recognised Tajweed qualification or ijazah in the qiraah you want to learn.",
      "Someone who teaches at your level, whether you are fixing a few habits or starting the rules from scratch.",
      "A teacher who explains rules in a language you understand well.",
      "Lessons built around reciting real verses, not only theory.",
      "For adults, flexible timings that fit around work.",
    ],
    faqs: [
      { q: "Do I need Tajweed if I can already read the Quran?", a: "Many people who read fluently still carry small pronunciation mistakes from childhood. A Tajweed teacher can find and fix them quickly, which is why many adults take Tajweed lessons after learning Nazra." },
      { q: "Is Tajweed only for children?", a: "No. Tajweed is taught to all ages, and many teachers specialise in adults. Check the age groups on a teacher's profile." },
      { q: "What is a qiraah, and which one will I learn?", a: "A qiraah is one of the authentic, transmitted ways of reciting the Quran. Most students learn the recitation of Hafs from 'Asim, which is the most widely used. Teachers list the qiraah they teach on their profile." },
      { q: "Can I learn Tajweed and Hifz together?", a: "Yes. Many Hifz teachers correct Tajweed as part of every Sabaq. If you want focused Tajweed study, look for teachers who list Tajweed as a program." },
    ],
  },
  {
    slug: "quran-revision",
    teacherNoun: "a revision teacher",
    program: "GIRDAAN",
    name: "Quran revision (Girdaan)",
    arabic: "گردان",
    metaTitle: "Online Quran Revision (Girdaan) Teachers for Huffaz",
    metaDescription:
      "Keep your Hifz strong with an online Girdaan teacher. Structured revision of the whole Quran for Huffaz, including preparation for leading Taraweeh.",
    h1: "Online Quran revision teachers for Huffaz",
    lead: "Protect what you have memorized, with a teacher who hears your revision and finds the weak Paras before they slip.",
    intro: [
      "After completing Hifz, the work becomes keeping it. Girdaan, also called Dohraai or Dour, is structured revision of the whole Quran in regular cycles, with a teacher listening to set portions and noting where the hafiz hesitates or makes mistakes.",
      "Revising alone, it is easy to skip the Paras that feel difficult; those are exactly the ones that weaken. A revision teacher keeps a record of each Para's strength and brings the weak ones back more often.",
      "Many Huffaz take revision lessons in the months before Ramadan to prepare for leading or reciting in Taraweeh.",
    ],
    stepsTitle: "How online revision lessons usually work",
    steps: [
      { title: "Baseline", body: "The teacher hears a sample from across the Quran to find which Paras are strong and which need work." },
      { title: "A revision cycle", body: "You recite a set portion each lesson, working through the whole Quran in a planned number of weeks." },
      { title: "Targeted repetition", body: "Paras with repeated mistakes come back more often until they are as strong as the rest." },
      { title: "Mutashabihat", body: "Similar verses that are easily confused are practised side by side so you can tell them apart with confidence." },
    ],
    lookFor: [
      "A Hafiz with experience of Girdaan or Dour, ideally someone who has led Taraweeh themselves.",
      "A teacher who keeps a clear record of which Paras are weak and adjusts the cycle accordingly.",
      "Attention to Mutashabihat, the similar verses where most revision mistakes happen.",
      "A schedule you can keep consistently; revision works best little and often.",
    ],
    faqs: [
      { q: "I finished Hifz years ago and have forgotten a lot. Can I still revise online?", a: "Yes. Many students return to their Hifz after a gap. A teacher will start by finding which Paras are still strong and build a plan to bring the rest back, often faster than the first memorization." },
      { q: "How much should I revise each day?", a: "It depends on how strong your Hifz is and how much time you have. Many Huffaz revise at least a Juz a day; a teacher can set a pace that completes a full cycle in a realistic time." },
      { q: "Can a teacher help me prepare for Taraweeh?", a: "Yes. Many revision teachers prepare Huffaz for Taraweeh by focusing on the Paras to be recited and practising them under realistic conditions." },
      { q: "What are Mutashabihat?", a: "Mutashabihat are verses that are worded very similarly to others elsewhere in the Quran. They are the most common source of mistakes in revision, so good revision teachers practise them deliberately." },
    ],
  },
];

export function getProgramPage(slug: string): ProgramPage | undefined {
  return PROGRAM_PAGES.find((p) => p.slug === slug);
}
