<script lang="ts">
  import { onMount } from 'svelte';
  import { emettre } from '../audio/sons';
  import { ORIGINES, type Origine } from '../donnees/origines';
  import { ui } from '../etat/interface.svelte';
  import { progression } from '../etat/progression.svelte';
  import { creerAlea } from '../modele/alea';
  import { RYTHME } from '../rythme';
  import { moteur } from '../rendu/instance';
  import type { RVB } from '../rendu/moteur';
  import { borne, doux, flotte, hex, lerp, melange, vers } from '../rendu/outils';
  import Tableau from '../composants/Tableau.svelte';
  import TableauGrand from '../composants/TableauGrand.svelte';

  const ETAPES: { date: string; texte: string; cles?: [string, string][] }[] = [
    { date: '', texte: '' },
    { date: 'Il y a environ 13,8 milliards d’années', texte: 'Tout ce qu’on voit aujourd’hui tient dans un espace minuscule. C’est dense et brûlant.' },
    { date: 'Les premières minutes', texte: 'Ça s’étend, ça refroidit. Des protons et des neutrons s’assemblent.', cles: [['proton', '#ff9a6b'], ['neutron', '#9eb3eb']] },
    { date: 'Quelques minutes plus tard', texte: 'Déjà fini. En masse, environ 75 % d’hydrogène, 25 % d’hélium, et une trace de lithium.', cles: [['un proton seul : hydrogène', '#7ba6ff'], ['quatre ensemble : hélium', '#e4edff']] },
    { date: 'Environ 380 000 ans', texte: 'Les électrons rejoignent les noyaux. Voilà les premiers atomes neutres. Le brouillard se lève et la lumière circule.' },
    { date: 'Des millions d’années', texte: 'Puis une longue nuit. Aucune étoile.' },
    { date: 'De l’ordre de cent millions d’années', texte: 'La gravité travaille sans bruit. Elle rassemble le gaz.' },
    { date: '', texte: 'La première étoile s’allume.' },
    { date: '', texte: '' },
  ];
  const DERNIERE = ETAPES.length - 1;

  const m = moteur();
  let x = $state(0);           // avancement en étapes, avec inertie
  const allumes = $derived(x > 2.62);
  const finale = $derived(x > DERNIERE - 0.45);
  const niveau = (z: number, o: Origine) => (allumes && o === 'bb' && z <= 3) || (o !== 'bb' && progression.s.collection[z]?.includes(o)) ? 1 : 0;
  const opacite = (k: number) => (k === DERNIERE ? doux(DERNIERE - 0.42, DERNIERE - 0.1, x) : k === 0 ? 1 - doux(0.12, 0.45, x) : doux(k - 0.45, k - 0.25, x) * (1 - doux(k + 0.27, k + 0.45, x)));
  const cible = () => borne((scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * DERNIERE, 0, DERNIERE);
  function avancer() {
    const k = Math.min(DERNIERE, Math.floor(cible() + 0.3) + 1);
    scrollTo({ top: (k / DERNIERE) * (document.documentElement.scrollHeight - innerHeight), behavior: progression.calme ? 'auto' : 'smooth' });
  }

  // Nucléons : 3 sur 4 restent des protons seuls, 1 sur 4 finit dans un noyau d'hélium (2 protons, 2 neutrons).
  const al = creerAlea(12);
  const N = ui.petit ? 880 : 1520;
  interface Nucleon { a: number; r: number; g: number; neutron: boolean; hel: boolean; ca: number; cr: number; dx: number; dy: number; chef: boolean; s: number; gaz: number }
  const nucleons: Nucleon[] = [];
  for (let i = 0; i < N; i++) {
    const hel = i % 16 < 4, q = i % 16;
    const chef = !hel || q === 0;
    const ref = hel && q > 0 ? nucleons[i - q] : null;
    const a = al() * 6.283, r = Math.sqrt(al());
    nucleons.push({ a, r, g: al() * 10, neutron: hel && q % 2 === 1, hel, ca: ref ? ref.a : a, cr: ref ? ref.r : r, dx: hel ? (q % 2 ? 1 : -1) * 4.3 : 0, dy: hel ? (q < 2 ? 1 : -1) * 4.3 : 0, chef, s: 0.8 + al() * 0.5, gaz: al() });
  }
  const PROTON: RVB = [1, 0.6, 0.42], NEUTRON: RVB = [0.62, 0.7, 0.92], ELECTRON: RVB = [0.6, 0.86, 1], BB = hex(ORIGINES.bb.couleur), HELIUM: RVB = [0.78, 0.86, 1];
  let eveil = 0, sonLumiere = false, sonEtoile = false, posX = 0;

  function tick(dt: number, t: number) {
    x = vers(x, cible(), RYTHME.suiviDefilement, dt);
    if (Math.abs(x - cible()) < 0.0005) x = cible();
    eveil = Math.min(1, eveil + dt * 0.45);
    if (!sonLumiere && x > 3.9) { sonLumiere = true; emettre('premiere-lumiere'); }
    if (!sonEtoile && x > 6.7) { sonEtoile = true; emettre('premiere-etoile'); }
    if (x > DERNIERE - 0.5 && !progression.s.naissanceFaite) progression.bigBang();

    const W = m.largeur, H = m.hauteur, pt = W < 820;
    posX = lerp(W / 2, pt ? W / 2 : W * 0.27, doux(DERNIERE - 0.8, DERNIERE - 0.1, x));
    const cx = posX, cy = H * lerp(pt ? 0.3 : 0.32, pt ? 0.34 : 0.42, doux(0.2, 1, x)), D = Math.hypot(W, H) * 0.56;
    // Brouillard lumineux, qui se lève à 380 000 ans.
    const brume = (1 - doux(3.55, 4.25, x)) * eveil;
    const etend = doux(0, 1.9, x);
    const v = m.voile;
    v.visible = true; v.x = cx; v.y = cy;
    if (brume > 0.01) {
      v.a = melange([1, 0.62, 0.34], [0.85, 0.2, 0.06], doux(0.5, 3.4, x)); v.b = melange([1, 0.86, 0.66], [1, 0.46, 0.16], doux(0.5, 3.4, x));
      v.force = brume * lerp(0.62, 0.3, doux(0.3, 1.6, x)); v.echelle = lerp(7, 2.6, etend); v.contraste = lerp(0.35, 0.85, etend); v.foyer = 1 - doux(0.4, 1.5, x) * 0.9;
    } else {
      v.a = [0.12, 0.16, 0.42]; v.b = [0.3, 0.16, 0.4]; v.echelle = 4.4; v.contraste = 1; v.foyer = 0.9;
      v.force = 0.5 * doux(5.3, 6.3, x) * (1 - 0.55 * doux(6.6, 7.2, x));
    }
    const chaud = 1 - doux(0.8, 3, x), grappe = doux(1.5, 2.45, x), nuit = doux(4.55, 5.05, x), chute = doux(5.45, 6.75, x);
    const lien = doux(3.6, 4.15, x), allume = doux(6.55, 7.05, x);
    const zoom = lerp(0.032, 1.08, etend) * lerp(1, 1.12, doux(3, 5.5, x));
    for (const n of nucleons) {
      const a = lerp(n.a, n.ca, grappe), r = lerp(n.r, n.cr, grappe);
      let px = cx + Math.cos(a) * r * D * zoom + n.dx * grappe + flotte(n.ca * 7 + n.cr, t * 0.35) * 9 * (1 - chute);
      let py = cy + Math.sin(a) * r * D * zoom + n.dy * grappe + flotte(n.ca * 5 + n.cr + 2, t * 0.31) * 9 * (1 - chute);
      if (chaud > 0) { px += flotte(n.g, t * 4.2) * 13 * chaud; py += flotte(n.g + 4, t * 3.9) * 13 * chaud; }
      let force = 1;
      if (chute > 0) {
        // Le gaz tombe en spirale. Une partie reste au loin.
        const k = chute * (n.gaz < 0.8 ? 0.45 + 0.55 * (1 - n.cr) + 0.12 * n.gaz : 0.1), rr = r * D * zoom * (1 - Math.min(0.97, k)), aa = a + k * 2.6 + t * 0.12 * k;
        px = lerp(px, cx + Math.cos(aa) * rr, chute); py = lerp(py, cy + Math.sin(aa) * rr * 0.8, chute);
        force = lerp(1, n.gaz < 0.8 && Math.hypot(px - cx, py - cy) < H * 0.16 ? 0 : 0.7, allume);
      }
      const c = melange(n.neutron ? NEUTRON : PROTON, n.hel ? HELIUM : BB, doux(2.5, 3.1, x));
      const alpha = eveil * force * lerp(lerp(0.14, 0.92, etend), 0.2, nuit) * lerp(1, 3.6, chute * (1 - allume * 0.6));
      m.point(px, py, (n.hel ? 11 : 10) * n.s * lerp(1, 0.62, nuit * (1 - 0.6 * chute)), c, Math.min(1, alpha), nuit < 0.5 ? 2 : 0);
      if (lien > 0 && nuit < 1 && (n.chef || n.dx > 0 === n.dy > 0) && x > 3.4) {
        const o = n.g * 4 + t * 2.1, ro = lerp(120, n.hel ? 14 : 10, lien);
        m.point(px + Math.cos(o) * ro, py + Math.sin(o) * ro * 0.7, 6.5, ELECTRON, 0.85 * lien * (1 - nuit));
      }
    }
    // La lumière libérée file en ligne droite.
    const libre = doux(3.95, 4.3, x) * (1 - doux(4.6, 5, x));
    if (libre > 0.01) for (let i = 0; i < 90; i++) {
      const a = i * 2.39996, q = (i * 0.618 + t * 0.16) % 1;
      for (let j = 0; j < 7; j++) m.point(cx + Math.cos(a) * (q * D * 1.1 - j * 9), cy + Math.sin(a) * (q * D * 1.1 - j * 9), 4, [1, 0.8, 0.56], libre * 0.5 * (1 - j / 7) * Math.sin(Math.PI * q));
    }
    const e = m.etoile;
    e.visible = allume > 0.002;
    if (e.visible) { e.x = cx; e.y = cy; e.r = Math.min(W * 0.2, H * 0.15) * lerp(0.55, 1, allume); e.couleur = [0.72, 0.84, 1.1]; e.lum = lerp(0.2, 1.15, allume); e.turb = 0.12; e.contraste = 0.35; e.coupe = 0; e.force = allume; e.graine = 1; }
  }

  onMount(() => { m.vider(); m.tick = tick; return () => { m.vider(); }; });
</script>

<div class="course" style:height="{100 + DERNIERE * RYTHME.etapeDefilement * 100}vh"></div>
<section class={{ finale }} data-x={x.toFixed(2)}>
  <div class="titre" style:opacity={opacite(0)} inert={x > 0.4}>
    <h1>Poussière d’étoiles</h1>
    <p class="recit">D’où viennent les atomes de ton corps ?</p>
  </div>
  {#each ETAPES as e, k (k)}
    {#if e.texte}
      <div class="etape" style:opacity={opacite(k)} style:visibility={opacite(k) > 0.01 ? 'visible' : 'hidden'}>
        {#if e.date}<p class="date">{e.date}</p>{/if}
        <p class="recit">{e.texte}</p>
        {#if e.cles}<p class="cles">{#each e.cles as [nom, c] (nom)}<span><i style:background={c}></i>{nom}</span>{/each}</p>{/if}
      </div>
    {/if}
  {/each}
  <div class="etape fin" style:opacity={opacite(DERNIERE)} style:visibility={finale ? 'visible' : 'hidden'}>
    <p class="recit">Voilà tout ce que le Big Bang a laissé. Tout le reste, il va falloir le fabriquer.</p>
    <button class="bouton plein" onclick={() => ui.aller('atelier')}>À toi de jouer</button>
  </div>
  <div class="table" style:opacity={doux(0.5, 1, x)} inert={x < 0.6}>
    <Tableau compact={!finale || ui.petit} principal {niveau} choisir={(z) => { if (z === null) ui.tableauGrand = true; else ui.fiche = z; }} />
  </div>
  {#if !finale}
    <button class="suite" onclick={avancer}>{x < 0.4 ? 'Fais défiler' : 'Continuer'}<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v10.5M3.5 8.8 8 13.2l4.5-4.4" /></svg></button>
  {/if}
</section>
{#if ui.tableauGrand}<TableauGrand {niveau} />{/if}

<style>
  section { position: fixed; inset: 0; pointer-events: none; }
  section button, .table { pointer-events: auto; }
  .titre { position: absolute; inset: 0; display: grid; place-content: center; padding-top: 22vh !important; text-align: center; padding: 1.5rem; text-shadow: 0 0 40px rgb(4 5 10 / 0.9), 0 0 12px rgb(4 5 10 / 0.7); }
  h1 { font-size: clamp(2.6rem, 8vw, 5.6rem); line-height: 1.05; letter-spacing: -0.02em; }
  .titre p { font-size: 1.4rem; margin-top: 0.8rem; }
  .etape { position: absolute; left: 5vw; bottom: 15vh; width: min(34rem, 48vw); text-shadow: 0 0 24px #04050a, 0 0 8px #04050a, 0 0 3px #04050a; }
  .etape::before { content: ''; position: absolute; inset: -5rem -9rem -5rem -8vw; z-index: -1; background: radial-gradient(closest-side, rgb(4 5 10 / 0.86), rgb(4 5 10 / 0.6) 55%, transparent); }
  .etape .recit { font-size: clamp(1.35rem, 2.3vw, 2rem); line-height: 1.32; }
  .date { color: var(--chaud); margin-bottom: 0.4rem; }
  .cles { display: flex; flex-wrap: wrap; gap: 0.2rem 1.2rem; margin-top: 0.6rem; font-size: 0.9rem; color: var(--texte); } .cles i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 0.45rem; }
  .fin { bottom: 9vh; width: min(32rem, 42vw); } .fin .bouton { margin-top: 1.2rem; text-shadow: none; }
  .table::before { content: ''; position: absolute; inset: -14px; z-index: -1; border-radius: 16px; background: rgb(4 5 10 / 0.72); }
  .table { position: absolute; right: 2.5vw; bottom: 5vh; width: 340px; transition: width 1.6s cubic-bezier(0.3, 0, 0.2, 1), bottom 1.6s cubic-bezier(0.3, 0, 0.2, 1); }
  .finale .table { width: min(46vw, 660px); bottom: 24vh; }
  .suite { position: absolute; bottom: 3.5vh; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 0.45rem; min-height: 44px; padding: 0 1rem; color: var(--texte); font-size: 0.95rem; text-shadow: 0 0 8px #04050a; white-space: nowrap; }
  .suite svg { animation: descend 2.4s ease-in-out infinite; } @keyframes descend { 50% { transform: translateY(4px); } }
  @media (max-width: 819px) {
    .table, .finale .table { left: 0.6rem; right: 0.6rem; width: auto; bottom: max(0.6rem, env(safe-area-inset-bottom)); }
    .etape { left: 1.3rem; right: 1.3rem; width: auto; bottom: calc(57vw + 58px); } .fin { bottom: calc(57vw + 26px); }
    .suite { bottom: calc(57vw + 6px); }
    .titre { padding-bottom: 24vh; } .titre p { font-size: 1.2rem; }
  }
</style>
