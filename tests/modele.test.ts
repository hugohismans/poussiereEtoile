import { describe, expect, it } from 'vitest';
import { ELEMENTS, position, parSymbole } from '../src/donnees/elements';
import { PRESETS, DUREES_HYDROGENE } from '../src/donnees/etoiles';
import { CORPS, PART_ETOILES_MASSE, PART_HYDROGENE_ATOMES } from '../src/donnees/corps';
import { SOURCES } from '../src/donnees/sources';
import { SIMPLIFICATIONS } from '../src/donnees/simplifications';
import { creerAlea } from '../src/modele/alea';
import { fraction, tirerMasse, MASSE_MOYENNE } from '../src/modele/imf';
import { chanceTrouNoir, dureeDeVie, instant, rayon, vivre } from '../src/modele/etoile';
import { BIG_BANG_Z, dons, indice, offrir, origineEtoile, type Atelier, type Collection } from '../src/modele/collection';
import { rythmeFormation, simulerUnivers } from '../src/modele/univers';
import { AGE_UNIVERS } from '../src/donnees/univers';
import { duree } from '../src/modele/format';

const Z = (s: string) => parSymbole(s).z;
const vie = (m: number, g = 1) => vivre(m, creerAlea(g));
const offerts = (m: number, g = 1) => vie(m, g).offerts.map((d) => d.z);

describe('éléments', () => {
  it('sont 118, avec des parts qui font 100', () => {
    expect(ELEMENTS).toHaveLength(118);
    for (const e of ELEMENTS) expect(Object.values(e.parts).reduce((a, b) => a + b, 0), e.nom).toBe(100);
  });
  it('ont chacun une case unique', () => {
    const cases = new Set(ELEMENTS.map((e) => { const p = position(e.z); return `${p.col},${p.lig}`; }));
    expect(cases.size).toBe(118);
    expect(position(Z('He'))).toEqual({ col: 18, lig: 1 });
    expect(position(Z('B'))).toEqual({ col: 13, lig: 2 });
    expect(position(Z('Fe'))).toEqual({ col: 8, lig: 4 });
    expect(position(Z('Hf'))).toEqual({ col: 4, lig: 6 });
    expect(position(Z('Au'))).toEqual({ col: 11, lig: 6 });
    expect(position(Z('Og'))).toEqual({ col: 18, lig: 7 });
  });
  it('viennent du Big Bang seulement pour H, He et Li', () => {
    expect(BIG_BANG_Z).toEqual([1, 2, 3]);
  });
  it('ne viennent pas tous de supernovae au-delà du fer', () => {
    const lourds = ELEMENTS.filter((e) => e.z > 40 && !e.parts.hu);
    expect(lourds.every((e) => !e.parts.ma)).toBe(true);
    expect(parSymbole('Au').parts).toEqual({ ns: 100 });
    expect(parSymbole('Pb').parts.mo).toBeGreaterThan(50);
  });
  it('citent une source connue', () => {
    for (const e of ELEMENTS) expect(SOURCES[e.source]).toBeTruthy();
  });
});

describe('textes', () => {
  it('ne contiennent aucun tiret cadratin', () => {
    expect(JSON.stringify([ELEMENTS, CORPS, SIMPLIFICATIONS, SOURCES])).not.toMatch(/[—–]/);
  });
});

