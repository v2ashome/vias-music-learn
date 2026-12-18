// Métronome précis : les clics sont planifiés à l'avance sur l'horloge audio,
// l'affichage suit grâce à requestAnimationFrame.

export const MESURES = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '12/8'];
export const SUBDIVISIONS = [
  { value: 1, label: 'Noires' },
  { value: 2, label: 'Croches' },
  { value: 3, label: 'Triolets' },
  { value: 4, label: 'Doubles croches' },
];

export function beatsOf(mesure) {
  const n = parseInt(String(mesure || '4/4').split('/')[0], 10);
  return n > 0 && n <= 16 ? n : 4;
}

export class Metronome {
  constructor(onTick) {
    this.onTick = onTick;
    this.ctx = null;
    this.timer = null;
    this.raf = null;
    this.queue = [];
    this.params = { bpm: 80, beats: 4, sub: 1, accent: true };
  }

  set(params) {
    this.params = { ...this.params, ...params };
  }

  get running() {
    return !!this.timer;
  }

  start(params) {
    if (params) this.set(params);
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx.resume();
    this.tick = 0;
    this.next = this.ctx.currentTime + 0.08;
    this.queue = [];
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
    const draw = () => {
      const now = this.ctx.currentTime;
      let last = null;
      while (this.queue.length && this.queue[0].time <= now) last = this.queue.shift();
      if (last) this.onTick?.(last);
      this.raf = requestAnimationFrame(draw);
    };
    this.raf = requestAnimationFrame(draw);
  }

  stop() {
    clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
    this.timer = null;
    this.queue = [];
    this.onTick?.(null);
  }

  schedule() {
    const { bpm, beats, sub, accent } = this.params;
    const step = 60 / Math.max(20, Math.min(300, bpm)) / sub;
    while (this.next < this.ctx.currentTime + 0.12) {
      const perBar = beats * sub;
      const pos = this.tick % perBar;
      const kind = pos === 0 && accent ? 'accent' : pos % sub === 0 ? 'beat' : 'sub';
      this.click(this.next, kind);
      this.queue.push({ time: this.next, n: this.tick, pos, beat: Math.floor(pos / sub), kind });
      this.next += step;
      this.tick++;
    }
  }

  click(time, kind) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.value = kind === 'accent' ? 1600 : kind === 'beat' ? 1100 : 750;
    const peak = kind === 'sub' ? 0.18 : 0.5;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(peak, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    o.connect(g).connect(this.ctx.destination);
    o.start(time);
    o.stop(time + 0.06);
  }
}

/** Tap tempo : moyenne des derniers intervalles entre tapes. */
export function makeTapper() {
  let taps = [];
  return () => {
    const now = performance.now();
    taps = taps.filter((t) => now - t < 2500);
    taps.push(now);
    if (taps.length < 2) return null;
    const gaps = taps.slice(1).map((t, i) => t - taps[i]);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    return Math.round(60000 / avg);
  };
}
