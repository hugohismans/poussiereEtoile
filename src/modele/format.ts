/** Mise en mots des grands nombres, en français. */
const nf = (x: number, max = 0) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: max }).format(x);

/** Arrondit à n chiffres significatifs. */
export const arrondi = (x: number, n = 2): number => (x === 0 ? 0 : Number(x.toPrecision(n)));

export function duree(annees: number, chiffres = 2): string {
  const a = arrondi(annees, chiffres);
  const s = (n: number, mot: string) => `${nf(n, n < 10 ? 1 : 0)} ${mot}${n >= 2 ? 's' : ''}`;
  if (a >= 1e9) return `${s(a / 1e9, 'milliard')} d’années`;
  if (a >= 1e6) return `${s(a / 1e6, 'million')} d’années`;
  if (a >= 2) return `${nf(a)} ans`;
  const jours = annees * 365.25;
  if (jours >= 60) return `${nf(Math.round(jours / 30.4))} mois`;
  if (jours >= 1) return s(arrondi(jours, 2), 'jour');
  const heures = jours * 24;
  if (heures >= 1) return s(Math.round(heures), 'heure');
  const sec = heures * 3600;
  if (sec >= 60) return s(Math.round(sec / 60), 'minute');
  if (sec >= 1) return s(Math.round(sec), 'seconde');
  return 'moins d’une seconde';
}

export const masse = (m: number): string => nf(m, m < 1 ? 2 : m < 10 ? 1 : 0);
export const kelvins = (t: number): string => `${nf(arrondi(t - 273, 2))} °C`;
export function nombre(n: number): string {
  if (n >= 1e9) return `${nf(arrondi(n / 1e9, 2), 1)} milliards`;
  if (n >= 1e6) return `${nf(arrondi(n / 1e6, 2), 1)} millions`;
  return nf(arrondi(n, 2));
}
/** « environ 3 sur 4 », « environ 1 sur 200 ». */
export function proportion(f: number): string {
  if (f >= 0.7 && f < 0.85) return 'environ trois étoiles sur quatre';
  if (f >= 0.1) return `environ ${nf(Math.round(f * 10))} étoiles sur 10`;
  const n = arrondi(1 / f, 1);
  return `environ une étoile sur ${nf(n)}`;
}