describe('étoiles', () => {
  it('vivent de moins en moins longtemps quand la masse augmente', () => {
    let avant = Infinity;
    for (let m = 0.1; m <= 60; m *= 1.05) { const d = dureeDeVie(m); expect(d).toBeLessThan(avant); avant = d; }
    expect(DUREES_HYDROGENE.points).toHaveLength(15);
  });
  it('ont les bons ordres de grandeur', () => {
    expect(dureeDeVie(0.2)).toBeGreaterThan(1e12);
    expect(dureeDeVie(1)).toBeGreaterThan(0.9e10); expect(dureeDeVie(1)).toBeLessThan(1.3e10);
    expect(dureeDeVie(3)).toBeGreaterThan(2e8); expect(dureeDeVie(3)).toBeLessThan(5e8);
    expect(dureeDeVie(20)).toBeGreaterThan(8e6); expect(dureeDeVie(20)).toBeLessThan(1.3e7);
    expect(dureeDeVie(40)).toBeGreaterThan(4e6); expect(dureeDeVie(40)).toBeLessThan(7e6);
  });
  it('la durée totale est la somme des étapes, toutes positives', () => {
    for (const m of [0.5, 0.7, 1, 2, 3, 5, 7.9, 8, 20, 60]) {
      const v = vie(m);
      expect(v.phases.every((p) => p.duree > 0), `${m}`).toBe(true);
      const s = v.phases.filter((p) => !(p.id === 'extinction' && m >= 0.5)).reduce((a, p) => a + p.duree, 0);
      expect(s / dureeDeVie(m)).toBeCloseTo(1, 1);
    }
  });
  it('la naine rouge fabrique de l’hélium et ne donne rien', () => {
    const v = vie(0.2);
    expect(v.fabriques).toEqual([2]);
    expect(v.offerts).toEqual([]);
  });
  it('le Soleil s’arrête au carbone et à l’oxygène', () => {
    const v = vie(1);
    expect(v.fabriques).toEqual([2, 6, 8]);
    expect(v.offerts.map((d) => d.z)).toEqual([2, 6]);
    expect(v.reste).toBe('naine-blanche');
  });
  it('l’étoile moyenne donne carbone, azote, strontium, baryum, plomb', () => {
    for (const s of ['C', 'N', 'Sr', 'Ba', 'Pb']) expect(offerts(3)).toContain(Z(s));
    expect(offerts(3)).not.toContain(Z('Fe'));
    expect(offerts(3)).not.toContain(Z('Au'));
  });
  it('la géante va jusqu’au fer, sans or', () => {
    const v = vie(12);
    expect(v.fin).toBe('supernova');
    expect(v.reste).toBe('etoile-neutrons');
    for (const s of ['O', 'Si', 'Ca', 'Fe']) expect(offerts(12)).toContain(Z(s));
    for (const s of ['Au', 'Pt', 'U', 'Eu']) expect(offerts(12)).not.toContain(Z(s));
  });
  it('aucune étoile ne donne d’or, quelle que soit la graine', () => {
    for (let g = 0; g < 30; g++) for (const m of [0.2, 1, 3, 9, 20, 40, 60]) expect(offerts(m, g)).not.toContain(79);
  });
  it('tout ce qui est offert a été fabriqué', () => {
    for (let g = 0; g < 10; g++) for (const m of [0.6, 1, 1.4, 3, 7, 9, 20, 40]) {
      const v = vie(m, g);
      for (const d of v.offerts) expect(v.fabriques).toContain(d.z);
    }
  });
  it('le monstre finit souvent en trou noir', () => {
    let n = 0;
    for (let g = 0; g < 400; g++) if (vie(40, g).reste === 'trou-noir') n++;
    expect(n / 400).toBeGreaterThan(0.6); expect(n / 400).toBeLessThan(0.85);
    expect(chanceTrouNoir(10)).toBe(0);
  });
  it('les étapes tardives s’accélèrent', () => {
    const d = Object.fromEntries(vie(20).phases.map((p) => [p.id, p.duree]));
    expect(d.H).toBeGreaterThan(5e6);
    expect(d.C).toBeGreaterThan(100); expect(d.C).toBeLessThan(5000);
    expect(d.Si * 365).toBeLessThan(30);
    expect(d.fer * 3.156e7).toBeLessThan(1);
  });
  it('l’apparence est crédible', () => {
    const s = instant(vie(1), 0, 0);
    expect(s.T).toBeCloseTo(5772, -1); expect(s.R).toBeCloseTo(1, 2);
    const sg = instant(vie(20), 5, 1);
    expect(sg.R).toBeGreaterThan(500); expect(sg.T).toBeLessThan(4000);
    expect(rayon({ L: 1, T: 5772 })).toBeCloseTo(1);
  });
});

describe('fonction de masse', () => {
  it('donne les proportions attendues', () => {
    expect(fraction(0.08, 0.5)).toBeGreaterThan(0.7); expect(fraction(0.08, 0.5)).toBeLessThan(0.8);
    expect(fraction(0.8, 1.1)).toBeLessThan(0.1);
    expect(fraction(8, 100)).toBeLessThan(0.01);
    expect(fraction(0.08, 100)).toBeCloseTo(1);
    expect(MASSE_MOYENNE).toBeGreaterThan(0.4); expect(MASSE_MOYENNE).toBeLessThan(0.8);
  });
  it('le tirage suit la fonction', () => {
    const a = creerAlea(3); let r = 0, g = 0; const n = 60000;
    for (let i = 0; i < n; i++) { const m = tirerMasse(a); if (m < 0.5) r++; if (m > 8) g++; }
    expect(r / n).toBeCloseTo(fraction(0.08, 0.5), 1);
    expect(Math.abs(g / n - fraction(8, 100))).toBeLessThan(0.0015);
  });
  it('les pré-choix sont dans leur famille', () => {
    for (const p of PRESETS) { expect(p.masse).toBeGreaterThanOrEqual(p.famille.min); expect(p.masse).toBeLessThan(p.famille.max); }
  });
});

