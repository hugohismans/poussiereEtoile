/**
 * Vérification dans un vrai navigateur : npm run build && npm run verif
 * Demande Playwright et Chromium (npx playwright install chromium), qui ne sont pas des dépendances du site.
 * Les scénarios tournent en parallèle. Captures dans ./captures.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

let pw;
for (const base of [import.meta.url, 'file:///']) { try { pw = createRequire(base)('playwright'); break; } catch { /* essai suivant */ } }
if (!pw) { console.error('Playwright est absent : npm i --no-save playwright && npx playwright install chromium'); process.exit(2); }

const PORT = 5297, URL_ = `http://localhost:${PORT}/`;
mkdirSync('captures', { recursive: true });
const serveur = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
for (let k = 0; k < 60; k++) { try { if ((await fetch(URL_)).ok) break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const res = [];
const verifier = (nom, ok, detail = '') => { res.push(ok); console.log(`${ok ? '✓' : '✗'} ${nom}${detail ? ` (${detail})` : ''}`); };
const PRIMORDIAL = { 1: ['bb'], 2: ['bb'], 3: ['bb'] };

async function page(nom, { w = 1360, h = 820, etat, calme = false } = {}) {
  const nav = await pw.chromium.launch({ args });
  const petit = w < 820;
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, isMobile: petit, hasTouch: petit, reducedMotion: calme ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(), erreurs = [];
  p.setDefaultTimeout(45000);
  p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  p.on('pageerror', (e) => erreurs.push(e.message));
  if (etat) await p.addInitScript((e) => { localStorage['poussiere-etoile/v1'] ??= JSON.stringify(e); }, etat);
  return {
    p, nav, erreurs,
    clic: (n) => p.getByRole('button', { name: n }).first().click(),
    etape: (e) => p.waitForFunction((e) => document.querySelector('[data-etape]')?.dataset.etape === e, e, { polling: 80 }),
    cases: (etat) => p.$$eval(`#tableau [data-etat="${etat}"] b`, (bs) => bs.map((b) => b.textContent)),
    photo: (n) => p.screenshot({ path: `captures/verif-${nom}-${n}.png` }),
    attendre: (s) => p.waitForTimeout(s * 1000),
    async fin() { verifier(`${nom} : aucune erreur en console`, erreurs.length === 0, erreurs[0] ?? ''); await nav.close(); },
  };
}
const eg = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/** Du Big Bang au final, avec de vrais clics. */
async function parcoursComplet(nom, taille) {
  const s = await page(nom, taille);
  await s.p.goto(URL_); await s.attendre(1);
  for (let k = 0; k < 8; k++) { await s.clic(/Fais défiler|Continuer/); await s.attendre(1.9); }
  await s.p.getByRole('button', { name: 'À toi de jouer' }).waitFor();
  verifier('Après l’acte 1 : H, He et Li, rien d’autre', eg(await s.cases('offert'), ['H', 'He', 'Li']));
  await s.clic('À toi de jouer');

  await s.clic('Naine rouge'); await s.clic(/^Allumer/); await s.attendre(4.6);
  verifier('La naine rouge fabrique de l’hélium', eg(await s.cases('fabrique'), ['He']));
  await s.clic('Aller à la fin'); await s.etape('resultat');
  verifier('La naine rouge n’offre rien', eg(await s.cases('offert'), ['H', 'He', 'Li']));
  await s.clic(/Allumer une autre/);

  await s.clic('Soleil'); await s.clic(/^Allumer/); await s.clic('Aller à la fin'); await s.attendre(0.4);
  const faits = await s.cases('fabrique');
  await s.etape('resultat');
  verifier('Le Soleil fabrique He, C, O et n’offre que C en plus', eg(faits, ['He', 'C', 'O']) && eg(await s.cases('offert'), ['H', 'He', 'Li', 'C']), faits.join(' '));
  await s.clic(/Allumer une autre/);

  for (let k = 0; k < 2; k++) {
    await s.p.locator('input[type=range]').fill('740'); await s.clic(/^Allumer/); await s.clic('Aller à la fin');
    await s.etape('mur'); await s.clic(/Laisser le cœur/); await s.etape('explosion'); await s.etape('resultat');
    const o = await s.cases('offert');
    if (k === 0) verifier('La géante va jusqu’au fer, l’or reste éteint', ['O', 'Si', 'Ca', 'Fe'].every((x) => o.includes(x)) && !['Au', 'Pt', 'U'].some((x) => o.includes(x)), `${o.length} cases`);
    await s.clic(/Chercher l’or|Allumer une autre/);
  }
  await s.clic(/Collision de deux/); await s.etape('bilan');
  verifier('L’or s’allume après la collision', ['Au', 'Pt', 'U'].every(((o) => (x) => o.includes(x))(await s.cases('offert'))));
  await s.clic(/Retour à l’atelier/);
  await s.p.reload(); await s.attendre(1);
  verifier('La progression survit au rechargement', (await s.cases('offert')).includes('Au'));

  await s.clic(/Voir l’Univers/); await s.clic('Lancer'); await s.clic('×4');
  await s.p.waitForSelector('[data-fini]'); await s.photo('univers');
  await s.clic('Et toi'); await s.clic('Regarder'); await s.etape('explore');
  await s.p.locator('[data-corps="8"]').click();
  verifier('Le final rappelle l’étoile du joueur', (await s.p.locator('.fiche').innerText()).includes('Comme la géante que tu as allumée'));
  await s.clic('Et en tout'); await s.clic('Compter en nombre'); await s.clic('Finir');
  await s.p.getByText('Tu es de la poussière d’étoiles.').waitFor(); await s.attendre(4.5); await s.photo('chute');
  await s.clic(/Retourner à l’atelier/); await s.etape('choix');
  verifier('Du Big Bang au final, puis retour à l’atelier, sans blocage', true);
  await s.fin();
}

const SCENARIOS = {
  complet: () => parcoursComplet('complet', {}),
  completTel: () => parcoursComplet('completTel', { w: 390, h: 844 }),

  async evenements() {
    const s = await page('evenements', { etat: { collection: { ...PRIMORDIAL, 6: ['ma'], 8: ['ma'], 26: ['ma'] }, supernovaVecue: true, naissanceFaite: true, restes: { 'naine-blanche': 1, 'etoile-neutrons': 0, 'trou-noir': 0 } } });
    await s.p.goto(`${URL_}#/atelier`);
    verifier('Sans étoiles à neutrons, la collision est fermée et dit pourquoi', await s.p.getByRole('button', { name: /Collision/ }).isDisabled());
    await s.clic(/Rayons cosmiques/); await s.etape('bilan');
    verifier('Rayons cosmiques : béryllium et bore', ['Be', 'B'].every(((o) => (x) => o.includes(x))(await s.cases('offert'))));
    await s.clic(/Retour/); await s.clic(/Explosion d’une naine/); await s.etape('bilan');
    verifier('Naine blanche : nickel et manganèse, toujours pas d’or', ((o) => o.includes('Ni') && o.includes('Mn') && !o.includes('Au'))(await s.cases('offert')));
    await s.fin();
  },

  async univers() {
    const s = await page('univers', { etat: { collection: PRIMORDIAL, supernovaVecue: true } });
    await s.p.goto(`${URL_}#/univers`); await s.clic('Lancer'); await s.clic('×4');
    await s.attendre(13); await s.clic('Pause');
    const d1 = await s.p.locator('.horloge strong').innerText(); await s.attendre(1);
    verifier('La pause arrête le temps', d1 === await s.p.locator('.horloge strong').innerText(), d1);
    const b = await s.p.locator('.scene').boundingBox();
    await s.p.mouse.click(b.x + b.width / 2 + 20, b.y + b.height / 2 + 10);
    const txt = await s.p.locator('.panneau').innerText();
    verifier('Toucher une étoile montre sa masse et son destin', /fois la masse du Soleil/.test(txt) && /(brillera|éteindra|explosera|effondrera)/.test(txt)); await s.photo('fiche');
    await s.clic('Fermer'); await s.clic('Reprendre'); await s.p.waitForSelector('[data-fini]');
    const c = JSON.parse(await s.p.locator('.univers').getAttribute('data-comptes'));
    verifier('Proportions : trois quarts de rouges, moins de 10 % proches du Soleil, moins de 1 % massives',
      Math.abs(c.rouges / c.total - 0.75) < 0.04 && c.solaires / c.total < 0.1 && c.massives / c.total < 0.01, `${(100 * c.rouges / c.total).toFixed(1)} %, ${(100 * c.solaires / c.total).toFixed(1)} %, ${(100 * c.massives / c.total).toFixed(2)} %`);
    verifier('Aucune naine rouge ne meurt', c.rougesMortes === 0);
    await s.fin();
  },

  async toi() {
    const s = await page('toi', { etat: { collection: PRIMORDIAL } });
    await s.p.goto(`${URL_}#/toi`); await s.clic('Regarder'); await s.etape('explore');
    const attendu = { 8: ['Étoiles massives'], 6: ['Étoiles modestes', 'Étoiles massives'], 1: ['Big Bang'], 7: ['Étoiles modestes', 'Étoiles massives'], 20: ['Étoiles massives', 'Naines blanches'], 15: ['Étoiles massives'], 26: ['Étoiles massives', 'Naines blanches'] };
    let ok = (await s.p.locator('[data-corps]').count()) === 7;
    for (const [z, o] of Object.entries(attendu)) {
      await s.p.locator(`[data-corps="${z}"]`).click(); await s.attendre(0.25);
      const t = await s.p.locator('.origines').innerText();
      ok &&= ['Big Bang', 'Étoiles modestes', 'Étoiles massives', 'Naines blanches'].every((x) => t.includes(x) === o.includes(x));
    }
    verifier('Final : les 7 éléments ont les bonnes origines', ok);
    await s.fin();
  },

  async telephone() {
    for (const w of [390, 360]) {
      const s = await page(`tel${w}`, { w, h: w === 390 ? 844 : 640, etat: { collection: { ...PRIMORDIAL, 8: ['ma'] }, supernovaVecue: true, naissanceFaite: true, restes: { 'naine-blanche': 1, 'etoile-neutrons': 0, 'trou-noir': 0 } } });
      let large = true;
      for (const p of ['naissance', 'atelier', 'univers', 'toi', 'simplifie']) {
        await s.p.goto(`${URL_}#/${p}`); await s.attendre(1.4); await s.photo(p);
        large &&= await s.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('button, p, h1, h2, input, [data-z]')].every((e) => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= innerWidth + 0.5); }));
      }
      verifier(`${w} px : rien ne dépasse en largeur`, large);
      await s.p.goto(`${URL_}#/atelier`); await s.attendre(0.8);
      const compact = await s.p.$eval('#tableau b', (b) => parseFloat(getComputedStyle(b).fontSize));
      await s.p.locator('#tableau').click(); await s.attendre(0.7); await s.photo('tableau');
      const c = await s.p.locator('dialog [data-z="8"]').boundingBox();
      const coupees = await s.p.$$eval('dialog [data-z]', (cs) => cs.filter((c) => { const r = c.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).length);
      const d = await s.p.$eval('dialog', (x) => x.scrollWidth <= x.clientWidth);
      verifier(`${w} px : tableau lisible, agrandi au toucher, aucune case coupée`, compact >= 8 && c.width >= 32 && coupees === 0 && d, `symboles ${compact} px, puis cases de ${Math.round(c.width)} px`);
      await s.p.locator('dialog [data-z="26"]').scrollIntoViewIfNeeded(); await s.p.locator('dialog [data-z="26"]').click();
      await s.p.getByText('Dans ton sang').waitFor(); await s.attendre(0.5); await s.photo('fiche');
      await s.fin();
    }
  },

  async petits() {
    const etat = { collection: { ...PRIMORDIAL, 8: ['ma'] }, supernovaVecue: true, naissanceFaite: true, restes: { 'naine-blanche': 1, 'etoile-neutrons': 0, 'trou-noir': 0 } };
    await Promise.all([[360, 640], [1280, 600], [844, 390]].map(async ([w, h]) => {
      const s = await page(`petit${w}`, { w, h, etat: { ...etat, supernovaVecue: false } });
      const visible = (n) => s.p.getByRole('button', { name: n }).first().evaluate((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) && r.bottom <= innerHeight + 1; });
      await s.p.goto(`${URL_}#/atelier`); await s.attendre(1.4); await s.photo('choix');
      let ok = await visible(/^Allumer/);
      await s.p.locator('input[type=range]').fill('740'); await s.clic(/^Allumer/); await s.attendre(4); await s.photo('vie');
      await s.clic('Aller à la fin'); await s.etape('mur'); await s.attendre(1); await s.photo('mur');
      ok &&= await visible(/Laisser le cœur/);
      await s.clic(/Laisser/); await s.etape('resultat'); await s.attendre(1); await s.photo('resultat');
      ok &&= await visible(/Chercher l’or/);
      verifier(`${w} × ${h} : le bouton principal reste visible`, ok);
      await s.fin();
    }));
  },

  async trounoir() {
    const s = await page('trounoir', { etat: { collection: PRIMORDIAL, supernovaVecue: true, naissanceFaite: true } });
    await s.p.goto(`${URL_}#/atelier`);
    // La graine de l'étoile vient de l'horloge : on la fige sur un tirage sans explosion.
    await s.p.evaluate(() => { Date.now = () => 8; });
    await s.clic('Monstre'); await s.clic(/^Allumer/); await s.clic('Aller à la fin'); await s.clic(/Laisser/);
    await s.etape('explosion'); await s.attendre(2.5); await s.photo('fin');
    await s.etape('resultat'); await s.attendre(1.2); await s.photo('resultat');
    const texte = await s.p.locator('.resultat').innerText(), o = await s.cases('offert');
    const n = await s.p.evaluate(() => JSON.parse(localStorage['poussiere-etoile/v1']).restes['trou-noir']);
    verifier('Une étoile très lourde peut s’effondrer sans offrir son fer', texte.includes('sans explosion') && n === 1 && !o.includes('Fe') && !o.includes('O'), o.join(' '));
    await s.fin();
  },

  async calme() {
    const s = await page('calme', { calme: true, etat: { collection: PRIMORDIAL, naissanceFaite: true } });
    await s.p.goto(`${URL_}#/atelier`);
    verifier('La préférence « réduire les animations » est suivie', await s.p.evaluate(() => document.documentElement.classList.contains('calme') && window.__moteur.calme));
    // Luminosité moyenne de l'écran pendant une supernova : elle ne doit jamais bondir.
    await s.p.locator('input[type=range]').fill('740'); await s.clic(/^Allumer/); await s.clic('Aller à la fin'); await s.etape('mur'); await s.clic(/Laisser/); await s.etape('explosion');
    const mesurer = (duree) => s.p.evaluate(async (duree) => {
      const c = document.querySelector('canvas'), o = new OffscreenCanvas(48, 32), g = o.getContext('2d', { willReadFrequently: true }), v = [];
      const t0 = performance.now();
      while (performance.now() - t0 < duree) {
        await new Promise(requestAnimationFrame); g.drawImage(c, 0, 0, 48, 32);
        const d = g.getImageData(0, 0, 48, 32).data; let l = 0;
        for (let i = 0; i < d.length; i += 4) l += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        v.push([performance.now() - t0, l / 1536]);
      }
      let saut = 0;
      for (const [t, l] of v) for (const [t2, l2] of v) if (t2 > t && t2 - t < 333) saut = Math.max(saut, Math.abs(l2 - l));
      return { max: Math.max(...v.map((x) => x[1])), saut, n: v.length };
    }, duree);
    const r = await mesurer(4000);
    verifier('Supernova sans flash : aucun bond de luminosité de 10 % en un tiers de seconde', r.max > 0.004 && r.saut < 0.1, `maximum ${(100 * r.max).toFixed(1)} %, plus grand écart ${(100 * r.saut).toFixed(1)} %, ${r.n} mesures`);
    await s.p.getByRole('button', { name: 'Menu' }).click(); await s.attendre(0.4); await s.photo('menu');
    await s.clic(/Recommencer/); await s.clic(/Tout effacer/); await s.attendre(1);
    verifier('Recommencer efface la partie', await s.p.evaluate(() => Object.keys(JSON.parse(localStorage['poussiere-etoile/v1']).collection).length === 0));
    await s.fin();
  },
};

const voulus = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENARIOS);
await Promise.all(voulus.map(async (n) => { const t = Date.now(); try { await SCENARIOS[n](); } catch (e) { verifier(`${n} : interrompu`, false, e.message.split('\n')[0]); } console.log(`  ${n} : ${Math.round((Date.now() - t) / 1000)} s`); }));
try { process.kill(-serveur.pid); } catch { /* déjà arrêté */ }
console.log(`${res.filter(Boolean).length} sur ${res.length} vérifications réussies`);
process.exit(res.every(Boolean) ? 0 : 1);
