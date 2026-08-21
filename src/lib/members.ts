export const MEMBER_KEYS = [
  "TUCKA",
  "KERLS",
  "GRIFFO",
  "HEADO",
  "ASH",
  "ARAM",
  "SANGA",
  "HAWTHORN",
  "SKIP",
  "DAZ",
  "CAMO",
  "RICHIE",
] as const;

export const MEMBER_EMAIL_DOMAIN = "maryboys.club";

export function normaliseUsername(value: string) {
  return value.trim().toUpperCase();
}

export function emailForUsername(username: string) {
  return `${normaliseUsername(username).toLowerCase()}@${MEMBER_EMAIL_DOMAIN}`;
}

/**
 * The club's passwords are short and staying that way. Auth requires at least
 * six characters, so pad the same way on sign-in and on account creation.
 */
export function padPassword(password: string) {
  const raw = password.trim();
  if (raw.length >= 6) return raw;
  return (raw + "maryboys").slice(0, 6);
}
