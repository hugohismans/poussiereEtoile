<script lang="ts">
  import { onMount } from 'svelte';
  import { emettre } from '../audio/sons';
  import { SEUILS } from '../donnees/etoiles';
  import { ORIGINES, type Origine } from '../donnees/origines';
  import { NOMS_TYPES } from '../donnees/recits';
  import { AGE_UNIVERS, ETOILES_GALAXIE, NAISSANCE_SOLEIL } from '../donnees/univers';
  import { ui } from '../etat/interface.svelte';
  import { progression } from '../etat/progression.svelte';
  import { typeDe } from '../modele/etoile';
  import { duree, masse as fmtMasse, nombre } from '../modele/format';
  import { simulerUnivers, type EtoileU, type TypeEvenement } from '../modele/univers';
  import { RYTHME } from '../rythme';
  import { Ciel } from '../rendu/effets';
  import { moteur } from '../rendu/instance';
  import type { RVB } from '../rendu/moteur';
  import { borne, couleurChaleur, doux, hex, lerp, melange, vers } from '../rendu/outils';
  import { luminosite, temperature } from '../modele/etoile';
  import Tableau from '../composants/Tableau.svelte';
  import TableauGrand from '../composants/TableauGrand.svelte';

  const m = moteur(), ciel = new Ciel(140, 21);
  const u = simulerUnivers(RYTHME.univers.graine, ui.petit ? RYTHME.univers.etoilesMobile : RYTHME.univers.etoiles);
  const parPoint = ETOILES_GALAXIE / u.comptes.total;

  let etat = $state<'intro' | 'marche' | 'pause' | 'fini'>('intro');
  let t = $state(0);
  let vitesse = $state(1);
  let av = $state.raw(u.avancement(0));
  let choisie = $state.raw<EtoileU | null>(null);
  let reprendre = false;
  let sceneEl: HTMLElement;

  const niveau = (z: number, o: Origine) => (z && o !== 'hu' ? av[o] : 0);
  const premier = (type: TypeEvenement) => u.evenements.find((e) => e.type === type)?.t ?? Infinity;
  /** Les repères viennent du modèle : leurs dates changent avec la graine. */
  const reperes = [
    { t: 0, texte: 'Rien que du gaz : de l’hydrogène, de l’hélium, un peu de lithium.' },
    { t: u.etoiles[0].naissance, texte: 'Les premières étoiles. La plupart sont petites et discrètes.' },
    { t: premier('supernova'), texte: 'Première explosion d’une étoile massive. De l’oxygène, un peu de fer, partent dans le gaz.' },
    { t: premier('nebuleuse') + 6e8, texte: 'Des étoiles modestes s’éteignent à leur tour. Elles soufflent du carbone et de l’azote.' },
    { t: premier('naine-blanche'), texte: 'Une naine blanche explose. Beaucoup de fer d’un coup.' },
    { t: premier('fusion'), texte: 'Deux étoiles à neutrons se percutent. Voilà de l’or.' },
    { t: 6.9e9, texte: 'Trois étoiles sur quatre sont des naines rouges. Pas une seule n’est encore morte.' },
    { t: NAISSANCE_SOLEIL, texte: 'Le Soleil naît, dans un gaz déjà plein de poussière d’étoiles.' },
    { t: 11.6e9, texte: 'Quelques rares géantes ont fait une grande part du travail.' },
  ].filter((r) => r.t < AGE_UNIVERS).sort((a, b) => a.t - b.t);
  let repere = $state(0), depuis = 0;

  // Position de chaque étoile dans une galaxie dessinée, pas simulée.
  const place = u.etoiles.map((e) => {
    const r = Math.min(1, 0.05 + -Math.log(1 - 0.94 * e.a) / 2.9), bras = Math.floor(e.b * 2), k = (e.b * 2) % 1;
    const ecart = (k - 0.5) * (Math.abs(k - 0.5) * 2) * 3.1;
    return { r, th: e.soleil ? 0.9 : bras * Math.PI - Math.log(r + 0.08) * 2.1 + ecart, z: (((e.a * 97.3) % 1) - 0.5) * 0.09 };
  });
  const allure = u.etoiles.map((e) => {
    const T = temperature(luminosite(e.masse), e.masse < 1 ? e.masse ** 0.8 : e.masse ** 0.57);
    const l = Math.log10(e.masse / 0.08) / 3;
    return { c: couleurChaleur(Math.min(T, 24000)), s: 3.6 + 13 * l ** 2.1, a: 0.4 + 0.6 * l ** 0.8 };
  });
  const ROUGE: RVB = [1, 0.45, 0.24];
  const EFFETS: Record<TypeEvenement, { c: RVB; r: number; d: number }> = {
    supernova: { c: hex(ORIGINES.ma.couleur), r: 150, d: 2.4 }, 'trou-noir': { c: [0.5, 0.45, 0.7], r: 46, d: 1.4 }, nebuleuse: { c: hex(ORIGINES.mo.couleur), r: 26, d: 1.5 },
    'naine-blanche': { c: hex(ORIGINES.nb.couleur), r: 190, d: 2.8 }, fusion: { c: hex(ORIGINES.ns.couleur), r: 210, d: 3.2 },
  };
  let effets: { x: number; y: number; type: TypeEvenement; t: number }[] = [];
  let iEvt = 0, tour = 0, vue = { x: 0, y: 0, r: 1 };
  const ecran = new Float32Array(u.etoiles.length * 2);

  const projeter = (r: number, th: number, z: number) => {
    const a = th + tour / (r + 0.32), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.56 + z, c = 0.95, s = -0.3;
    return { x: vue.x + (x * c - y * s) * vue.r, y: vue.y + (x * s + y * c) * vue.r };
  };
  function tick(dt: number) {
    const b = sceneEl.getBoundingClientRect();
    const but = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: Math.min(b.width * 0.6, b.height * 0.98) };
    vue = vue.r === 1 ? but : { x: vers(vue.x, but.x, 3, dt), y: vers(vue.y, but.y, 3, dt), r: vers(vue.r, but.r, 3, dt) };
    const parSec = AGE_UNIVERS / RYTHME.univers.duree;
    const marche = etat === 'marche';
    if (marche) {
      t = Math.min(AGE_UNIVERS, t + dt * parSec * vitesse);
      av = u.avancement(t); depuis += dt;
      // On laisse le temps de lire. En accéléré, on saute au dernier repère atteint.
      if (repere < reperes.length - 1 && t >= reperes[repere + 1].t && (depuis > 3.4 || repere === 0)) {
        repere = vitesse === 1 ? repere + 1 : reperes.findLastIndex((r) => r.t <= t); depuis = 0;
      }
      if (t >= AGE_UNIVERS) { etat = 'fini'; progression.s.universFait = true; }
    }
    if (etat !== 'pause') tour += dt * 0.022 * (progression.calme ? 0.2 : 1);
    const taille = borne(vue.r / 420, 0.6, 1.15);
    ciel.dessiner(m, 0.35);
    // Le gaz : bleuté au départ, puis réchauffé par la poussière, et peu à peu consommé.
    const gaz = m.voile;
    Object.assign(gaz, { visible: true, x: vue.x, y: vue.y, echelle: 5, contraste: 1, foyer: 1, force: lerp(0.95, 0.42, doux(1e9, 1.3e10, t)), a: melange([0.12, 0.2, 0.5], [0.5, 0.2, 0.14], av.ma), b: melange([0.2, 0.14, 0.44], [0.24, 0.24, 0.5], av.ma) });

    // La lueur du centre, faite de toutes les étoiles trop faibles pour être vues.
    const foule = doux(3e8, 9e9, t);
    m.point(vue.x, vue.y, vue.r * 1.1, [1, 0.66, 0.42], 0.2 * foule); m.point(vue.x, vue.y, vue.r * 0.42, [1, 0.8, 0.6], 0.34 * foule);
    const voir = parSec * vitesse;     // années par seconde d'écran
    const es = u.etoiles;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      // Une géante vit moins d'un dixième de seconde à cette échelle : on la montre un peu avant.
      const debut = Math.min(e.naissance, e.mort - 0.9 * voir);
      if (t < debut) { if (e.naissance - t > 3 * voir) break; continue; }
      const p = projeter(place[i].r, place[i].th, place[i].z), al = allure[i];
      ecran[i * 2] = p.x; ecran[i * 2 + 1] = p.y;
      if (t >= e.mort) { m.point(p.x, p.y, 2.4 * taille, [0.7, 0.8, 1], 0.16); continue; }
      const age = t - debut, vie = e.mort - debut, vieux = doux(0.9, 1, age / vie);
      const nait = doux(0, 0.8 * voir, age);
      m.point(p.x, p.y, al.s * taille * (1 + vieux * 1.6) * (e.soleil ? 1.7 : 1), vieux > 0 ? melange(al.c, ROUGE, vieux) : al.c, al.a * nait * (1 + vieux * 0.4));
      if (e.soleil) { m.point(p.x, p.y, 26, [1, 0.86, 0.55], 0.85, 1); }
    }
    while (iEvt < u.evenements.length && u.evenements[iEvt].t <= t) {
      const ev = u.evenements[iEvt++];
      const i = ev.etoile, q = i !== undefined ? { x: ecran[i * 2], y: ecran[i * 2 + 1] } : projeter(0.08 + ev.a * 0.72, ev.b * 6.283, 0);
      if (q.x) effets.push({ ...q, type: ev.type, t: 0 });
      if (ev.type !== 'nebuleuse') emettre(ev.type === 'supernova' ? 'explosion' : ev.type === 'fusion' ? 'collision' : 'naine-blanche');
    }
    effets = effets.filter((f) => {
      const k = EFFETS[f.type]; if (etat !== 'pause') f.t += dt;
      const s = f.t / k.d; if (s >= 1) return false;
      const doucement = doux(0, 0.18, s) * (1 - s), R = k.r * taille * (1 - (1 - s) ** 2.4);
      m.point(f.x, f.y, R * 0.9 + 8, k.c, 0.75 * doucement);
      if (f.type !== 'nebuleuse') { m.point(f.x, f.y, R * 1.2, k.c, 0.6 * doucement, 1); m.point(f.x, f.y, 12, [1, 0.96, 0.9], doucement); }
      return true;
    });
    if (choisie) m.point(ecran[choisie.id * 2], ecran[choisie.id * 2 + 1], 34, [1, 1, 1], 0.9, 1);
  }

  function lancer() { t = 0; iEvt = 0; effets = []; repere = 0; depuis = 0; choisie = null; av = u.avancement(0); etat = 'marche'; }
  function toucher(ev: MouseEvent) {
    if (etat === 'intro') return;
    let best = 30, id = -1;
    for (let i = 0; i < u.etoiles.length; i++) {
      const e = u.etoiles[i]; if (t < e.naissance || t >= e.mort) continue;
      // Les étoiles brillantes attirent un peu plus le doigt.
      const d = Math.hypot(ecran[i * 2] - ev.clientX, ecran[i * 2 + 1] - ev.clientY) - allure[i].s * 0.8;
      if (d < best) { best = d; id = i; }
    }
    if (id < 0) { fermer(); return; }
    if (!choisie) { reprendre = etat === 'marche'; if (reprendre) etat = 'pause'; }
    choisie = u.etoiles[id];
  }
  function fermer() { if (choisie && reprendre && etat === 'pause') etat = 'marche'; choisie = null; reprendre = false; }
  const destin = $derived.by(() => {
    const e = choisie; if (!e) return '';
    const reste = duree(e.mort - t, 1);
    if (e.masse < SEUILS.helium) return `Elle brillera encore environ ${reste}, puis s’éteindra sans presque rien donner.`;
    if (e.masse < SEUILS.supernova) return `Elle s’éteindra dans environ ${reste}, en soufflant son enveloppe. Il restera une naine blanche.`;
    return e.sort === 'trou-noir' ? `Dans environ ${reste}, elle s’effondrera en trou noir.` : `Dans environ ${reste}, elle explosera.`;
  });
  const heritage = $derived(choisie ? (() => { const p = u.avancement(choisie.naissance).ma; return p < 0.02 ? 'Née d’un gaz presque pur, hydrogène et hélium.' : p < 0.5 ? 'Née d’un gaz déjà un peu enrichi par d’autres étoiles.' : 'Née d’un gaz riche en poussière d’étoiles.'; })() : '');

  onMount(() => { m.vider(); m.tick = tick; return () => m.vider(); });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_no_static_element_interactions -->
