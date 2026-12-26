<script lang="ts">
  import { onMount } from 'svelte';
  import { emettre } from '../audio/sons';
  import { parZ } from '../donnees/elements';
  import { PRESETS } from '../donnees/etoiles';
  import { ORIGINES, type Origine } from '../donnees/origines';
  import { NOMS_TYPES, RECITS_EVENEMENTS, recitFin, recitPhase, type IdEvenement } from '../donnees/recits';
  import { AGE_UNIVERS } from '../donnees/univers';
  import { ui } from '../etat/interface.svelte';
  import { progression } from '../etat/progression.svelte';
  import { creerAlea } from '../modele/alea';
  import { dons, indice, manquants, origineEtoile, peutBriser, peutExploserNaine, peutFusionner } from '../modele/collection';
  import { COUCHES, dureeDeVie, instant, typeDe, vivre, type VieEtoile } from '../modele/etoile';
  import { duree, kelvins, masse as fmtMasse, proportion } from '../modele/format';
  import { fraction } from '../modele/imf';
  import { RYTHME } from '../rythme';
  import { Ciel, Eclats, Vols } from '../rendu/effets';
  import { CHOCS, dessinerCollision, dessinerNaine, dessinerRayons, dureeRayons, eclat, type Place } from '../rendu/evenements';
  import { moteur } from '../rendu/instance';
  import type { RVB } from '../rendu/moteur';
  import { borne, couleurChaleur, doux, hex, lerp, melange, tailleAffichee, vers } from '../rendu/outils';
  import Frise from '../composants/Frise.svelte';
  import Icone from '../composants/Icone.svelte';
  import Legende from '../composants/Legende.svelte';
  import Liaison from '../composants/Liaison.svelte';
  import Tableau from '../composants/Tableau.svelte';
  import TableauGrand from '../composants/TableauGrand.svelte';

  type Etape = 'choix' | 'vie' | 'mur' | 'chute' | 'silence' | 'explosion' | 'resultat' | 'evenement' | 'bilan';

  const m = moteur();
  const ciel = new Ciel(260), eclats = new Eclats(), vols = new Vols();
  const LOGMIN = Math.log(0.1), LOGMAX = Math.log(60);

  let sceneEl: HTMLElement;
  let etape = $state<Etape>('choix');
  let curseur = $state(((0 - LOGMIN) / (LOGMAX - LOGMIN)) * 1000);
  let vie = $state.raw<VieEtoile | null>(null);
  let i = $state(0), u = $state(0);
  let rapide = $state(false);
  let enFabrication = $state.raw(new Set<number>());
  let evenement = $state<IdEvenement>('fusion');
  let evtApres = $state(false);
  let choc = $state(0), chocCasse = $state(false);
  let premiereSupernova = $state(false);
  let etiquettes = $state.raw<{ nom: string; x: number; y: number; px: number; py: number; feu: boolean }[]>([]);

  const preset = $derived(PRESETS.find((p) => Math.abs(Math.log(p.masse / masseBrute)) < 0.02));
  const masseBrute = $derived(Math.exp(LOGMIN + (curseur / 1000) * (LOGMAX - LOGMIN)));
  const masse = $derived(preset?.masse ?? Number(masseBrute.toPrecision(2)));
  const nomEtoile = (x: number) => PRESETS.find((p) => p.masse === x)?.nom ?? NOMS_TYPES[typeDe(x)];
  const famille = $derived.by(() => {
    const f = PRESETS.find((p) => masse >= p.famille.min && masse < p.famille.max)?.famille;
    if (f) return f;
    return masse < 0.8 ? { nom: 'étoiles un peu plus petites que le Soleil', min: 0.5, max: 0.8 } : { nom: 'étoiles un peu plus lourdes que le Soleil', min: 1.1, max: 2 };
  });
  const etat = $derived(vie ? instant(vie, i, u) : null);
  const phase = $derived(vie?.phases[i]);
  const recit = $derived(vie && phase ? recitPhase(vie, phase.id) : null);
  /** Dans une étoile massive, l'âge ne bouge plus : c'est le temps restant qui raconte. */
  const compteARebours = $derived(!!vie?.massive && i >= 2);
  const atomeCourant = $derived(phase ? { H: 1, rouge: 4, He: 4, agb: 12, nebuleuse: 12, extinction: 12, C: 12, Ne: 20, O: 16, Si: 28, fer: 56 }[phase.id] : 1);
  const niveau = (z: number, o: Origine) => (progression.s.collection[z]?.includes(o) ? 1 : 0);
  const gardes = $derived(vie ? vie.fabriques.filter((z) => !vie!.offerts.some((d) => d.z === z)) : []);
  const cache = $derived(etape === 'chute' || etape === 'silence');

  // --- déroulé -------------------------------------------------------------
  let te = 0;            // temps passé dans l'étape en cours
  let allumage = 0;      // 0 : boule de gaz, 1 : étoile
  let rAff = 0, forceAff = 0;
  let nuageForce = 0, donne = false;
  let aGagner: Origine = 'mo';
  let graineEtoile = 1;
  const couches = [1, 0, 0, 0, 0, 0, 0];

  const passer = (e: Etape) => { etape = e; te = 0; };
  const partie = progression.partie;
  const gagner = (z: number) => { if (partie !== progression.partie) return; progression.gagner([z], aGagner); emettre('atome-arrive', { z }); };

  function allumer() {
    graineEtoile = Date.now() % 100000;
    vie = vivre(masse, creerAlea(graineEtoile));
    i = 0; u = 0; donne = false; nuageForce = 0; premiereSupernova = false;
    enFabrication = new Set();
    m.nuage.visible = false; eclats.arreter();
    passer('vie'); emettre('allumage', { masse });
  }
  function fabriquer() {
    if (phase?.fabrique.length) enFabrication = new Set([...enFabrication, ...phase.fabrique]);
  }
  function offrirTout(place: Place, dispersion: number) {
    if (!vie || donne) return;
    donne = true;
    aGagner = origineEtoile(vie);
    const zs = vie.offerts.map((d) => d.z);
    progression.etoileFinie(vie);
    vols.lancer(place.x, place.y, dispersion, zs, hex(ORIGINES[aGagner].couleur), gagner);
  }
  function etapeSuivante() {
    if (!vie) return;
    fabriquer();
    if (vie.massive && vie.phases[i].id === 'Si') { i = vie.phases.length - 1; u = 1; passer('mur'); return; }
    if (i === vie.phases.length - 1) {
      if (!donne) { donne = true; progression.etoileFinie(vie); }
      finir(); return;
    }
    i++; u = 0; emettre('etape', { masse: vie.masse });
  }
  function finir() { enFabrication = new Set(); rapide = false; passer('resultat'); }
  /** Saute à la fin de la vie, sans sauter ce qu'elle a fabriqué. */
  function abreger() {
    if (!vie) return;
    enFabrication = new Set(vie.fabriques);
    if (vie.massive) { i = vie.phases.length - 1; u = 1; passer('mur'); }
    else { i = vie.phases.findIndex((p) => p.id === (vie!.fin === 'extinction' ? 'extinction' : 'nebuleuse')); u = 0; }
  }
  function tomber() { passer('chute'); }
  function nouvelle() {
    vols.livrer(); vie = null; i = 0; u = 0; allumage = 0; nuageForce = 0;
    m.nuage.visible = false; m.etoile.visible = true; eclats.arreter(); enFabrication = new Set(); passer('choix');
  }
  function lancerEvenement(e: IdEvenement) {
    vols.livrer(); evenement = e; evtApres = false; donne = false; vie = null; choc = 0; chocCasse = false;
    m.etoile.visible = false; m.nuage.visible = false; eclats.arreter(); passer('evenement');
    emettre(e === 'fusion' ? 'collision' : e === 'naine' ? 'naine-blanche' : 'rayon');
  }
  function finEvenement(o: Origine, p: Place) {
    if (donne) return;
    donne = true; evtApres = true; aGagner = o;
    if (o === 'ns') progression.consommer('etoile-neutrons', 2);
    if (o === 'nb') progression.consommer('naine-blanche', 1);
    vols.lancer(p.x, p.y, p.r * 0.7, dons(o), hex(ORIGINES[o].couleur), gagner);
  }

  // --- dessin --------------------------------------------------------------
  const PLANETAIRE = { a: [0.2, 0.75, 0.66] as RVB, b: [0.85, 0.33, 0.36] as RVB, d: [0.4, 0.55, 1] as RVB };
  const RESTE_SN = { a: [1, 0.42, 0.24] as RVB, b: [0.36, 0.42, 0.95] as RVB, d: [1, 0.84, 0.62] as RVB };

  function place(): Place {
    const r = sceneEl.getBoundingClientRect();
    return { x: r.left + r.width * (ui.petit ? 0.4 : 0.46), y: r.top + r.height * 0.5, r: Math.min(r.width * (ui.petit ? 0.33 : 0.36), r.height * 0.43) };
  }

  let pAff: Place | null = null;
  function tick(dt: number) {
    const calme = progression.calme, cible = place();
    // La scène change de taille avec les textes : l'étoile glisse, elle ne saute pas.
    pAff = pAff ? { x: vers(pAff.x, cible.x, 3, dt), y: vers(pAff.y, cible.y, 3, dt), r: vers(pAff.r, cible.r, 3, dt) } : cible;
    const p = pAff;
    te += dt;
    ciel.dessiner(m, etape === 'silence' ? 0 : etape === 'chute' ? 1 - doux(0, 1, te) : 0.8);
    if (etape === 'evenement' || etape === 'bilan') tickEvenement(dt, p, calme);
    else tickEtoile(dt, p, calme);
    vols.dessiner(m, dt);
  }

  function tickEtoile(dt: number, p: Place, calme: boolean) {
    const e = m.etoile;
    if (etape === 'vie' && vie) {
      const ph = vie.phases[i];
      const d = vie.phases.length === 2 && ph.id === 'H' ? RYTHME.phaseLongueRouge : RYTHME.phases[ph.id];
      u = Math.min(1, u + (dt / d) * (rapide ? RYTHME.accelere : 1));
      if (u > 0.4 && ph.fabrique.some((z) => !enFabrication.has(z))) fabriquer();
      if (ph.id === 'nebuleuse' && u > 0.3) offrirTout(p, p.r * 0.8);
      if (u >= 1) etapeSuivante();
    }
    if (etape === 'mur' && progression.s.etoiles.some((x) => x.fin.startsWith('supernova')) && te > RYTHME.mur.attente) tomber();
    if (etape === 'chute' && te > RYTHME.mur.chute) { passer('silence'); ui.silence = true; emettre('silence'); }
    if (etape === 'silence' && te > RYTHME.mur.silence) { ui.silence = false; premiereSupernova = !progression.s.supernovaVecue && vie!.fin !== 'effondrement'; passer('explosion'); emettre('explosion'); }

    allumage = vers(allumage, etape === 'choix' ? 0 : 1, etape === 'choix' ? 5 : 1.6, dt);
    const apres = etape === 'explosion' || etape === 'silence' || (etape === 'resultat' && !!vie?.massive);
    const inst = vie ? instant(vie, i, u) : instant(vivre(masse, () => 1), 0, 0);
    const rCible = tailleAffichee(inst.R) * p.r;
    rAff = rAff ? vers(rAff, rCible, 3.2, dt) : rCible;
    const naine = !!vie && !vie.massive && inst.R < 0.4 && vie.fin === 'nebuleuse';
    e.visible = !apres; e.x = p.x; e.y = p.y; e.r = Math.max(rAff, 3); e.graine = 2;
    e.contraste = borne(1.3 - inst.T / 11000, 0.16, 1);
    const chaude = couleurChaleur(inst.T);
    e.couleur = melange(melange([0.5, 0.2, 0.12], chaude, 0.35), chaude, allumage);
    e.lum = (0.42 + 0.13 * borne(Math.log10(inst.L), -2.4, 6)) * lerp(0.35, 1, allumage) * (naine ? 1.6 : 1);
    e.turb = Math.max(doux(1, 2.7, Math.log10(inst.R)) * 0.9, 0.55 * (1 - allumage));
    const pale = vie?.fin === 'extinction' && vie.phases[i].id === 'extinction' ? lerp(1, 0.35, u) : 1;
    forceAff = vers(forceAff, lerp(0.5, 1, allumage) * pale, 4, dt);
    e.force = forceAff; e.fusion = etape === 'mur' ? 0.18 : vie && phase?.combustible === null ? 0.45 : 1;
    const coupeVoulue = vie && phase?.id !== 'nebuleuse' && !naine && (etape === 'vie' || etape === 'mur' || etape === 'chute') && allumage > 0.6 ? 1 : 0;
    e.coupe = vers(e.coupe, coupeVoulue, 2.2, dt);
    for (let k = 0; k < 7; k++) couches[k] = vers(couches[k], inst.coupe[k], 5, dt);
    e.couches = couches;

    if (etape === 'chute') {
      // Le cœur tombe, les couches suivent, la lumière s'en va.
      const c = doux(0, RYTHME.mur.chute * 0.8, te);
      e.couches = couches.map((x, k) => (k === 0 ? 1 : x * (1 - c * (0.4 + 0.08 * k))));
      e.force = lerp(1, 0.0, doux(0.35, 1, te / RYTHME.mur.chute)); e.fusion = 0;
    }
    if (etape === 'silence') m.point(p.x, p.y, 7, [0.6, 0.72, 1], 0.22 * doux(0.4, 1.4, te));
    if (vie?.massive && (etape === 'explosion' || etape === 'resultat')) tickExplosion(dt, p, calme);
    else if (vie && !vie.massive && (phase?.id === 'nebuleuse' || donne) && vie.fin === 'nebuleuse') {
      nuageForce = vers(nuageForce, etape === 'resultat' ? 0.42 : phase?.id === 'nebuleuse' ? 0.95 * doux(0.05, 0.6, u) : 0.62, 1.4, dt);
      const g = phase?.id === 'nebuleuse' ? u : 1;
      Object.assign(m.nuage, { visible: true, x: p.x, y: p.y, r: p.r * lerp(0.55, 1.02, 1 - (1 - g) ** 2) * (1 + 0.012 * te * (g === 1 ? 1 : 0) / (1 + 0.1 * te)), force: nuageForce, forme: 1, graine: 3 + vie.masse, age: m.t * 0.05, ...PLANETAIRE });
      if (naine) { m.point(p.x, p.y, 34, [0.75, 0.86, 1], 0.7); m.point(p.x, p.y, 11, [1, 1, 1], 1); }
    }
    etiqueter(p, e.r, e.coupe > 0.85 && (etape === 'vie' || etape === 'mur'));
  }

  function tickExplosion(dt: number, p: Place, calme: boolean) {
    const v = vie!, M = RYTHME.mur, total = M.montee + M.dispersion;
    const s = etape === 'explosion' ? te : total + te;
    const sourd = v.fin === 'effondrement';
    const f = eclat(s, M.montee, total, calme) * (sourd ? 0.16 : 1);
    const x = borne(s / total);
    const R = p.r * lerp(0.06, sourd ? 0.8 : 1.28, 1 - Math.pow(1 - x, 2.8));
    Object.assign(m.nuage, { visible: true, x: p.x, y: p.y, r: R, force: Math.max(f * 2.3, (sourd ? 0.1 : 0.5) * doux(1, 3, s)), forme: 0, graine: 6 + (graineEtoile % 7), age: s * 0.12, ...RESTE_SN });
    if (!sourd) {
      if (eclats.t < 0) eclats.lancer(1500, [[1, 0.5, 0.31], [1, 0.72, 0.45], [0.6, 0.66, 1], [1, 0.9, 0.75]], graineEtoile);
      eclats.dessiner(m, p.x, p.y, p.r * 1.75, dt, 0.8 * doux(0, 0.7, s) * (1 - 0.72 * doux(0.5, 1.1, s / total)));
      m.point(p.x, p.y, p.r * 2.1, [1, 0.8, 0.6], f * 0.95 * (1 - 0.6 * x));
      m.point(p.x, p.y, Math.min(1000, p.r * 0.4 + s * p.r * 0.42), [1, 0.82, 0.66], 0.5 * doux(0, 0.6, s) * (1 - doux(0.25, 0.7, x)), 1);
    }
    if (v.reste === 'etoile-neutrons') { m.point(p.x, p.y, 40, [0.6, 0.75, 1], 0.5 * doux(2, 5, s)); m.point(p.x, p.y, 9, [1, 1, 1], doux(2, 5, s)); }
    else m.point(p.x, p.y, 46, [1, 0.72, 0.45], 0.55 * doux(2, 5, s), 1);
    if (s > M.montee + 0.7) offrirTout(p, R);
    if (etape === 'explosion' && s > total && !vols.actifs) finir();
  }

  function tickEvenement(dt: number, p: Place, calme: boolean) {
    const t = etape === 'bilan' ? 1e3 : te;
    if (evenement === 'rayons') {
      if (etape === 'bilan') return;
      const r = dessinerRayons(m, te, p);
      if (choc !== r.choc) choc = r.choc;
      if (chocCasse !== r.casse) chocCasse = r.casse;
      if (te > dureeRayons() - RYTHME.rayons.eclat + 1.2) finEvenement('rc', { ...p, r: p.r * 0.3 });
      if (te > dureeRayons() && !vols.actifs) passer('bilan');
      return;
    }
    const T = evenement === 'fusion' ? RYTHME.collision : RYTHME.naine, fin = T.approche + T.montee + T.dispersion;
    (evenement === 'fusion' ? dessinerCollision : dessinerNaine)(m, Math.min(t, fin + 40), dt, p, eclats, calme);
    if (te > T.approche + T.montee + 0.5 || etape === 'bilan') finEvenement(evenement === 'fusion' ? 'ns' : 'nb', p);
    if (etape === 'evenement' && te > fin && !vols.actifs) passer('bilan');
  }

  const NOMS_COUCHES = COUCHES.map((z) => parZ(z).nom.toLowerCase());
  const ORDRE_COUCHES = [0, 1, 2, 3, 4, 5, 6];
  function etiqueter(p: Place, R: number, visible: boolean) {
    if (!visible) { if (etiquettes.length) etiquettes = []; return; }
    const la = ORDRE_COUCHES.filter((k) => couches[k] > 0.06);
    const o = sceneEl.getBoundingClientRect();
    const Rl = Math.max(R, la.length * 13);
    etiquettes = la.map((k, j) => {
      const dedans = la[j + 1] !== undefined ? couches[la[j + 1]] : 0;
      const rm = ((couches[k] + dedans) / 2) * R;
      const f = la.length === 1 ? 0.5 : j / (la.length - 1), a = lerp(-0.86, 0.7, f);
      const cx = p.x - o.left, cy = p.y - o.top;
      const feu = etape === 'vie' && phase?.combustible === COUCHES[k];
      return { nom: NOMS_COUCHES[k], feu, px: cx + Math.cos(a) * rm, py: cy + Math.sin(a) * rm, x: cx + Math.max(R, 60) + 16, y: cy + lerp(-0.82, 0.82, f) * Rl };
    });
  }

  onMount(() => {
    m.vider(); if (!progression.s.collection[1]) progression.bigBang();
    m.etoile.visible = true; m.tick = tick;
    return () => { vols.livrer(); m.vider(); ui.silence = false; };
  });

  const liste = (zs: number[]) => zs.map((z) => parZ(z).symbole);
  const cles = (zs: number[]) => {
    const tri = [...zs].sort((a, b) => a - b);
    return tri.length > 12 ? { vus: liste(tri.filter((z) => [2, 6, 7, 8, 11, 12, 14, 20, 26, 38, 56, 82].includes(z))), autres: tri.length } : { vus: liste(tri), autres: 0 };
  };
  const evts = $derived([
    { id: 'fusion' as const, o: 'ns' as const, pret: peutFusionner(progression.atelier), faut: `Il faut 2 étoiles à neutrons, tu en as ${progression.s.restes['etoile-neutrons']}` },
    { id: 'naine' as const, o: 'nb' as const, pret: peutExploserNaine(progression.atelier), faut: 'Il faut une naine blanche' },
    { id: 'rayons' as const, o: 'rc' as const, pret: peutBriser(progression.atelier), faut: 'Il faut du carbone ou de l’oxygène à briser' },
  ]);
