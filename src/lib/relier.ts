// Relier l'appareil à un dépôt de suivi : partagé par les Réglages et l'assistant de premier lancement.
import { app, save, profil, nouveauProfil, type Config } from './store.svelte.ts';
import { sync, testConnection, net } from './sync.svelte.ts';
import { messageErreur, verifierSaisie } from './onboarding.ts';

export interface Resultat {
  ok: boolean;
  /** Le profil local a été créé ou mis à jour (même si la synchro a ensuite échoué). */
  relie: boolean;
  msg: string;
}

/** Nettoie la saisie, teste l'accès, crée ou met à jour le profil local, puis synchronise. */
export async function relier(cfg: Config, nouveau: boolean): Promise<Resultat> {
  const clean: Config = { ...cfg, token: cfg.token.trim(), owner: cfg.owner.trim(), repo: cfg.repo.trim() };
  clean.dossier = (clean.dossier || '').trim().replace(/^\/+|\/+$/g, '') || 'Suivi';
  const pb = verifierSaisie(clean);
  if (pb) return { ok: false, relie: false, msg: pb };
  let name: string;
  try {
    name = await testConnection(clean);
  } catch (e) {
    return { ok: false, relie: false, msg: messageErreur(e, clean, navigator.onLine) };
  }
  if (nouveau) {
    const p = nouveauProfil(clean);
    app.root.profils.push(p);
    app.root.profilActif = p.id;
  } else {
    const p = profil();
    if (p) {
      // Changer de dépôt ou de dossier repart d'une copie locale vide.
      if (p.config.repo !== clean.repo || p.config.owner !== clean.owner || p.config.dossier !== clean.dossier) {
        p.par = {};
        p.instruments = [];
        p.instrument = null;
        p.profilTrouve = false;
      }
      p.config = clean;
    }
  }
  save();
  await sync();
  return net.error
    ? { ok: false, relie: true, msg: `Relié à ${name}, mais : ${net.error}` }
    : { ok: true, relie: true, msg: `Relié à ${name}. Suivi à jour sur cet appareil.` };
}
