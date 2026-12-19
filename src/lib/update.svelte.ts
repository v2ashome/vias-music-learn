// Mises à jour de l'appli : jamais de rechargement en pleine séance.
// - Au lancement (ou au retour sur l'appli), si une version est prête et qu'aucune séance n'est en cours,
//   l'appli redémarre seule.
// - Sinon, un bandeau « Nouvelle version prête » propose de redémarrer, hors séance.
import { registerSW } from 'virtual:pwa-register';

export const maj = $state({ prete: false });

/** Délai après le lancement pendant lequel un redémarrage automatique reste discret. */
export const FENETRE_LANCEMENT_MS = 15000;

let apply: ((reload?: boolean) => Promise<void>) | null = null;
let lancement = Date.now();

/** Décide si l'appli peut redémarrer seule (fonction pure, testée). */
export function redemarrageAuto(depuisLancementMs: number, seanceEnCours: boolean): boolean {
  return depuisLancementMs < FENETRE_LANCEMENT_MS && !seanceEnCours;
}

export function initUpdate(seanceEnCours: () => boolean) {
  apply = registerSW({
    onNeedRefresh() {
      maj.prete = true;
      if (redemarrageAuto(Date.now() - lancement, seanceEnCours())) redemarrer();
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const verifier = () => {
        if (navigator.onLine) reg.update().catch(() => {});
      };
      // Une appli installée reste souvent ouverte en arrière-plan : on vérifie aussi au retour et toutes les 30 min.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        lancement = Date.now();
        if (maj.prete && !seanceEnCours()) redemarrer();
        else verifier();
      });
      setInterval(verifier, 30 * 60 * 1000);
    },
  });
}

export function redemarrer() {
  apply?.(true);
}
