/** Petits systèmes de points partagés : ciel, éclats d'explosion, vols d'atomes vers le tableau. */
import { creerAlea } from '../modele/alea';
import { RYTHME } from '../rythme';
import type { Moteur, RVB } from './moteur';
import { borne, doux, flotte, lerp } from './outils';

/** Fond d'étoiles lointaines. */
export class Ciel {
  private e: { x: number; y: number; s: number; a: number; g: number; c: RVB }[];
  constructor(n: number, graine = 11) {
    const al = creerAlea(graine);
    this.e = Array.from({ length: n }, () => {
      const k = al();
      return { x: al(), y: al(), s: 1.6 + 3.2 * al() ** 4, a: 0.12 + 0.6 * al() ** 3, g: al() * 10, c: (k < 0.2 ? [1, 0.8, 0.65] : k < 0.5 ? [0.75, 0.85, 1] : [1, 0.97, 0.92]) as RVB };
    });
  }
  dessiner(m: Moteur, force: number): void {
    if (force <= 0) return;
    for (const e of this.e) m.point(e.x * m.largeur, e.y * m.hauteur, e.s, e.c, e.a * force * (0.85 + 0.15 * Math.sin(m.t * 0.7 + e.g * 9)));
  }
}

/** Matière projetée depuis un point. La position ne dépend que du temps écoulé. */
export class Eclats {
  t = -1;
  private p: { dx: number; dy: number; v: number; s: number; c: RVB; g: number }[] = [];
  private forme = 0;
  lancer(n: number, teintes: RVB[], graine: number, forme = 0): void {
    const al = creerAlea(graine);
    this.t = 0; this.forme = forme;
    this.p = Array.from({ length: n }, (_, i) => {
      const a = al() * Math.PI * 2, z = al() * 2 - 1, q = Math.sqrt(1 - z * z);
      // Quelques rayons plus denses : une explosion n'est jamais parfaitement ronde.
      const v = (0.25 + 0.75 * Math.pow(al(), 0.55)) * (1 + 0.25 * Math.sin(a * 5 + graine) * q);
      return { dx: Math.cos(a) * q, dy: Math.sin(a) * q, v, s: 2 + 5 * al() ** 3, c: teintes[Math.floor((i / n) * teintes.length)], g: al() * 10 };
    });
  }
  dessiner(m: Moteur, x: number, y: number, rayon: number, dt: number, force: number): void {
    if (this.t < 0) return;
    this.t += dt;
    const d = 1 - Math.exp(-this.t * 0.55);
    for (const p of this.p) {
      const r = rayon * p.v * d + flotte(p.g, m.t) * 4;
      const ax = this.forme === 1 ? p.dx : p.dx, ay = p.dy;
      m.point(x + ax * r, y + ay * r, p.s, p.c, force * (0.55 + 0.45 * Math.sin(m.t * 2 + p.g * 7)));
    }
  }
  arreter(): void { this.t = -1; this.p = []; }
}

interface Vol { x0: number; y0: number; x1: number; y1: number; cx: number; cy: number; t0: number; z: number; s: number; c: RVB }

/** Atomes qui rejoignent leur case. Appelle `arrive(z)` quand le premier d'une case touche au but. */
export class Vols {
  private v: Vol[] = [];
  private t = 0;
  private vus = new Set<number>();
  private arrive: (z: number) => void = () => {};
  get actifs(): boolean { return this.v.length > 0; }

  lancer(x: number, y: number, dispersion: number, zs: number[], couleur: RVB, arrive: (z: number) => void): void {
    this.t = 0; this.v = []; this.vus.clear(); this.arrive = arrive;
    const dec = Math.min(RYTHME.decalageVol, 3 / Math.max(1, zs.length));
    zs.forEach((z, i) => {
      const cible = centreCase(z);
      if (!cible) { arrive(z); return; }
      for (let k = 0; k < RYTHME.atomesParCase; k++) {
        const a = Math.random() * 6.283, r = dispersion * Math.sqrt(Math.random());
        const x0 = x + Math.cos(a) * r, y0 = y + Math.sin(a) * r;
        this.v.push({
          x0, y0, x1: cible.x, y1: cible.y, z, s: 4 + Math.random() * 5, c: couleur,
          cx: lerp(x0, cible.x, 0.35) + Math.cos(a) * 90, cy: lerp(y0, cible.y, 0.35) + Math.sin(a) * 90,
          t0: i * dec + k * 0.05,
        });
      }
    });
  }
  dessiner(m: Moteur, dt: number): void {
    if (!this.v.length) return;
    this.t += dt;
    this.v = this.v.filter((v) => {
      const u = (this.t - v.t0) / RYTHME.vol;
      if (u >= 1) { if (!this.vus.has(v.z)) { this.vus.add(v.z); this.arrive(v.z); } return false; }
      const k = doux(0, 1, borne(u)), i = 1 - k;
      m.point(i * i * v.x0 + 2 * i * k * v.cx + k * k * v.x1, i * i * v.y0 + 2 * i * k * v.cy + k * k * v.y1, v.s, v.c, u < 0 ? 0.5 * doux(-1.5, 0, u) : 0.9);
      return true;
    });
  }
  /** Tout livrer d'un coup : on ne perd rien si on quitte l'écran en route. */
  livrer(): void {
    const reste = new Set(this.v.map((v) => v.z).filter((z) => !this.vus.has(z)));
    this.v = [];
    reste.forEach((z) => this.arrive(z));
  }
}

export function centreCase(z: number): { x: number; y: number } | null {
  const r = document.querySelector(`#tableau [data-z="${z}"]`)?.getBoundingClientRect();
  return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
}