describe('collection', () => {
  it('ne perd jamais rien et ignore les origines étrangères', () => {
    let c: Collection = offrir({}, BIG_BANG_Z, 'bb');
    expect(Object.keys(c)).toEqual(['1', '2', '3']);
    c = offrir(c, [79], 'ma');
    expect(c[79]).toBeUndefined();
    const v = vie(12);
    c = offrir(c, v.offerts.map((d) => d.z), origineEtoile(v));
    expect(c[26]).toEqual(['ma']); expect(c[1]).toEqual(['bb']); expect(c[79]).toBeUndefined();
    c = offrir(c, dons('ns'), 'ns');
    expect(c[79]).toEqual(['ns']); expect(c[26]).toEqual(['ma']);
  });
  it('tout ce qui est naturel peut être gagné', () => {
    let c: Collection = offrir({}, BIG_BANG_Z, 'bb');
    for (const m of [1, 3, 5, 12]) { const v = vie(m); c = offrir(c, v.offerts.map((d) => d.z), origineEtoile(v)); }
    for (const o of ['ns', 'nb', 'rc'] as const) c = offrir(c, dons(o), o);
    for (const e of ELEMENTS) expect((c[e.z] ?? []).length, e.nom).toBe(e.parts.hu ? 0 : Object.keys(e.parts).length);
    const a: Atelier = { collection: c, restes: { 'naine-blanche': 1, 'etoile-neutrons': 1, 'trou-noir': 0 }, supernovaVecue: true, nbEtoiles: 5 };
    expect(indice(a)).toMatch(/Tout ce que la nature/);
  });
});

describe('univers', () => {
  for (const g of [1, 7, 42]) {
    const u = simulerUnivers(g, 6000);
    it(`respecte les proportions (graine ${g})`, () => {
      const c = u.comptes;
      expect(c.rouges / c.total).toBeGreaterThan(0.7); expect(c.rouges / c.total).toBeLessThan(0.8);
      expect(c.solaires / c.total).toBeLessThan(0.1);
      expect(c.massives / c.total).toBeLessThan(0.01); expect(c.massives).toBeGreaterThan(10);
      expect(c.rougesMortes).toBe(0);
    });
    it(`remplit le tableau sans jamais reculer (graine ${g})`, () => {
      let avant = u.avancement(0);
      expect(avant.ma + avant.mo + avant.nb + avant.ns + avant.rc).toBe(0);
      for (let t = 0; t <= AGE_UNIVERS; t += 1e8) {
        const x = u.avancement(t);
        for (const k of Object.keys(x) as (keyof typeof x)[]) expect(x[k]).toBeGreaterThanOrEqual(avant[k]);
        avant = x;
      }
      for (const o of ['mo', 'ma', 'nb', 'ns', 'rc'] as const) expect(u.avancement(AGE_UNIVERS)[o]).toBeCloseTo(1);
    });
  }
  it('est reproductible', () => {
    expect(simulerUnivers(5, 500).evenements).toEqual(simulerUnivers(5, 500).evenements);
    expect(rythmeFormation(3.5e9)).toBeCloseTo(1);
  });
});

describe('corps', () => {
  it('suit les proportions connues', () => {
    expect(CORPS.reduce((s, c) => s + c.masse, 0)).toBeGreaterThan(98);
    const h = CORPS.find((c) => c.z === 1)!;
    expect(100 - h.masse).toBe(PART_ETOILES_MASSE);
    expect(h.atomes).toBe(PART_HYDROGENE_ATOMES);
  });
  it('rappelle les bonnes origines', () => {
    for (const c of CORPS) for (const r of c.rappels) expect(ELEMENTS[c.z - 1].parts[r.origine]).toBeGreaterThan(0);
  });
});

describe('format', () => {
  it('dit les durées simplement', () => {
    expect(duree(1e12)).toMatch(/1\s000 milliards d’années/);
    expect(duree(976)).toBe('980 ans');
    expect(duree(11.6 / 365.25)).toMatch(/12 jours/);
    expect(duree(1e-9)).toBe('moins d’une seconde');
  });
});
