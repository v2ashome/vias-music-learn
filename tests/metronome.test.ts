import { afterEach, describe, expect, it, vi } from 'vitest';
import { beatsOf, makeTapper, MESURES } from '../src/lib/metronome.js';

describe('beatsOf', () => {
  it('lit le nombre de temps de la mesure', () => {
    expect(MESURES.map(beatsOf)).toEqual([2, 3, 4, 5, 6, 7, 12]);
  });
  it('revient à 4 temps si la mesure est absente ou invalide', () => {
    expect(beatsOf()).toBe(4);
    expect(beatsOf('n/4')).toBe(4);
    expect(beatsOf('0/4')).toBe(4);
    expect(beatsOf('32/4')).toBe(4);
  });
});

describe('makeTapper', () => {
  afterEach(() => vi.restoreAllMocks());
  const tapAt = (times: number[]) => {
    const now = vi.spyOn(performance, 'now');
    const tap = makeTapper();
    return times.map((t: number) => (now.mockReturnValue(t), tap()));
  };
  it('donne le tempo moyen des frappes', () => {
    expect(tapAt([0, 500, 1000, 1500])).toEqual([null, 120, 120, 120]);
    expect(tapAt([0, 1000, 2100])).toEqual([null, 60, 57]);
  });
  it('repart de zéro après une pause de plus de 2,5 s', () => {
    expect(tapAt([0, 500, 4000, 4750])).toEqual([null, 120, null, 80]);
  });
});