</script>

<section class={['atelier', { cache }]} data-etape={etape} data-phase={phase?.id ?? ''}>
  <div class="gauche">
    <div class="scene" bind:this={sceneEl}>
      {#if etiquettes.length}
        <svg class="traits" aria-hidden="true">
          {#each etiquettes as l (l.nom)}<path d="M{l.px} {l.py}L{l.x - 5} {l.y}" /><circle cx={l.px} cy={l.py} r="2" />{/each}
        </svg>
        {#each etiquettes as l (l.nom)}<span class={['etiquette', { feu: l.feu }]} style:left="{l.x}px" style:top="{l.y}px">{l.nom}</span>{/each}
      {/if}
      {#if vie && etat && etape === 'vie'}
        <div class="horloge">
          <strong>{compteARebours ? duree(etat.resteAVivre) : duree(etat.age)}</strong>
          <span>{compteARebours ? 'avant la fin' : 'd’âge'}</span>
          {#if !vie.massive && etat.age > AGE_UNIVERS && vie.fin === 'extinction'}<em>plus vieux que l’Univers</em>{/if}
        </div>
      {/if}
      {#if etape === 'evenement' && evenement === 'rayons'}
        <p class="choc recit">{chocCasse ? CHOCS[choc].eclat : CHOCS[choc].cible}</p>
      {/if}
    </div>

    <div class="commandes">
      {#if etape === 'choix'}
        <div class="choix">
          <p class="nom"><b class="recit">{nomEtoile(masse)}</b><span>{fmtMasse(masse)} fois le Soleil</span></p>
          <input type="range" min="0" max="1000" bind:value={curseur} aria-label="Masse de l’étoile" aria-valuetext="{fmtMasse(masse)} fois la masse du Soleil" />
          <div class="presets">
            {#each PRESETS as p (p.id)}
              <button class={{ actif: preset?.id === p.id }} onclick={() => (curseur = ((Math.log(p.masse) - LOGMIN) / (LOGMAX - LOGMIN)) * 1000)}>{p.nom}</button>
            {/each}
          </div>
          <p class="petit-texte infos">Vivra environ {duree(dureeDeVie(masse), 1)}. Dans l’Univers, {proportion(fraction(famille.min, famille.max))} : les {famille.nom}.</p>
          <button class="bouton plein" onclick={allumer}>Allumer l’étoile</button>
          {#if progression.s.supernovaVecue}
            <div class="evts">
              {#each evts as e (e.id)}
                <button class="evt" disabled={!e.pret} onclick={() => lancerEvenement(e.id)}>
                  <span style:color={ORIGINES[e.o].couleur}><Icone o={e.o} taille={20} /></span>
                  <span>{RECITS_EVENEMENTS[e.id].bouton}{#if !e.pret}<small>{e.faut}</small>{:else if manquants(progression.s.collection, e.o).length === 0}<small>Déjà vécu, tu peux recommencer</small>{/if}</span>
                </button>
              {/each}
            </div>
            <button class="bouton discret suite" onclick={() => ui.aller('univers')}>Voir l’Univers entier faire pareil →</button>
          {/if}
        </div>
      {:else if etape === 'vie' && vie && phase && recit && etat}
        <div class="vie">
          {#key i}<div class="apparait"><h2>{recit.titre}</h2><p class="recit">{recit.texte}</p></div>{/key}
          <Frise {vie} {i} {u} />
          <div class="rang">
            <span class="petit-texte">{nomEtoile(vie.masse)}, {kelvins(etat.T)} en surface</span>
            <button class="bouton discret" aria-pressed={rapide} onclick={() => (rapide = !rapide)}>{rapide ? 'Ralentir' : 'Accélérer'}</button>
            <button class="bouton discret" onclick={abreger}>Aller à la fin</button>
          </div>
        </div>
      {:else if etape === 'mur'}
        <div class="mur apparait">
          <h2>Le mur du fer</h2>
          <p class="recit">Jusqu’ici, chaque fusion libérait de l’énergie. Avec le fer, c’est fini : aller plus loin en coûte.</p>
          <Liaison a={56} />
          <p class="recit">L’étoile n’a plus rien pour résister à sa propre gravité.</p>
          <button class="bouton plein" onclick={tomber}>Laisser le cœur s’effondrer</button>
        </div>
      {:else if etape === 'chute'}
        <p class="recit centre">Son cœur tombe, en moins d’une seconde.</p>
      {:else if etape === 'explosion' && vie}
        <p class="recit centre apparait lent">{vie.fin === 'effondrement' ? 'Pas d’explosion, cette fois. L’étoile s’efface.' : 'Tout ce qu’elle a fabriqué part dans l’espace.'}</p>
      {:else if etape === 'resultat' && vie}
        {const fin = $derived(recitFin(vie))}
        {const don = $derived(cles(vie.offerts.map((d) => d.z)))}
        <div class="resultat apparait">
          <h2>{fin.titre}</h2>
          <p class="recit">{fin.texte}</p>
          <dl>
            <div><dt>Offert à l’Univers</dt><dd>{#if don.vus.length}{#each don.vus as s (s)}<b class="don">{s}</b>{/each}{#if don.autres}<span> et d’autres, {don.autres} en tout</span>{/if}{:else}presque rien{/if}</dd></div>
            {#if gardes.length}<div><dt>Fabriqué, mais gardé</dt><dd>{#each cles(gardes).vus as s (s)}<b class="garde">{s}</b>{/each}</dd></div>{/if}
          </dl>
          {#if premiereSupernova}<p class="recit cle">Regarde le tableau. Des cases restent éteintes, dont l’or : aucune étoile ne le fabrique seule.</p>{/if}
          <button class="bouton plein" onclick={nouvelle}>{premiereSupernova ? 'Chercher l’or' : 'Allumer une autre étoile'}</button>
        </div>
      {:else if etape === 'evenement' || etape === 'bilan'}
        {const r = $derived(RECITS_EVENEMENTS[evenement])}
        <div class="resultat">
          <h2>{r.titre}</h2>
          {#key evtApres}<p class="recit apparait">{evtApres ? r.apres : r.avant}</p>{/key}
          {#if etape === 'bilan'}<button class="bouton plein apparait" onclick={nouvelle}>Retour à l’atelier</button>{/if}
        </div>
      {/if}
    </div>
  </div>

  <aside class="droite">
    <Tableau principal compact={ui.petit} {niveau} {enFabrication} choisir={(z) => { if (z === null) ui.tableauGrand = true; else ui.fiche = z; }} />
    <div class="sous">
      <p class="indice">{etape === 'vie' || etape === 'mur' || cache || etape === 'explosion' ? 'Une case qui pulse : fabriqué dans l’étoile. Une case allumée : offert à l’Univers.' : indice(progression.atelier)}</p>
      {#if !ui.petit}
        <button class="bouton discret" onclick={() => (ui.tableauGrand = true)}>Agrandir</button>
      {/if}
    </div>
    {#if !ui.petit}
      {#if vie && (etape === 'vie' || etape === 'resultat')}
        <div class="energie"><p class="petit-texte">L’énergie que la fusion peut libérer</p><Liaison petit a={vie.massive || i < 3 ? atomeCourant : 12} /></div>
      {:else}
        <Legende />
      {/if}
    {/if}
  </aside>
</section>
{#if ui.tableauGrand}<TableauGrand {niveau} {enFabrication} />{/if}

<style>
  .atelier { height: 100dvh; display: grid; grid-template-columns: minmax(0, 1fr) minmax(400px, 43vw); overflow: hidden; }
  .gauche { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
  .scene { flex: 1; position: relative; min-height: 0; margin-top: 56px; }
  .commandes { padding: 0 2rem 1.6rem 2.4rem; max-width: 640px; width: 100%; margin: 0 auto; min-height: 236px; max-height: 58dvh; overflow-y: auto; scrollbar-width: thin; }
  .droite { padding: max(72px, 15dvh) 2rem 1.5rem 1rem; display: flex; flex-direction: column; gap: 1rem; overflow-y: auto; max-width: 720px; transition: opacity 1s; }
  .cache .droite { opacity: 0; transition-duration: 0.6s; pointer-events: none; }
  .sous { display: flex; gap: 1rem; justify-content: space-between; align-items: flex-start; }
  .indice { color: var(--chaud); font: 400 1.05rem/1.4 var(--recit); min-height: 2.9em; }
  .energie { max-width: 460px; }
  h2 { font-size: 1.75rem; line-height: 1.2; margin-bottom: 0.3rem; }
  .recit { font-size: 1.15rem; line-height: 1.45; }

  .traits { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
  .traits path { stroke: rgb(236 232 223 / 0.4); fill: none; } .traits circle { fill: #fff; }
  .etiquette { position: absolute; transform: translateY(-50%); font-size: 0.85rem; line-height: 1; color: var(--texte); white-space: nowrap; text-shadow: 0 0 6px #04050a, 0 0 3px #04050a; }
  .feu { color: var(--chaud); font-weight: 650; }
  .horloge { position: absolute; left: 2.4rem; top: 0; display: grid; }
  .horloge strong { font: 300 1.7rem/1.1 var(--recit); font-variant-numeric: tabular-nums; } .horloge span { color: var(--doux); font-size: 0.85rem; } .horloge em { color: var(--chaud); font-size: 0.85rem; font-style: normal; }
  .choc { position: absolute; bottom: 4%; left: 46%; transform: translateX(-50%); font-size: 1.6rem; }

  .presets { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .presets button { min-height: 38px; padding: 0.3rem 0.85rem; border-radius: 999px; border: 1px solid var(--trait); font-size: 0.9rem; color: var(--doux); }
  /* Sur un petit écran, le bouton principal reste toujours sous le doigt. */
  .commandes .plein { position: sticky; bottom: 0; z-index: 1; }
  @media (max-width: 819px), (max-height: 500px) {
    .commandes .bouton.plein { justify-self: stretch; bottom: 4px; box-shadow: 0 0 10px 10px #04050a; }
    .presets { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.3rem; } .presets button { min-height: 44px; padding: 0.2rem; font-size: 0.8rem; line-height: 1.15; border-radius: 12px; }
  }
  .choix { display: grid; gap: 0.75rem; }
  .nom { display: flex; align-items: baseline; gap: 0.8rem; flex-wrap: wrap; } .nom b { font-size: 1.75rem; font-weight: 300; line-height: 1.2; } .nom span { color: var(--doux); }
  .infos { min-height: 2.8em; }
  input[type='range'] { appearance: none; width: 100%; height: 44px; background: none; cursor: pointer; touch-action: pan-y; }
  input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, #c2411c, #f08a3c 25%, #ffd9a0 38%, #fff4e4 50%, #cfdcff 70%, #8fb0ff); }
  input::-moz-range-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, #c2411c, #f08a3c 25%, #ffd9a0 38%, #fff4e4 50%, #cfdcff 70%, #8fb0ff); }
  input::-webkit-slider-thumb { appearance: none; width: 26px; height: 26px; margin-top: -10px; border-radius: 50%; background: #fff; border: 4px solid #04050a; box-shadow: 0 0 0 1.5px #fff, 0 0 18px rgb(255 220 180 / 0.6); }
  input::-moz-range-thumb { width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 4px solid #04050a; box-shadow: 0 0 0 1.5px #fff; }
  .presets button:hover { color: var(--texte); } .presets .actif { color: var(--texte); border-color: var(--chaud); }
  .evts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
  .evt { display: flex; gap: 0.55rem; align-items: flex-start; text-align: left; padding: 0.65rem 0.7rem; border-radius: 12px; border: 1px solid var(--trait); font-size: 0.88rem; line-height: 1.3; background: var(--voile); }
  .evt:hover:not(:disabled) { border-color: var(--chaud); } .evt:disabled { color: var(--doux); border-style: dashed; }
  .evt small { display: block; color: var(--doux); font-size: 0.78rem; margin-top: 0.15rem; }
  .suite { justify-self: start; padding-left: 0; }

  .vie { display: grid; gap: 1rem; } .vie .apparait { min-height: 6.2em; }
  .rang { display: flex; align-items: center; gap: 0.3rem; flex-wrap: wrap; } .rang .petit-texte { flex: 1; min-width: 12rem; }
  .mur { display: grid; gap: 0.7rem; } .mur :global(figure) { max-width: 480px; } .mur .bouton, .resultat .bouton { justify-self: start; }
  .centre { text-align: center; font-size: 1.35rem; }
  .resultat { display: grid; gap: 0.75rem; } .resultat h2 { margin: 0; }
  dl { display: grid; gap: 0.5rem; } dt { font-size: 0.85rem; color: var(--doux); } dd { margin: 0; display: flex; flex-wrap: wrap; gap: 0.3rem; align-items: center; }
  dd b { font-weight: 600; font-size: 0.85rem; min-width: 32px; padding: 0.2rem 0.4rem; text-align: center; border-radius: 5px; }
  .don { background: rgb(255 207 154 / 0.2); box-shadow: inset 0 0 0 1px rgb(255 207 154 / 0.5); } .garde { border: 1px dashed var(--doux); color: var(--doux); }
  dd span { color: var(--doux); font-size: 0.9rem; }
  .cle { color: var(--chaud); }
  .apparait { animation: apparait 0.9s ease-out both; } .lent { animation-duration: 2.5s; animation-delay: 1.5s; }
  @keyframes apparait { from { opacity: 0; transform: translateY(8px); } }

  @media (max-width: 819px) {
    .atelier { display: flex; flex-direction: column; }
    .gauche { flex: 1; }
    .scene { min-height: 170px; margin-top: 50px; }
    .commandes { padding: 0 1.1rem 0.5rem; min-height: 0; max-height: 56dvh; }
    .droite { padding: 0.4rem 0.6rem max(0.6rem, env(safe-area-inset-bottom)); flex: none; gap: 0.3rem; max-width: none; justify-content: flex-start; overflow: visible; }
    .droite :global(.tableau) { order: 2; }
    .indice { font-size: 0.95rem; line-height: 1.3; min-height: 0; padding-inline: 0.5rem; }
    h2 { font-size: 1.4rem; } .recit { font-size: 1.05rem; line-height: 1.35; } .nom b { font-size: 1.4rem; }
    .choix { gap: 0.4rem; } .infos { font-size: 0.82rem; min-height: 2.6em; }
    .evts { gap: 0.35rem; } .evt { flex-direction: column; gap: 0.25rem; padding: 0.5rem 0.55rem; font-size: 0.8rem; line-height: 1.22; } .evt small { font-size: 0.72rem; }
    .suite { min-height: 40px; }
    .horloge { left: 1.1rem; } .horloge strong { font-size: 1.35rem; }
    .vie { gap: 0.6rem; } .vie .apparait { min-height: 5.6em; }
    .rang .petit-texte { min-width: 100%; display: none; }
    .rang { justify-content: flex-end; } .mur, .resultat { gap: 0.5rem; }
    .choc { left: 40%; font-size: 1.3rem; bottom: 0; }
  }
  @media (max-width: 819px) and (max-height: 720px) { .scene { min-height: 96px; margin-top: 40px; } }
</style>