<section class="univers" data-etat={etat} data-fini={etat === 'fini' ? '' : undefined}
  data-comptes={JSON.stringify(u.comptes)} onclick={(e) => { if (!(e.target as HTMLElement).closest('button, .panneau, .tableau')) toucher(e); }}>
  <div class="scene" bind:this={sceneEl}></div>
  {#if etat !== 'intro'}
    <div class="horloge"><strong>{t < 1e9 ? `${Math.round(t / 1e7) * 10} millions` : `${(t / 1e9).toFixed(1).replace('.', ',')} milliards`} d’années</strong><span>après le Big Bang</span></div>
  {/if}
  <div class="texte panneau">
    {#if etat === 'intro'}
      <h1>L’Univers en accéléré</h1>
      <p class="recit">Tu as allumé quelques étoiles. Regarde ce que ça donne avec toutes les autres, pendant 13,8 milliards d’années.</p>
      <p class="petit-texte">Ici, un point représente environ {nombre(parPoint)} de vraies étoiles. On repart du Big Bang : ton tableau à toi reste gardé dans l’atelier.</p>
      <button class="bouton plein" onclick={lancer}>Lancer</button>
    {:else if choisie}
      <h2>{choisie.soleil ? 'Le Soleil' : NOMS_TYPES[typeDe(choisie.masse)]}</h2>
      <p class="petit-texte">{fmtMasse(choisie.masse)} fois la masse du Soleil, née {duree(choisie.naissance)} après le Big Bang</p>
      <p class="recit">{destin}</p><p class="petit-texte">{heritage}</p>
      <button class="bouton" onclick={fermer}>Fermer</button>
    {:else if etat === 'fini'}
      <h2>Aujourd’hui</h2>
      <ul>
        <li><i style:background="#ff8a5c"></i><b>{u.comptes.rouges.toLocaleString('fr-FR')}</b> naines rouges. Aucune n’est morte.</li>
        <li><i style:background="#ffe9c4"></i><b>{u.comptes.solaires.toLocaleString('fr-FR')}</b> étoiles proches du Soleil.</li>
        <li><i style:background="#9fc0ff"></i><b>{u.comptes.massives.toLocaleString('fr-FR')}</b> assez lourdes pour exploser. Presque tout l’oxygène vient d’elles.</li>
      </ul>
      <p class="petit-texte">Sur {u.comptes.total.toLocaleString('fr-FR')} points nés dans cette simulation.</p>
      <div class="rang"><button class="bouton plein" onclick={() => ui.aller('toi')}>Et toi ?</button><button class="bouton discret" onclick={lancer}>Revoir</button></div>
    {:else}
      {#key repere}<p class="recit apparait">{reperes[repere].texte}</p>{/key}
      <div class="rang">
        <button class="bouton" onclick={() => (etat = etat === 'pause' ? 'marche' : 'pause')}>{etat === 'pause' ? 'Reprendre' : 'Pause'}</button>
        <div class="vitesses" role="group" aria-label="Vitesse">
          {#each RYTHME.univers.vitesses as v (v)}<button aria-pressed={vitesse === v} onclick={() => (vitesse = v)}>×{v}</button>{/each}
        </div>
      </div>
      <p class="petit-texte">Touche une étoile. Un point en représente environ {nombre(parPoint)}.</p>
    {/if}
  </div>
  <div class="table"><Tableau principal compact={ui.petit} {niveau} choisir={(z) => { if (z === null) ui.tableauGrand = true; else ui.fiche = z; }} /></div>
  <div class="temps" aria-hidden="true"><i style:width="{(t / AGE_UNIVERS) * 100}%"></i></div>
</section>
{#if ui.tableauGrand}<TableauGrand {niveau} />{/if}

<style>
  .univers { height: 100dvh; position: relative; overflow: hidden; }
  .scene { position: absolute; inset: 40px 0 26vh 0; }
  .horloge { position: absolute; left: 2.4rem; top: 1.6rem; display: grid; pointer-events: none; }
  .horloge strong { font: 300 2.2rem/1.1 var(--recit); font-variant-numeric: tabular-nums; } .horloge span { color: var(--doux); }
  .texte { position: absolute; left: 2.4rem; bottom: 2.6rem; width: min(31rem, 44vw); display: grid; gap: 0.75rem; justify-items: start; text-shadow: 0 0 14px #04050a, 0 0 5px #04050a; }
  .texte .bouton { text-shadow: none; }
  h1 { font-size: clamp(2rem, 3.6vw, 2.9rem); line-height: 1.15; } h2 { font-size: 1.75rem; line-height: 1.2; }
  .recit { font-size: 1.3rem; line-height: 1.4; }
  ul { list-style: none; padding: 0; display: grid; gap: 0.4rem; } li i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 0.55rem; } li b { font-weight: 650; }
  .rang { display: flex; gap: 0.6rem; align-items: center; }
  .vitesses { display: flex; } .vitesses button { min-width: 44px; min-height: 44px; border-radius: 999px; color: var(--doux); } .vitesses [aria-pressed='true'] { color: var(--texte); background: rgb(190 200 235 / 0.14); }
  .table { position: absolute; right: 2rem; bottom: 2.6rem; width: min(40vw, 480px); }
  .temps { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgb(190 200 235 / 0.1); } .temps i { display: block; height: 100%; background: var(--chaud); }
  .apparait { animation: apparait 0.9s ease-out both; } @keyframes apparait { from { opacity: 0; transform: translateY(8px); } }
  @media (max-width: 819px) {
    .univers { display: flex; flex-direction: column; }
    .scene { position: static; flex: 1; margin-top: 74px; min-height: 180px; }
    .horloge { left: 1.1rem; top: 0.9rem; } .horloge strong { font-size: 1.5rem; }
    .texte { position: static; width: auto; padding: 0 1.1rem 0.8rem; gap: 0.55rem; min-height: 11.5rem; align-content: end; } .recit { font-size: 1.12rem; }
    .table { position: static; width: auto; padding: 0 0.6rem max(0.7rem, env(safe-area-inset-bottom)); }
  }
</style>
