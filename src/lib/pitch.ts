// Détection de hauteur (algorithme YIN) et correspondance avec les notes : fonctions pures, testées.

/** Notes en français, à partir de Do. */
export const NOTES = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'] as const;

export interface Corde {
  num: number;
  nom: string;
  note: string;
  /** Numéro MIDI de la note (69 = La 440). */
  midi: number;
}

/** Guitare, accordage standard, de la 6e (grave) à la 1re (aiguë). */
export const GUITARE_STANDARD: Corde[] = [
  { num: 6, nom: 'Mi grave', note: 'Mi', midi: 40 },
  { num: 5, nom: 'La', note: 'La', midi: 45 },
  { num: 4, nom: 'Ré', note: 'Ré', midi: 50 },
  { num: 3, nom: 'Sol', note: 'Sol', midi: 55 },
  { num: 2, nom: 'Si', note: 'Si', midi: 59 },
  { num: 1, nom: 'Mi aigu', note: 'Mi', midi: 64 },
];

export const frequenceMidi = (midi: number, la = 440) => la * 2 ** ((midi - 69) / 12);

/** Écart en cents entre une fréquence et une note MIDI. */
export const cents = (freq: number, midi: number, la = 440) => 1200 * Math.log2(freq / frequenceMidi(midi, la));

/** Note la plus proche d'une fréquence : nom, numéro MIDI, écart en cents (−50 à +50). */
export function noteProche(freq: number, la = 440) {
  const midi = Math.round(69 + 12 * Math.log2(freq / la));
  return { midi, nom: NOTES[((midi % 12) + 12) % 12], cents: cents(freq, midi, la) };
}

/** Corde la plus proche (en cents) d'une fréquence. */
export function cordeProche(freq: number, cordes: Corde[] = GUITARE_STANDARD, la = 440) {
  let best = cordes[0];
  let bestEcart = Infinity;
  for (const c of cordes) {
    const e = Math.abs(cents(freq, c.midi, la));
    if (e < bestEcart) {
      best = c;
      bestEcart = e;
    }
  }
  return { corde: best, cents: cents(freq, best.midi, la) };
}

/**
 * Fréquence fondamentale d'un extrait audio (YIN), ou null si le son est trop faible ou pas assez net.
 * Plage utile : environ 60 à 1000 Hz (guitare, voix, basse aiguë).
 */
export function detectPitch(
  buf: Float32Array,
  sampleRate: number,
  opts: { minHz?: number; maxHz?: number; seuil?: number; rmsMin?: number } = {},
): number | null {
  const { minHz = 60, maxHz = 1000, seuil = 0.12, rmsMin = 0.01 } = opts;
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / buf.length) < rmsMin) return null;

  const tauMin = Math.max(2, Math.floor(sampleRate / maxHz));
  const tauMax = Math.min(Math.floor(sampleRate / minHz), Math.floor(buf.length / 2));
  const w = buf.length - tauMax;
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let i = 0; i < w; i++) {
      const x = buf[i] - buf[i + tau];
      s += x * x;
    }
    d[tau] = s;
  }
  // Différence moyenne cumulée normalisée
  const dn = new Float32Array(tauMax + 1);
  dn[0] = 1;
  let somme = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    somme += d[tau];
    dn[tau] = somme ? (d[tau] * tau) / somme : 1;
  }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (dn[t] < seuil) {
      while (t + 1 <= tauMax && dn[t + 1] < dn[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;
  // Interpolation parabolique autour du minimum
  const a = dn[tau - 1] ?? dn[tau];
  const b = dn[tau];
  const c = dn[tau + 1] ?? dn[tau];
  const den = a - 2 * b + c;
  const tauFin = den ? tau + (a - c) / (2 * den) : tau;
  return sampleRate / tauFin;
}

/** Médiane des dernières mesures, pour une aiguille stable. */
export function mediane(v: number[]): number | null {
  if (!v.length) return null;
  const s = [...v].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
