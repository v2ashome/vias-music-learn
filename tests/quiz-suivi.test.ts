import { describe, expect, it } from 'vitest';
import { quizDepuis } from '../src/lib/quiz-suivi.ts';
import type { ResultatQuiz } from '../src/lib/types.ts';

const q = (date: string, fin: string) => ({ date, fin }) as ResultatQuiz;

describe('quizDepuis', () => {
  const parties = [
    q('2026-12-20', '2026-12-20T10:00:00Z'),
    q('2026-12-22', '2026-12-22T19:00:00Z'),
    q('2026-12-21', '2026-12-21T08:00:00Z'),
  ];
  it('garde les parties depuis la date du dernier bilan, dans l’ordre', () => {
    expect(quizDepuis(parties, '2026-12-21-R1.md').map((x) => x.date)).toEqual(['2026-12-21', '2026-12-22']);
  });
  it('sans bilan : toutes', () => expect(quizDepuis(parties, null)).toHaveLength(3));
  it('limite aux plus récentes', () =>
    expect(quizDepuis(parties, null, 2).map((x) => x.date)).toEqual(['2026-12-21', '2026-12-22']));
});
