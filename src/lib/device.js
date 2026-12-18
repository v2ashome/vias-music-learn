// Fonctions liées à l'appareil : écran allumé, signal de fin, dictée.

let lock = null;
let wanted = false;

export async function keepScreenOn(on) {
  wanted = on;
  try {
    if (on && 'wakeLock' in navigator && !lock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => (lock = null));
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    /* non disponible : sans gravité */
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wanted) keepScreenOn(true);
});

/** Signal discret de fin d'exercice : deux bips doux et une vibration. */
export function endSignal() {
  try {
    navigator.vibrate?.([200, 120, 200]);
  } catch {
    /* rien */
  }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 660;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.32);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch {
    /* rien */
  }
}

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const dictationAvailable = !!Recognition;

/**
 * Dictée du navigateur (a besoin du réseau sur Android).
 * Mode continu : on laisse finir les phrases avant de les écrire, pour moins d'erreurs.
 */
export function startDictation({ onText, onEnd, onError }) {
  const r = new Recognition();
  r.lang = 'fr-FR';
  r.continuous = true;
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.onresult = (ev) => {
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      if (ev.results[i].isFinal) onText(ev.results[i][0].transcript.trim());
    }
  };
  r.onerror = (ev) => onError?.(ev.error);
  r.onend = () => onEnd?.();
  r.start();
  return () => r.stop();
}
