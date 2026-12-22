// Ouvrir l'accordeur depuis n'importe quel écran, et y revenir ensuite.
import { app, go } from './store.svelte.ts';

let precedent = 'home';

export function ouvrirAccordeur() {
  if (app.screen !== 'accordeur') precedent = app.screen;
  go('accordeur');
}

export function retourAccordeur(): string {
  return precedent === 'accordeur' ? 'home' : precedent;
}
