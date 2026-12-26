/**
 * Moteur de rendu : une seule toile WebGL pour toute l'expérience, derrière l'interface.
 * Les actes écrivent dans `scene` (objet simple) et ajoutent des points ; le moteur dessine.
 */
import { APPARENCE, RYTHME } from '../rythme';
import { ETOILE, NUAGE, PLEIN, POINTS_F, POINTS_V, VOILE } from './nuanceurs';

export type RVB = [number, number, number];

export interface SceneEtoile {
  visible: boolean; x: number; y: number; r: number; couleur: RVB; lum: number; turb: number;
  /** Ouverture de la coupe, 0 à 1. */ coupe: number; couches: number[]; fusion: number; force: number; graine: number;
  /** Contraste de la surface : fort pour une étoile froide, presque lisse pour une chaude. */ contraste: number;
}
export interface SceneNuage { visible: boolean; x: number; y: number; r: number; force: number; forme: number; graine: number; age: number; a: RVB; b: RVB; d: RVB }
export interface SceneVoile { visible: boolean; x: number; y: number; a: RVB; b: RVB; force: number; echelle: number; contraste: number; foyer: number }

const MAX_POINTS = 16000;
const PAS = 8;

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class Moteur {
  largeur = 1; hauteur = 1;
  /** Temps d'ambiance, ralenti si les animations sont réduites. */
  t = 0;
  calme = false;
  etoile: SceneEtoile = { visible: false, x: 0, y: 0, r: 100, couleur: [1, 1, 1], lum: 1, turb: 0, coupe: 0, couches: [1, 0, 0, 0, 0, 0, 0], fusion: 1, force: 1, graine: 0, contraste: 1 };
  nuage: SceneNuage = { visible: false, x: 0, y: 0, r: 100, force: 0, forme: 0, graine: 1, age: 0, a: [1, 0, 0], b: [0, 1, 0], d: [0, 0, 1] };
  voile: SceneVoile = { visible: false, x: 0, y: 0, a: [0, 0, 0], b: [0, 0, 0], force: 0, echelle: 3, contraste: 1, foyer: 0 };
  /** Appelé avant chaque image par l'acte en cours. */
  tick: ((dt: number, t: number) => void) | null = null;
  /** Mesures, lues par les vérifications automatiques. */
  mesures = { ips: 60, cpu: 0, points: 0, densite: 1 };
  ok = false;

  private gl: WebGL2RenderingContext | null = null;
  private progs!: { etoile: Prog; nuage: Prog; voile: Prog; points: Prog };
  private quad!: WebGLVertexArrayObject;
  private vao!: WebGLVertexArrayObject;
  private tampon!: WebGLBuffer;
  private pts = new Float32Array(MAX_POINTS * PAS);
  private n = 0;
  private densite = 1;
  private raf = 0;
  private avant = 0;
  private lent = 0;

  constructor(private toile: HTMLCanvasElement) {}

  demarrer(): boolean {
    const gl = this.toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (gl) {
      this.gl = gl;
      this.densite = Math.min(window.devicePixelRatio || 1, APPARENCE.densiteMax);
      this.preparer(gl);
      this.toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; });
      this.toile.addEventListener('webglcontextrestored', () => { this.preparer(gl); });
    }
    this.dimensionner();
    window.addEventListener('resize', this.dimensionner);
    this.avant = performance.now();
    this.raf = requestAnimationFrame(this.image);
    return this.ok;
  }

  arreter(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.dimensionner);
  }

  /** Remet la scène à noir entre deux actes. */
  vider(): void {
    this.tick = null;
    this.etoile.visible = this.nuage.visible = this.voile.visible = false;
    this.etoile.coupe = 0; this.etoile.couches = [1, 0, 0, 0, 0, 0, 0]; this.etoile.force = 1; this.etoile.turb = 0;
  }

  /** Ajoute un point pour l'image en cours. Forme : 0 grain, 1 anneau, 2 bille. */
  point(x: number, y: number, taille: number, c: RVB, alpha: number, forme = 0): void {
    if (this.n >= MAX_POINTS || alpha <= 0.003) return;
    const i = this.n++ * PAS, a = this.pts;
    a[i] = x; a[i + 1] = y; a[i + 2] = taille; a[i + 3] = c[0]; a[i + 4] = c[1]; a[i + 5] = c[2]; a[i + 6] = alpha; a[i + 7] = forme;
  }

  private preparer(gl: WebGL2RenderingContext): void {
    const prog = (v: string, f: string, noms: string[]): Prog => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'nuanceur');
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      return { p, u: Object.fromEntries(['uRes', 'uDpr', 'uT', ...noms].map((n) => [n, gl.getUniformLocation(p, n)])) };
    };
    this.progs = {
      etoile: prog(PLEIN, ETOILE, ['uC', 'uR', 'uLum', 'uTurb', 'uCoupe', 'uForce', 'uFusion', 'uGraine', 'uContr', 'uCol', 'uCouches', 'uTeintes']),
      nuage: prog(PLEIN, NUAGE, ['uC', 'uR', 'uForce', 'uForme', 'uGraine', 'uAge', 'uA', 'uB', 'uD']),
      voile: prog(PLEIN, VOILE, ['uC', 'uA', 'uB', 'uForce', 'uEchelle', 'uContraste', 'uFoyer']),
      points: prog(POINTS_V, POINTS_F, []),
    };
    this.quad = gl.createVertexArray()!;
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    for (const p of [this.progs.etoile, this.progs.nuage, this.progs.voile]) {
      const l = gl.getAttribLocation(p.p, 'a');
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    }
    this.vao = gl.createVertexArray()!;
    this.tampon = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tampon);
    gl.bufferData(gl.ARRAY_BUFFER, this.pts.byteLength, gl.DYNAMIC_DRAW);
    [[2, 0], [1, 8], [4, 12], [1, 28]].forEach(([taille, dec], i) => {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, taille, gl.FLOAT, false, PAS * 4, dec);
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    this.ok = true;
  }

  private dimensionner = (): void => {
    this.largeur = window.innerWidth; this.hauteur = window.innerHeight;
    this.toile.width = Math.max(1, Math.round(this.largeur * this.densite));
    this.toile.height = Math.max(1, Math.round(this.hauteur * this.densite));
    this.mesures.densite = this.densite;
  };

  private image = (ms: number): void => {
    this.raf = requestAnimationFrame(this.image);
    const brut = (ms - this.avant) / 1000;
    this.avant = ms;
    const dt = Math.min(Math.max(brut, 0), 0.1);
    const debut = performance.now();
    this.t += dt * (this.calme ? RYTHME.calme.vitesse : 1);
    // Avant de dessiner : changer la taille efface la toile.
    if (this.lent > 24 && this.densite > APPARENCE.densiteMin) {
      this.densite = Math.max(APPARENCE.densiteMin, this.densite * 0.82);
      this.lent = 0; this.dimensionner();
    }
    this.n = 0;
    this.tick?.(dt, this.t);
    if (this.ok) this.dessiner();
    this.mesures.points = this.n;
    this.mesures.cpu += (performance.now() - debut - this.mesures.cpu) * 0.1;
    if (brut > 0 && brut < 0.5) {
      this.mesures.ips += (1 / brut - this.mesures.ips) * 0.05;
      // Si l'appareil peine, on baisse la finesse plutôt que la fluidité.
      this.lent = brut > 0.024 ? this.lent + 1 : Math.max(0, this.lent - 0.5);
    }
  };

  private commun(g: WebGL2RenderingContext, p: Prog): void {
    g.useProgram(p.p);
    g.uniform2f(p.u.uRes, this.largeur, this.hauteur);
    g.uniform1f(p.u.uDpr, this.toile.width / this.largeur);
    g.uniform1f(p.u.uT, this.t);
  }

  private dessiner(): void {
    const g = this.gl!;
    g.viewport(0, 0, this.toile.width, this.toile.height);
    g.clearColor(0.0157, 0.0196, 0.0392, 1); g.clear(g.COLOR_BUFFER_BIT);
    g.bindVertexArray(this.quad);
    const { etoile: e, nuage: n, voile: v } = this;
    if (v.visible && v.force > 0.003) {
      const p = this.progs.voile; this.commun(g, p);
      g.uniform2f(p.u.uC, v.x, v.y); g.uniform3fv(p.u.uA, v.a); g.uniform3fv(p.u.uB, v.b);
      g.uniform1f(p.u.uForce, v.force); g.uniform1f(p.u.uEchelle, v.echelle);
      g.uniform1f(p.u.uContraste, v.contraste); g.uniform1f(p.u.uFoyer, v.foyer);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    if (n.visible && n.force > 0.003 && n.r > 1) {
      const p = this.progs.nuage; this.commun(g, p); this.ciseaux(g, n.x, n.y, n.r * 1.76);
      g.uniform2f(p.u.uC, n.x, n.y); g.uniform1f(p.u.uR, n.r); g.uniform1f(p.u.uForce, n.force);
      g.uniform1f(p.u.uForme, n.forme); g.uniform1f(p.u.uGraine, n.graine); g.uniform1f(p.u.uAge, n.age);
      g.uniform3fv(p.u.uA, n.a); g.uniform3fv(p.u.uB, n.b); g.uniform3fv(p.u.uD, n.d);
      g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST);
    }
    if (e.visible && e.force > 0.003 && e.r > 0.5) {
      const p = this.progs.etoile; this.commun(g, p); this.ciseaux(g, e.x, e.y, e.r * 7);
      g.uniform2f(p.u.uC, e.x, e.y); g.uniform1f(p.u.uR, e.r); g.uniform1f(p.u.uLum, e.lum); g.uniform1f(p.u.uTurb, e.turb);
      g.uniform1f(p.u.uCoupe, e.coupe * APPARENCE.ouvertureCoupe); g.uniform1f(p.u.uForce, e.force); g.uniform1f(p.u.uFusion, e.fusion);
      g.uniform1f(p.u.uGraine, e.graine); g.uniform1f(p.u.uContr, e.contraste); g.uniform3fv(p.u.uCol, e.couleur);
      g.uniform1fv(p.u.uCouches, e.couches); g.uniform3fv(p.u.uTeintes, APPARENCE.couches.flat());
      g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST);
    }
    if (this.n > 0) {
      const p = this.progs.points; this.commun(g, p);
      g.bindVertexArray(this.vao);
      g.bindBuffer(g.ARRAY_BUFFER, this.tampon);
      g.bufferSubData(g.ARRAY_BUFFER, 0, this.pts, 0, this.n * PAS);
      g.drawArrays(g.POINTS, 0, this.n);
    }
  }

  /** Limite le dessin au carré utile : l'essentiel du coût est le nombre de pixels. */
  private ciseaux(g: WebGL2RenderingContext, x: number, y: number, r: number): void {
    const k = this.toile.width / this.largeur;
    g.enable(g.SCISSOR_TEST);
    const x0 = Math.max(0, Math.floor((x - r) * k)), y0 = Math.max(0, Math.floor((this.hauteur - y - r) * k));
    g.scissor(x0, y0, Math.max(0, Math.ceil((x + r) * k) - x0), Math.max(0, Math.ceil((this.hauteur - y + r) * k) - y0));
  }
}
