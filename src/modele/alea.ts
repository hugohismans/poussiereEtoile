/** Générateur aléatoire à graine (mulberry32) : mêmes graines, mêmes étoiles. */
export type Alea = () => number;

export function creerAlea(graine: number): Alea {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tirage d'un entier selon une loi de Poisson (méthode de Knuth, moyenne modérée). */
export function poisson(alea: Alea, moyenne: number): number {
  const limite = Math.exp(-moyenne);
  let k = 0, p = 1;
  do { k++; p *= alea(); } while (p > limite);
  return k - 1;
}
