/** État de l'interface : page, fiche ouverte, menu, tableau agrandi. */
export type Page = 'naissance' | 'atelier' | 'univers' | 'toi' | 'simplifie';
const PAGES: Page[] = ['naissance', 'atelier', 'univers', 'toi', 'simplifie'];
const lirePage = (): Page => { const p = location.hash.replace('#/', '') as Page; return PAGES.includes(p) ? p : 'naissance'; };

class Interface {
  page = $state<Page>(lirePage());
  fiche = $state<number | null>(null);
  menu = $state(false);
  tableauGrand = $state(false);
  /** Vrai pendant le silence avant l'explosion : l'interface s'efface. */
  silence = $state(false);
  largeur = $state(innerWidth);
  hauteur = $state(innerHeight);

  constructor() {
    addEventListener('hashchange', () => { this.page = lirePage(); this.fermer(); });
    addEventListener('resize', () => { this.largeur = innerWidth; this.hauteur = innerHeight; });
  }
  get petit(): boolean { return this.largeur < 820; }
  aller(p: Page): void { this.fermer(); if (location.hash === `#/${p}`) this.page = p; else location.hash = `#/${p}`; }
  fermer(): void { this.fiche = null; this.menu = false; this.tableauGrand = false; this.silence = false; }
}
export const ui = new Interface();
