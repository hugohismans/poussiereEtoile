<script lang="ts">
  import { onMount } from 'svelte';
  import { emettre } from '../audio/sons';
  import { CORPS, PART_ETOILES_MASSE, PART_HYDROGENE_ATOMES } from '../donnees/corps';
  import { parZ } from '../donnees/elements';
  import { ORDRE, ORIGINES, type Origine } from '../donnees/origines';
  import { RAPPELS } from '../donnees/recits';
  import { ui } from '../etat/interface.svelte';
  import { progression } from '../etat/progression.svelte';
  import { RYTHME } from '../rythme';
  import { centreCase, Ciel } from '../rendu/effets';
  import { moteur } from '../rendu/instance';
  import type { RVB } from '../rendu/moteur';
  import { borne, doux, flotte, hex, melange, vers } from '../rendu/outils';
  import { creerSilhouette } from '../rendu/silhouette';
  import Icone from '../composants/Icone.svelte';
  import Tableau from '../composants/Tableau.svelte';
  import TableauGrand from '../composants/TableauGrand.svelte';

  type Etape = 'question' | 'rassemble' | 'explore' | 'total' | 'fin';
  const m = moteur(), ciel = new Ciel(200, 5);
  const grains = creerSilhouette(ui.petit ? RYTHME.corps.pointsMobile : RYTHME.corps.points);
  let sceneEl: HTMLElement;
  let etape = $state<Etape>('question');
  let choisi = $state<number | null>(null);
  let vue = $state<'masse' | 'atomes'>('masse');

  const corps = $derived(CORPS.find((c) => c.z === choisi));
  const accent = $derived(etape === 'question' ? null : new Set(choisi ? [choisi] : CORPS.map((c) => c.z)));
  const niveau = (z: number, o: Origine) => (o === 'hu' || !z ? 0 : 1);
  /** « Comme la géante que tu as allumée » : seulement si c'est vrai. */
  const rappel = $derived.by(() => {
    if (!corps) return '';
    const noms: string[] = [];
    for (const r of corps.rappels) {
      const e = progression.s.etoiles.findLast((x) => (r.presets as string[]).includes(x.type) && x.fin !== 'effondrement');
      if (e) noms.push(`${RAPPELS[e.type]} que tu as allumée`.replace('le monstre que tu as allumée', 'le monstre que tu as allumé'));
      if (r.origine === 'nb' && progression.s.collection[26]?.includes('nb')) noms.push('la naine blanche que tu as fait exploser');
    }
    return noms.length ? `Comme ${noms.join(', ou ')}.` : '';
  });

  let t = 0, tr = 0;
  const luminosite: Record<number, number> = {};
  const PALE: RVB = [0.72, 0.76, 0.9], ETOILES: RVB = [1, 0.62, 0.4], BB = hex(ORIGINES.bb.couleur);
  let teinte = 0, atomes = 0, rAff: { x: number; y: number; h: number } | null = null;

  function tick(dt: number) {
    t += dt; if (etape !== 'question') tr += dt;
    ciel.dessiner(m, 0.55);
    const b = sceneEl.getBoundingClientRect();
    const but = { x: b.left + b.width / 2, y: b.top + b.height * 0.02, h: Math.min(b.height * 0.96, b.width * 2.1) };
    rAff = rAff ? { x: vers(rAff.x, but.x, 3, dt), y: vers(rAff.y, but.y, 3, dt), h: vers(rAff.h, but.h, 3, dt) } : but;
    const { x: cx, y: cy, h: H } = rAff;
    const an = Math.sin(m.t * 0.22) * 0.42, ca = Math.cos(an), sa = Math.sin(an);
    const D = RYTHME.corps.rassemblement;
    teinte = vers(teinte, etape === 'total' ? 1 : 0, 2, dt);
    atomes = vers(atomes, vue === 'atomes' ? 1 : 0, 2, dt);
    for (const c of CORPS) luminosite[c.z] = vers(luminosite[c.z] ?? 1, etape !== 'explore' || choisi === null || choisi === c.z ? 1 : 0.1, 4, dt);
    const depart = new Map(CORPS.map((c) => [c.z, etape === 'rassemble' ? centreCase(c.z) : null]));
    const naissance = doux(0.3, 3.2, t);
    const echelle = borne(H / 620, 0.62, 1.25);
    for (const g of grains) {
      const x = cx + (g.x * ca + g.z * sa) * H + flotte(g.g, m.t * 0.8) * 1.1, y = cy + g.y * H + flotte(g.g + 3, m.t * 0.7) * 1.1;
      const retard = g.k * (D - 2.2), u = borne((tr - retard) / 2.1);
      const arrive = tr <= 0 ? 0 : u;
      const os = g.el === 20 || g.el === 15 || g.el === 26;
      let c = melange(PALE, g.couleur, doux(0.8, 1, arrive));
      if (teinte > 0.01) c = melange(c, melange(g.el === 1 ? BB : ETOILES, g.k < PART_HYDROGENE_ATOMES / 100 ? BB : ETOILES, atomes), teinte);
      const l = luminosite[g.el], vif = choisi === g.el && etape === 'explore' ? 1.5 : 1;
      const base = (0.24 + 0.5 * g.bord) * (0.8 + 0.2 * Math.sin(m.t * 1.3 + g.g * 5));
      const a = arrive < 1 ? (os ? 0.05 : 0.42) * base : base * (os ? 1.25 : 1);
      if (y / m.hauteur < naissance * 1.4) m.point(x, y, g.s * 2 * echelle * (vif > 1 ? 1.35 : 1), c, Math.min(1, a * l * vif * naissance));
      const d = depart.get(g.el);
      if (d && u > 0 && u < 1 && (g.g * 10) % 1 < 0.55) {
        const k = doux(0, 1, u), i = 1 - k, mx = (d.x + x) / 2, my = Math.min(d.y, y) - 90 - 80 * Math.sin(g.g * 9);
        m.point(i * i * d.x + 2 * i * k * mx + k * k * x, i * i * d.y + 2 * i * k * my + k * k * y, 5.5, g.couleur, 0.85 * Math.sin(Math.PI * u) ** 0.5);
      }
    }
    if (etape === 'rassemble' && tr > D + 0.4) etape = 'explore';
  }

  onMount(() => { m.vider(); m.tick = tick; return () => m.vider(); });
  const barre = $derived(vue === 'masse' ? PART_ETOILES_MASSE : 100 - PART_HYDROGENE_ATOMES);
