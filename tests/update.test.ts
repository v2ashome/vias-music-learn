import { describe, expect, it, vi } from 'vitest';

vi.mock('virtual:pwa-register', () => ({ registerSW: vi.fn() }));
const { redemarrageAuto, FENETRE_LANCEMENT_MS } = await import('../src/lib/update.svelte.ts');

describe('redémarrage automatique après mise à jour', () => {
  it('au lancement, sans séance en cours : oui', () => {
    expect(redemarrageAuto(2000, false)).toBe(true);
  });
  it('jamais pendant une séance', () => {
    expect(redemarrageAuto(2000, true)).toBe(false);
  });
  it("pas au milieu de l'utilisation : on affiche le bouton à la place", () => {
    expect(redemarrageAuto(FENETRE_LANCEMENT_MS + 1, false)).toBe(false);
  });
});
