import { describe, expect, it, vi } from 'vitest';

vi.mock('idb-keyval', () => ({ get: vi.fn(), set: vi.fn(), del: vi.fn() }));
const { migrerV1 } = await import('../src/lib/store.svelte.ts');

describe('migration depuis la V1', () => {
  it('la configuration V1 devient le premier profil, dossier Suivi', () => {
    const { root, reste } = migrerV1({
      config: { owner: 'v2ashome', repo: 'vias-music-learn-suivi', token: 'T', branch: 'main' },
      prefs: { theme: 'clair' },
      device: 'ab12',
      current: null,
      sent: [],
    });
    expect(root.device).toBe('ab12');
    expect(root.prefs.theme).toBe('clair');
    expect(root.profils).toHaveLength(1);
    expect(root.profils[0].config).toMatchObject({ owner: 'v2ashome', token: 'T', dossier: 'Suivi' });
    expect(root.profilActif).toBe(root.profils[0].id);
    expect(reste).toBeNull();
  });
  it('garde une séance commencée pour la rattacher après synchro', () => {
    const { reste } = migrerV1({ config: { token: 'T' }, current: { seanceId: 'R1' }, sent: [] });
    expect(reste).toEqual({ current: { seanceId: 'R1' }, sent: [] });
  });
  it('sans clé, aucun profil', () => {
    expect(migrerV1({ config: { token: '' } }).root.profils).toEqual([]);
  });
});
