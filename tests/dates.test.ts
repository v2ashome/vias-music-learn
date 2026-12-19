import { describe, expect, it } from 'vitest';
import { streak, today } from '../src/lib/dates.ts';

const at = (s: string) => new Date(`${s}T21:30:00`); // soirée, heure locale

describe('today', () => {
  it('donne la date locale AAAA-MM-JJ', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('streak', () => {
  it("compte les jours consécutifs jusqu'à aujourd'hui", () => {
    expect(streak(['2026-12-18', '2026-12-19', '2026-12-20'], at('2026-12-20'))).toBe(3);
  });
  it("garde la série si on n'a pas encore joué aujourd'hui", () => {
    expect(streak(['2026-12-18', '2026-12-19'], at('2026-12-20'))).toBe(2);
  });
  it('remet à zéro après un jour manqué', () => {
    expect(streak(['2026-12-17'], at('2026-12-20'))).toBe(0);
  });
  it("traverse les mois et le changement d'heure", () => {
    expect(streak(['2026-02-28', '2026-03-01'], at('2026-03-01'))).toBe(2);
    expect(streak(['2026-03-28', '2026-03-29', '2026-03-30'], at('2026-03-30'))).toBe(3);
  });
  it('ignore les doublons (plusieurs appareils le même jour)', () => {
    expect(streak(['2026-12-20', '2026-12-20'], at('2026-12-20'))).toBe(1);
  });
});
