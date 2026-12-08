/**
 * The slip reader sometimes copies icons and extra numbers along with the name
 * that was backed: a "%" off a boost badge, a ")" off a barrier, or both the
 * race number and the saddlecloth ("7 8. On A Journey"). This tidies that
 * without inventing a different runner.
 */

const BARRIER = /\(\s*\d{1,2}\s*\)/g;

/** How much junk is sitting on a selection. Zero means it can be saved as read. */
export function selectionNoise(raw: string | null | undefined): number {
  if (!raw) return 0;
  let score = 0;
  score += (raw.match(/%/g) ?? []).length * 2;
  score += (raw.match(/[()[\]{}<>|*#^~\\]/g) ?? []).length;
  if (/^\s*\d{1,2}\.?\s+\d{1,2}\./.test(raw.trim())) score += 3;
  return score;
}

/** The name a punter actually backed, with slip chrome taken off. */
export function cleanSelection(raw: string): string {
  return raw
    .split(/\s+\+\s+/)
    .map(cleanOne)
    .filter(Boolean)
    .join(" + ");
}

/** Sport, event and team labels: drop icons, keep race numbers like "R7". */
export function cleanLabel(raw: string): string {
  return raw
    .replace(/%/g, " ")
    .replace(BARRIER, " ")
    .replace(/^[^A-Za-z0-9]+/, "")
    .replace(/[^A-Za-z0-9.'’+&/:-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Horse or team name with the saddlecloth taken off, for result searches. */
export function runnerName(selection: string): string {
  const cleaned = cleanSelection(selection);
  const dotted = cleaned.match(/^\d{1,2}\.\s+(.+)$/);
  return (dotted?.[1] ?? cleaned).trim();
}

/** Bookmaker bonus / free-bet wording, as opposed to the club's extra kitty. */
export function looksLikeBonus(...parts: (string | null | undefined)[]): boolean {
  return /\b(bonus bets?|free bets?|bet returns?|bonus cash)\b/i.test(parts.filter(Boolean).join(" "));
}

function cleanOne(raw: string): string {
  let value = raw.replace(/%/g, " ").replace(BARRIER, " ");
  value = value.replace(/^[^A-Za-z0-9]+/, "").replace(/[^A-Za-z0-9.'’+&/:-]+$/g, "");
  value = value.replace(/\s+/g, " ").trim();
  value = collapseRunnerNumbers(value);
  value = value.replace(/\s+\./g, ".").replace(/\.(\S)/g, ". $1").replace(/\s+/g, " ").trim();
  return titleCaseIfShouted(value);
}

/**
 * "7 8. On A Journey" and "7. 8. On A Journey" both mean one runner.
 * The saddlecloth is the number printed as "N." immediately before the name.
 * The other number is the race or the barrier and belongs elsewhere.
 */
function collapseRunnerNumbers(value: string): string {
  const dual = value.match(/^(\d{1,2})\.?\s+(\d{1,2})\.\s+(.+)$/);
  if (dual?.[2] && dual[3] && /[A-Za-z]/.test(dual[3])) return `${dual[2]}. ${dual[3]}`;
  return value;
}

function titleCaseIfShouted(value: string): string {
  const runner = value.match(/^(\d{1,2}\.)\s+(.+)$/);
  if (runner?.[2] && uniformLetters(runner[2])) return `${runner[1]} ${titleCase(runner[2])}`;
  if (!runner && uniformLetters(value) && /[A-Za-z]{3}/.test(value) && !/^[A-Za-z0-9]{2,4}$/.test(value)) {
    return titleCase(value);
  }
  return value;
}

function uniformLetters(value: string): boolean {
  const letters = value.replace(/[^A-Za-z]/g, "");
  if (letters.length < 3) return false;
  return letters === letters.toLowerCase() || letters === letters.toUpperCase();
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/(^|[\s-])([a-z])/g, (_match, boundary: string, letter: string) => boundary + letter.toUpperCase())
    .replace(/'([a-z])/g, (_match, letter: string) => `'${letter.toUpperCase()}`);
}
