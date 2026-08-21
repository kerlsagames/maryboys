/**
 * Season labels are stored inconsistently across tables ("2021/22", "21-22",
 * "2025"). These helpers give every season one canonical URL slug so a profile
 * can link to the matching season ladder page.
 */

/** "2021/22" | "21-22" | "2025" -> "2021-22" | "2025" */
export function seasonSlug(label: string): string {
  const parts = label.trim().split(/[/-]/).map((part) => part.trim());
  if (parts.length === 1) return parts[0]!;
  const [rawStart, rawEnd] = parts as [string, string];
  const start = rawStart.length === 2 ? `20${rawStart}` : rawStart;
  const end = rawEnd.length === 4 ? rawEnd.slice(2) : rawEnd;
  return `${start}-${end}`;
}

/** Pretty title for a slug: "2021-22" -> "2021/22". */
export function seasonTitle(slug: string): string {
  return slug.replace("-", "/");
}
