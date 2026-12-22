import { describe, expect, it } from 'vitest';
import {
  cents,
  cordeProche,
  detectPitch,
  frequenceMidi,
  GUITARE_STANDARD,
  mediane,
  noteProche,
} from '../src/lib/pitch.ts';

const SR = 48000;
/** Son de corde synthétique : fondamentale + harmoniques décroissantes, un peu de bruit. */
function corde(freq: number, n = 4096, opts: { harmoniques?: number[]; bruit?: number; amp?: number } = {}) {
  const { harmoniques = [1, 0.6, 0.4, 0.25, 0.15], bruit = 0.01, amp = 0.3 } = opts;
  const b = new Float32Array(n);
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) {
    let s = 0;
    harmoniques.forEach((a, k) => (s += a * Math.sin((2 * Math.PI * freq * (k + 1) * i) / SR)));
    b[i] = amp * s + bruit * rnd();
  }
  return b;
}

describe('detectPitch', () => {
  it.each(GUITARE_STANDARD.map((c) => [c.nom, frequenceMidi(c.midi)]))(
    'reconnaît la corde %s à moins de 2 cents',
    (_n, f) => {
      const p = detectPitch(corde(f as number), SR)!;
      expect(Math.abs(cents(p, 69 + 12 * Math.log2((f as number) / 440)))).toBeLessThan(2);
    },
  );
  it('distingue une corde un peu désaccordée (+15 cents)', () => {
    const f = frequenceMidi(45) * 2 ** (15 / 1200);
    const p = detectPitch(corde(f), SR)!;
    expect(cents(p, 45)).toBeGreaterThan(13);
    expect(cents(p, 45)).toBeLessThan(17);
  });
  it("ne se trompe pas d'octave quand l'harmonique 2 domine", () => {
    const f = frequenceMidi(40);
    const p = detectPitch(corde(f, 4096, { harmoniques: [0.5, 1, 0.5, 0.3] }), SR)!;
    expect(noteProche(p).midi).toBe(40);
  });
  it('fonctionne à 44,1 kHz', () => {
    const f = 196;
    const b = new Float32Array(4096).map((_, i) => 0.3 * Math.sin((2 * Math.PI * f * i) / 44100));
    expect(Math.abs(detectPitch(b, 44100)! - f)).toBeLessThan(0.3);
  });
  it('silence ou bruit faible : rien', () => {
    expect(detectPitch(new Float32Array(4096), SR)).toBeNull();
    expect(detectPitch(corde(110, 4096, { amp: 0.001, bruit: 0.001 }), SR)).toBeNull();
  });
});

describe('notes et cordes', () => {
  it('La 440 et noms français', () => {
    expect(noteProche(440)).toMatchObject({ midi: 69, nom: 'La' });
    expect(noteProche(261.63).nom).toBe('Do');
    expect(noteProche(277.18).nom).toBe('Do♯');
    expect(Math.round(noteProche(445).cents)).toBe(20);
  });
  it("corde la plus proche et sens de l'écart", () => {
    const r = cordeProche(frequenceMidi(55) * 2 ** (-30 / 1200));
    expect(r.corde.num).toBe(3);
    expect(Math.round(r.cents)).toBe(-30);
    expect(cordeProche(85).corde.num).toBe(6);
    expect(cordeProche(330).corde.num).toBe(1);
  });
  it('médiane', () => {
    expect(mediane([3, 1, 2])).toBe(2);
    expect(mediane([1, 2, 3, 10])).toBe(2.5);
    expect(mediane([])).toBeNull();
  });
});