</script>

<section class={['toi', etape]} data-etape={etape}>
  <div class="scene" bind:this={sceneEl}></div>
  <div class="cote">
    <div class={['table', { eteinte: etape === 'question' || etape === 'total' || etape === 'fin' }]}>
      <Tableau principal compact={ui.petit} {niveau} {accent} choisir={(z) => { if (z === null) ui.tableauGrand = true; else if (etape === 'explore' && CORPS.some((c) => c.z === z)) choisi = z; else ui.fiche = z; }} />
    </div>
    <div class="texte">
      {#if etape === 'question'}
        <h1>Et toi, tu es fait de quoi ?</h1>
        <button class="bouton plein" onclick={() => { etape = 'rassemble'; tr = 0; emettre('corps'); }}>Regarder</button>
      {:else if etape === 'rassemble'}
        <p class="recit">Sept éléments font presque tout ton corps.</p>
      {:else if etape === 'explore'}
        <div class="puces" role="group" aria-label="Éléments de ton corps">
          {#each CORPS as c (c.z)}
            <button data-corps={c.z} aria-pressed={choisi === c.z} style:--c={ORIGINES[ORDRE.filter((o) => parZ(c.z).parts[o]).sort((a, b) => parZ(c.z).parts[b]! - parZ(c.z).parts[a]!)[0]].couleur}
              onclick={() => (choisi = choisi === c.z ? null : c.z)}><b>{parZ(c.z).symbole}</b><small>{c.masseTexte.replace('moins de ', '< ')}</small></button>
          {/each}
        </div>
        <div class="fiche">
          {#if corps}
            {#key corps.z}<div class="apparait">
              <h2>{parZ(corps.z).nom}<span>{corps.masseTexte} de ta masse</span></h2>
              <p class="ou">{corps.ou}.</p>
              <p class="recit">{corps.histoire} {#if rappel}<em>{rappel}</em>{/if}</p>
              <p class="origines">{#each ORDRE.filter((o) => parZ(corps.z).parts[o]) as o (o)}<span style:color={ORIGINES[o].couleur}><Icone {o} /></span>{ORIGINES[o].court}{/each}</p>
            </div>{/key}
          {:else}<p class="recit apparait">Touche un élément pour voir où il est, et d’où il vient.</p>{/if}
        </div>
        <button class={['bouton', { plein: choisi !== null }]} onclick={() => { choisi = null; vue = 'masse'; etape = 'total'; }}>Et en tout ?</button>
      {:else if etape === 'total'}
        <div class="bascule" role="group" aria-label="Façon de compter">
          <button aria-pressed={vue === 'masse'} onclick={() => (vue = 'masse')}>En masse</button>
          <button aria-pressed={vue === 'atomes'} onclick={() => (vue = 'atomes')}>En nombre d’atomes</button>
        </div>
        <div class="barre" role="img" aria-label="{barre} % viennent des étoiles, {100 - barre} % du Big Bang">
          <i class="motif motif-ma" style:width="{barre}%" style:--c="#ff9e66"></i><i class="motif" style:--c={ORIGINES.bb.couleur}></i>
        </div>
        <p class="legende"><span>{barre} % des étoiles</span><span>{100 - barre} % du Big Bang</span></p>
        {#key vue}<p class="recit apparait grand">{vue === 'masse'
          ? `Environ ${PART_ETOILES_MASSE} % de ta masse vient des étoiles. Le reste, ton hydrogène, date du Big Bang.`
          : `En nombre d’atomes, c’est l’inverse. Ton hydrogène est majoritaire : environ ${PART_HYDROGENE_ATOMES} atomes sur 100 ont 13,8 milliards d’années.`}</p>{/key}
        <button class="bouton plein" onclick={() => { if (vue === 'masse') vue = 'atomes'; else etape = 'fin'; }}>{vue === 'masse' ? 'Compter en nombre d’atomes' : 'Finir'}</button>
      {:else}
        <p class="recit apparait grand">Le fer de ton sang, le calcium de tes os, l’oxygène que tu respires : des étoiles les ont faits, puis donnés.</p>
        <h1 class="apparait chute">Tu es de la poussière d’étoiles.</h1>
        <div class="rang apparait chute">
          <button class="bouton plein" onclick={() => ui.aller('atelier')}>Retourner à l’atelier</button>
          <button class="bouton discret" onclick={() => ui.aller('simplifie')}>Ce qui est simplifié</button>
        </div>
      {/if}
    </div>
  </div>
</section>
{#if ui.tableauGrand}<TableauGrand {niveau} />{/if}

<style>
  .toi { height: 100dvh; display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(400px, 1fr); overflow: hidden; }
  .scene { margin: 5vh 0; min-height: 0; }
  .cote { display: flex; flex-direction: column; justify-content: center; gap: 1.8rem; padding: 60px 4rem 2rem 0; max-width: 700px; min-height: 0; overflow-y: auto; scrollbar-width: none; }
  .table { transition: opacity 1.6s; padding: 8px; } .eteinte { opacity: 0.38; }
  .texte { display: grid; gap: 1.1rem; align-content: start; justify-items: start; min-height: 21rem; }
  h1 { font-size: clamp(2rem, 3.6vw, 3rem); line-height: 1.15; }
  h2 { font-size: 1.7rem; line-height: 1.2; } h2 span { font: 400 1rem var(--net); color: var(--doux); margin-left: 0.8rem; }
  .recit { font-size: 1.2rem; line-height: 1.45; } .grand { font-size: 1.45rem; max-width: 30em; }
  .ou { color: var(--doux); margin-bottom: 0.5rem; }
  em { font-style: italic; color: var(--chaud); }
  .puces { display: flex; gap: 0.45rem; width: 100%; }
  .puces button { flex: 1; max-width: 84px; min-height: 58px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 12%, transparent); padding: 0.3rem 0.1rem; line-height: 1.2; transition: background 0.3s; }
  .puces button:hover { background: color-mix(in srgb, var(--c) 26%, transparent); }
  .puces button[aria-pressed='true'] { background: color-mix(in srgb, var(--c) 45%, transparent); border-color: var(--c); }
  .puces b { display: block; font-size: 1.15rem; font-weight: 600; } .puces small { font-size: 0.72rem; white-space: nowrap; }
  .fiche { min-height: 10.5rem; }
  .origines { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; font-size: 0.875rem; color: var(--doux); margin-top: 0.7rem; } .origines span { display: flex; } .origines span:not(:first-child) { margin-left: 0.7rem; }
  .bascule { display: flex; border: 1px solid var(--trait); border-radius: 999px; padding: 3px; }
  .bascule button { min-height: 40px; padding: 0 1.1rem; border-radius: 999px; color: var(--doux); } .bascule [aria-pressed='true'] { background: rgb(190 200 235 / 0.16); color: var(--texte); }
  .barre { display: flex; width: 100%; height: 22px; border-radius: 6px; overflow: hidden; gap: 2px; } .barre i:first-child { transition: width 1.4s cubic-bezier(0.3, 0, 0.2, 1); } .barre i:last-child { flex: 1; }
  .legende { display: flex; justify-content: space-between; width: 100%; font-size: 0.9rem; color: var(--doux); margin-top: -0.7rem; font-variant-numeric: tabular-nums; }
  .rang { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .apparait { animation: apparait 0.9s ease-out both; } .chute { animation-duration: 2s; animation-delay: 2.2s; } .rang.chute { animation-delay: 3.8s; }
  @keyframes apparait { from { opacity: 0; transform: translateY(8px); } }
  @media (max-width: 819px) {
    .toi { display: flex; flex-direction: column; }
    .scene { flex: 1; margin: 46px 0 4px; min-height: 200px; }
    .cote { padding: 0 1.1rem max(0.6rem, env(safe-area-inset-bottom)); gap: 0.6rem; flex: none; flex-direction: column-reverse; max-width: none; overflow: visible; }
    .table { margin-inline: -0.6rem; padding: 0; } .fin .table { display: none; }
    .texte { min-height: 0; gap: 0.65rem; }
    .puces { gap: 0.25rem; } .puces button { min-height: 50px; } .puces small { font-size: 0.66rem; letter-spacing: -0.02em; }
    .fiche { min-height: 11rem; } h2 { font-size: 1.35rem; } h2 span { font-size: 0.875rem; } .recit { font-size: 1.05rem; line-height: 1.38; } .grand { font-size: 1.2rem; }
    h1 { font-size: 1.9rem; }
  }
</style>
