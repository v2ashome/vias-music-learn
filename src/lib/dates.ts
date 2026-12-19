// Dates locales de l'appareil (AAAA-MM-JJ) : fonctions pures, testées.

const pad = (n: number) => String(n).padStart(2, '0');
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Date du jour, à l'heure locale. */
export function today(now: Date = new Date()): string {
  return key(now);
}

/** Série de jours consécutifs joués, jusqu'à aujourd'hui ou hier. */
export function streak(dates: Iterable<string>, now: Date = new Date()): number {
  const set = new Set(dates);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  let n = 0;
  if (!set.has(key(d))) d.setDate(d.getDate() - 1);
  while (set.has(key(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
