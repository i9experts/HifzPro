// lib/marketplace-urls.ts
// Pure URL helpers for public teacher profiles; safe in client components.
//
// Profiles live at /marketplace/teachers/<name-slug>-<id>. The id (a cuid,
// which never contains "-") is the last segment and is all that is looked
// up; the name part is for people and search engines. Old id-only links and
// links with an outdated name redirect to the current URL.

/** "Qāri Aḥmad Raza" → "qari-ahmad-raza". Non-Latin names fall back to "quran-teacher". */
export function slugifyName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "quran-teacher";
}

export function teacherPath(t: { id: string; user: { name: string } }): string {
  return `/marketplace/teachers/${slugifyName(t.user.name)}-${t.id}`;
}

/** Extracts the profile id from a "<slug>-<id>" or bare "<id>" URL segment. */
export function teacherIdFromParam(param: string): string {
  const decoded = decodeURIComponent(param);
  return decoded.slice(decoded.lastIndexOf("-") + 1);
}
