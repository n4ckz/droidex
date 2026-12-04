/* Tests d'acceptation DOM du tracker Droidex (jsdom) */
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const SITE = path.join(__dirname, '..', 'site');
const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
/* sync.js est inclus SANS config.js : PB_URL indéfini → initSync() se coupe
   net, mais syncStatesEqual/normalizeParsedState deviennent testables */
const bundle = ['version.js', 'i18n.js', 'data.js', 'app.js', 'sync.js']
  .map(f => fs.readFileSync(path.join(SITE, f), 'utf8')).join('\n;\n');

/* Dimensions du jeu DÉRIVÉES de data.js, jamais figées : chaque palier ou
   niveau ajouté par un patch (Stellar, Kyber…) ne doit pas casser le cron.
   TIER_N = variantes par droïde, TOTAL = compteur unifié du Droidex du jeu. */
const GAME = (() => {
  const ctx = {};
  require('vm').runInNewContext(fs.readFileSync(path.join(SITE, 'data.js'), 'utf8') +
    ';this.DROIDS = DROIDS; this.REBIRTHS = REBIRTHS;', ctx);
  const std = ctx.DROIDS.filter(d => !d.iconic);
  const TIER_N = std[0].inc.length;
  return { TIER_N, TOTAL: std.length * TIER_N + (ctx.DROIDS.length - std.length),
           MAX_RB: Object.keys(ctx.REBIRTHS[1]).length, DROIDS: ctx.DROIDS };
})();
const { TIER_N, TOTAL, MAX_RB } = GAME;
const counter = n => String(n).padStart(3, '0') + '/' + TOTAL;
const zeros = k => Array(k).fill(0);

let failures = 0;
function assert(cond, msg) {
  if (cond) console.log('  ✓ ' + msg);
  else { failures++; console.log('  ✗ ÉCHEC : ' + msg); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Fixture CCU : forme réelle de l'Ecosystem API Epic (dernier bucket en cours = null) */
const CCU_FIXTURE = { peakCCU: [
  { value: 27431, timestamp: '2026-07-20T00:00:00.000Z' },
  { value: 12505, timestamp: '2026-07-21T07:40:00.000Z' },
  { value: null,  timestamp: '2026-07-21T07:50:00.000Z' }
] };

function boot(localStorageSeed, lang, navLang, fetchImpl, url) {
  const errors = [];
  const dom = new JSDOM(html, { url: url || 'http://localhost/', runScripts: 'outside-only' });
  const { window } = dom;
  window.confirm = () => true;
  /* aucun appel réseau réel dans les tests : stub de fetch (API CCU d'Epic) */
  window.fetch = fetchImpl || (url => String(url).includes('api.fortnite.com')
    ? Promise.resolve({ ok: true, json: () => Promise.resolve(CCU_FIXTURE) })
    : Promise.reject(new Error('réseau interdit dans les tests : ' + url)));
  if (navLang) Object.defineProperty(window.navigator, 'language', { get: () => navLang });
  if (localStorageSeed) window.localStorage.setItem('droidex-tracker-v1', localStorageSeed);
  if (lang) window.localStorage.setItem('droidex-lang', lang);
  try {
    // les <script> classiques partagent la portée lexicale globale ; on simule en concaténant
    window.eval(bundle +
      '\n;window.__test = { getState: () => state, applyParsedState, persistState, renderAll, setLang, syncStatesEqual, syncNewerSide, syncStashReplaced, syncLogin, setPb: p => { pb = p; } };');
  } catch (e) {
    errors.push(e.stack || e.message);
  }
  return { window, errors };
}
const findCard = (w, name) =>
  [...w.document.querySelectorAll('.droid')].find(c => c.querySelector('.droid-name').textContent === name);
const setTarget = (w, rb) => {
  const sel = w.document.getElementById('rbSelect');
  sel.value = String(rb);
  sel.dispatchEvent(new w.Event('change', { bubbles: true }));
};

(async () => {
  /* ---- 1. Démarrage vierge ---- */
  console.log('\n[1] Démarrage vierge');
  {
    const { window: w, errors } = boot();
    assert(errors.length === 0, 'aucune erreur JS au chargement' + (errors.length ? ' — ' + errors[0] : ''));
    const cards = w.document.querySelectorAll('.droid');
    assert(cards.length === 92, '92 droïdes rendus (obtenu : ' + cards.length + ')');
    assert(w.document.getElementById('rbSelect').value === '1', 'renaissance par défaut = 1');
    const label = w.document.getElementById('progressLabel').textContent;
    assert(label === counter(0), 'progression "' + counter(0) + '" (obtenu : "' + label + '")');
    const segs = w.document.getElementById('progressSegs');
    assert(segs && segs.children.length === 10, '10 segments de progression rendus');
    assert([...segs.children].every(s => !s.classList.contains('on')), 'aucun segment allumé à vide');
    // badge "prêt" : état vierge, cible RB1 → 0 / 3
    const badge = w.document.getElementById('readyBadge');
    assert(badge && badge.textContent === '0 / 3 ready', 'badge prêt "0 / 3 ready" (obtenu : "' + (badge && badge.textContent) + '")');
    assert(!badge.classList.contains('all'), 'badge prêt non-pulsant à vide');
    assert(!w.document.getElementById('exportBtn').closest('[hidden]'), 'export accessible même sans sync (barre non cachée)');
    assert(w.document.getElementById('loginBtn').hidden === true, 'bouton login caché par défaut (géré par sync.js)');
  }

  /* ---- 2. Persistance localStorage ---- */
  console.log('\n[2] Persistance localStorage (critère 2)');
  let savedJson;
  {
    const { window: w } = boot();
    findCard(w, 'Strike-Orb').querySelector('.tier[data-t="2"]').click();      // 0 → 1 possédé
    findCard(w, 'Strike-Orb').querySelector('.tier[data-t="2"]').click();      // 1 → 2 en base
    await sleep(600);  // debounce de sauvegarde (400 ms)
    savedJson = w.localStorage.getItem('droidex-tracker-v1');
    const parsed = JSON.parse(savedJson);
    assert(parsed && parsed.owned.strikeorb && parsed.owned.strikeorb[2] === 2,
      'localStorage : strikeorb Diamant = 2 (en base)');
    assert(w.document.getElementById('saveState').textContent === 'Saved ● local',
      'message "Saved ● local" affiché');
  }
  {
    // "rechargement" : nouveau DOM, même localStorage
    const { window: w } = boot(savedJson);
    const dia = findCard(w, 'Strike-Orb').querySelector('.tier[data-t="2"]');
    assert(dia.classList.contains('on') && dia.classList.contains('base'),
      'après rechargement : Strike-Orb Diamant restauré en base');
  }

  /* ---- 3. Export / import (critère 3) ---- */
  console.log('\n[3] Export / import JSON');
  {
    // l'export sérialise `state` ; on simule l'import du même contenu dans un navigateur vierge
    const { window: w } = boot();
    // importStateFile utilise FileReader ; on teste la voie applyParsedState + persist via eval
    const t = w.__test;
    const ok = t.applyParsedState(JSON.parse(savedJson));
    t.persistState(); t.renderAll();
    assert(ok, 'import du JSON exporté sans erreur');
    const dia = findCard(w, 'Strike-Orb').querySelector('.tier[data-t="2"]');
    assert(dia.classList.contains('base'), 'état restauré à l\'identique après import');
    const rewritten = JSON.parse(w.localStorage.getItem('droidex-tracker-v1'));
    assert(w.__test.syncStatesEqual(rewritten, JSON.parse(savedJson)),
      'localStorage réécrit après import (contenu identique, savedAt ré-horodaté)');
  }

  /* ---- 4. Scénario badges (critère 4) : Strike-Orb reqs [[10,1]] ---- */
  console.log('\n[4] Badges de renaissance (critère 4)');
  {
    const { window: w } = boot(savedJson);   // Strike-Orb Diamant en base, cible 9
    setTarget(w, 10);
    let badge = findCard(w, 'Strike-Orb').querySelector('.req-badge');
    assert(badge.textContent === '✓ RB10·GLD', 'cible 10 : badge "✓ RB10·GLD" (obtenu : "' + badge.textContent + '")');
    assert(badge.classList.contains('ready') && !badge.classList.contains('done'),
      'cible 10 : badge vert (ready), non barré');
    // panneau : Strike-Orb doit apparaître ✓ en base
    const req = [...w.document.querySelectorAll('.rb-req')].find(r => r.textContent.includes('Strike-Orb'));
    assert(req && req.classList.contains('met') && req.querySelector('.status').textContent === '✓',
      'panneau RB10 : Strike-Orb "✓ … en base"');

    setTarget(w, 11);
    badge = findCard(w, 'Strike-Orb').querySelector('.req-badge');
    assert(badge.classList.contains('done'), 'cible 11 : badge barré (done)');
    assert(!findCard(w, 'Strike-Orb').querySelector('.keep-tag'), 'cible 11 : plus de tag "À garder"');
  }

  /* ---- 5. Variante supérieure valide l'exigence inférieure + états ⚠/✗ ---- */
  console.log('\n[5] Règle variante supérieure + états du panneau');
  {
    const seed = JSON.stringify({ owned: { r6: [0, 0, 1, 0, 0] }, inBase: {}, targetRB: 9 }); // R6 Diamant possédé (pas en base), req [[9,1]]
    const { window: w } = boot(seed);
    const badge = findCard(w, 'R6').querySelector('.req-badge');
    assert(badge.textContent === '⚠ RB9·GLD' && badge.classList.contains('warn'),
      'R6 Diamant possédé : "⚠ RB9·GLD" (Diamond valide Gold, pas en base)');
    const req = [...w.document.querySelectorAll('.rb-req')].find(r => r.textContent.includes('R6'));
    assert(req.querySelector('.status').textContent === '⚠', 'panneau : R6 en ⚠ (possédé, pas en base)');
    const reqTrak = [...w.document.querySelectorAll('.rb-req')].find(r => r.textContent.includes('TRAK-R'));
    assert(reqTrak.querySelector('.status').textContent === '✗', 'panneau : TRAK-R en ✗ (pas possédé)');
  }

  /* ---- 6. Migration ancien format (booléens + inBase global) ---- */
  console.log('\n[6] Migration ancien format');
  {
    const seed = JSON.stringify({ owned: { r6: [true, true, false, false, false], bb8: true }, inBase: { r6: true, bb8: true }, targetRB: 9 });
    const { window: w } = boot(seed);
    const s = JSON.parse(JSON.stringify(w.__test.getState()));
    assert(JSON.stringify(s.owned.r6) === JSON.stringify([1, 2, ...zeros(TIER_N - 2)]), 'r6 [true,true,…] + inBase → [1,2,0…] paddé à ' + TIER_N + ' variantes (obtenu : ' + JSON.stringify(s.owned.r6) + ')');
    assert(s.inBase.r6 === undefined, 'inBase.r6 supprimé après promotion');
    assert(s.owned.bb8 === true && s.inBase.bb8 === true, 'iconique bb8 inchangé (owned + inBase conservés)');
  }

  /* ---- 7. Iconiques ---- */
  console.log('\n[7] Iconiques');
  {
    const { window: w } = boot();
    findCard(w, 'BB-8').querySelector('.iconic-own').click();
    let card = findCard(w, 'BB-8');
    assert(card.querySelector('.iconic-own').classList.contains('on'), 'toggle possédé OK');
    card.querySelector('.base-toggle').click();
    card = findCard(w, 'BB-8');
    assert(card.querySelector('.base-toggle').classList.contains('on'), 'toggle en base OK');
    const label = w.document.getElementById('progressLabel').textContent;
    assert(label === counter(1), 'progression ' + counter(1) + ' (obtenu : "' + label + '")');
  }

  /* ---- 8. Filtres et recherche ---- */
  console.log('\n[8] Filtres et recherche');
  {
    const { window: w } = boot(savedJson);
    const search = w.document.getElementById('search');
    search.value = 'strike';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert(w.document.querySelectorAll('.droid').length === 1, 'recherche "strike" → 1 résultat');
    search.value = '';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    [...w.document.querySelectorAll('.chip')].find(c => c.dataset.filter === 'base').click();
    const cards = [...w.document.querySelectorAll('.droid')];
    assert(cards.length === 1 && cards[0].querySelector('.droid-name').textContent === 'Strike-Orb',
      'filtre "En base" → uniquement Strike-Orb');
  }

  /* ---- 9. Réinitialisation ---- */
  console.log('\n[9] Réinitialisation');
  {
    const { window: w } = boot(savedJson);
    w.document.getElementById('resetBtn').click();
    const parsed = JSON.parse(w.localStorage.getItem('droidex-tracker-v1'));
    assert(Object.keys(parsed.owned).length === 0 && parsed.targetRB === 1, 'reset : état vide persisté immédiatement');
  }

  /* ---- 10. i18n : anglais par défaut, bascule en français ---- */
  console.log('\n[10] i18n');
  {
    const { window: w } = boot(savedJson);
    assert(w.document.documentElement.lang === 'en', 'langue par défaut : en');
    assert(w.document.querySelector('h1').textContent === "Droidex — Droidsmith's Registry", 'titre anglais par défaut');
    w.__test.setLang('fr');
    assert(w.document.documentElement.lang === 'fr', 'bascule : lang=fr');
    assert(w.document.querySelector('h1').textContent === 'Droidex — Registre du droïdesmith', 'titre français après bascule');
    w.__test.getState().targetRB = 10; w.__test.renderAll();
    const badge = findCard(w, 'Strike-Orb').querySelector('.req-badge');
    assert(badge.textContent === '✓ RB10·GLD', 'badge en français : "✓ RB10·GLD" (obtenu : "' + badge.textContent + '")');
    assert(w.localStorage.getItem('droidex-lang') === 'fr', 'choix de langue persisté');
    // nouveau chargement : le français est conservé
    const w2 = boot(savedJson).window;
    w2.localStorage.setItem('droidex-lang', 'fr');
    const { window: w3 } = boot(savedJson, 'fr');
    assert(w3.document.documentElement.lang === 'fr', 'langue restaurée au rechargement');
    // détection navigateur à la première visite (aucun choix enregistré)
    const { window: w4 } = boot(null, null, 'fr-FR');
    assert(w4.document.documentElement.lang === 'fr', 'navigateur fr-FR sans choix → français présélectionné');
    const { window: w5 } = boot(null, null, 'de-DE');
    assert(w5.document.documentElement.lang === 'en', 'navigateur de-DE sans choix → anglais');
    // le choix explicite prime sur la détection
    const { window: w6 } = boot(null, 'en', 'fr-FR');
    assert(w6.document.documentElement.lang === 'en', 'choix enregistré "en" prime sur navigateur fr-FR');
  }

  /* ---- 11. Cycles de renaissance et données étendues ---- */
  console.log('\n[11] Cycles et ' + MAX_RB + ' niveaux de renaissance');
  {
    const { window: w } = boot(savedJson);
    assert(MAX_RB >= 40 && w.document.getElementById('rbSelect').options.length === MAX_RB, 'sélecteur RB : ' + MAX_RB + ' niveaux (≥ 40 depuis la MàJ Kyber)');
    setTarget(w, 30);
    assert(w.document.getElementById('rbCreditsBig').textContent.includes('100T'), 'crédits RB30 : 100T');
    setTarget(w, 35);
    assert(w.document.getElementById('rbCreditsBig').textContent.includes('778T'), 'crédits RB35 : 778T');
    assert(w.document.getElementById('cycleSelect').options.length === 5, 'sélecteur cycle : 5 cycles');
    // RB24 cycle 1 : BESKAR BB9, BESKAR CYCLO-GRAV, BASE MO-TRAK · 9T
    const sel = w.document.getElementById('rbSelect');
    sel.value = '24'; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    const reqNames = [...w.document.querySelectorAll('.rb-req')].map(r => r.textContent);
    assert(reqNames.some(x => x.includes('MO-TRAK')), 'panneau RB24 : MO-TRAK requis');
    assert(w.document.getElementById('rbCreditsBig').textContent.includes('9T'), 'crédits RB24 : 9T');
    // bascule cycle 2 : RB1 = ID10, Mouse, Gonk
    sel.value = '1'; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    const cyc = w.document.getElementById('cycleSelect');
    cyc.value = '2'; cyc.dispatchEvent(new w.Event('change', { bubbles: true }));
    const names2 = [...w.document.querySelectorAll('.rb-req')].map(r => r.textContent).join(' ');
    assert(names2.includes('ID10') && names2.includes('Gonk'), 'cycle 2 RB1 : exigences différentes (ID10, Gonk)');
    await sleep(600);
    assert(JSON.parse(w.localStorage.getItem('droidex-tracker-v1')).targetCycle === 2, 'targetCycle persisté');
  }

  /* ---- 12. Migration CB-23 -> Iconique ---- */
  console.log('\n[12] Migration CB-23');
  {
    const seed = JSON.stringify({ owned: { cb23: [1, 0, 2, 0, 0] }, inBase: {}, targetRB: 1 });
    const { window: w } = boot(seed);
    const st = w.__test.getState();
    assert(st.owned.cb23 === true, 'cb23 variantes -> possédé (true)');
    assert(st.inBase.cb23 === true, 'cb23 variante en base -> inBase true');
    const card = findCard(w, 'CB-23');
    assert(card.querySelector('.iconic-own').classList.contains('on'), 'carte CB-23 : iconique possédé');
  }

  /* ---- 13. Flawless ✨ et wishlist ★ ---- */
  console.log('\n[13] Flawless et wishlist');
  {
    const { window: w } = boot();
    findCard(w, 'R6').querySelector('.icon-btn:not(.flaw)').click();     // wishlist
    let card = findCard(w, 'R6');
    assert(card.querySelector('.icon-btn').classList.contains('on-wish'), 'toggle wishlist actif');
    card.querySelector('.icon-btn.flaw').click();                        // flawless
    card = findCard(w, 'R6');
    assert(card.querySelector('.icon-btn.flaw').classList.contains('on-flaw'), 'toggle flawless actif');
    await sleep(600);
    const st = JSON.parse(w.localStorage.getItem('droidex-tracker-v1'));
    assert(st.wish.r6 === true && st.flawless.r6 === true, 'wish + flawless persistés');
    [...w.document.querySelectorAll('.chip')].find(c => c.dataset.filter === 'wish').click();
    assert(w.document.querySelectorAll('.droid').length === 1, 'filtre Wishlist → 1 résultat');
  }

  /* ---- 14. Valeurs et bonus de collection ---- */
  console.log('\n[14] Valeurs, tri et bonus de collection');
  {
    const { window: w } = boot(savedJson);   // strikeorb dia en base
    const vline = findCard(w, 'Strike-Orb').querySelector('.value-line');
    assert(vline && vline.textContent.includes('540/s') && vline.textContent.includes('18.4K/s'),
      'ligne de valeur Strike-Orb : 540/s → 18.4K/s (obtenu : "' + (vline ? vline.textContent : 'absente') + '")');
    assert(w.document.getElementById('collectionBonus').textContent.includes('+1%'),
      'bonus de collection : 1 droïde distinct → +1%');
    const sort = w.document.getElementById('sortSelect');
    sort.value = 'income'; sort.dispatchEvent(new w.Event('change', { bubbles: true }));
    const first = w.document.querySelector('.droid .droid-name').textContent;
    const best = Math.max(...GAME.DROIDS.filter(d => d.inc).map(d => d.inc[4] || 0));
    const tops = GAME.DROIDS.filter(d => d.inc && d.inc[4] === best).map(d => d.n);
    assert(tops.includes(first), 'tri par revenu : un droïde au meilleur revenu Beskar en tête (' + tops.join('/') + ', obtenu : ' + first + ')');
    const ver = w.document.getElementById('appVersion').textContent;
    assert(/^DROIDEX V\d+\.\d+\.\d+$/.test(ver), 'version affichée dans le footer (obtenu : "' + ver + '")');
  }

  /* ---- 15. Super-renaissance ---- */
  console.log('\n[15] Super-renaissance');
  {
    const seed = JSON.stringify({
      owned: { strikeorb: [1, 2, 2, 0, 0, 2], mouse: [2, 0, 0, 0, 0], bb8: true },
      inBase: { bb8: true },
      flawless: { mouse: true },
      wish: { r2: true },
      targetRB: 12,
      targetCycle: 1
    });
    const { window: w } = boot(seed);
    w.document.getElementById('superRebirthBtn').click();
    const st = w.__test.getState();
    const soAfter = JSON.stringify([1, 1, 1, 0, 0, 1, ...zeros(TIER_N - 6)]);
    assert(JSON.stringify(st.owned.strikeorb) === soAfter, 'variantes en base → possédé, Galactique compris (Strike-Orb)');
    assert(JSON.stringify(st.owned.mouse) === JSON.stringify([1, ...zeros(TIER_N - 1)]), 'variantes en base → possédé (Mouse, paddée à ' + TIER_N + ')');
    assert(st.owned.bb8 === true, 'iconique : possédé (Droidex) conservé');
    assert(!st.inBase.bb8, 'iconique : plus en base');
    assert(st.flawless.mouse === true, 'flawless conservé');
    assert(st.wish.r2 === true, 'wishlist conservée');
    assert(st.targetRB === 1 && w.document.getElementById('rbSelect').value === '1', 'renaissance visée revenue à 1');
    assert(st.targetCycle === 2 && w.document.getElementById('cycleSelect').value === '2', 'cycle visé passé à 2');
    const saved = JSON.parse(w.localStorage.getItem('droidex-tracker-v1'));
    assert(saved && saved.targetCycle === 2 && JSON.stringify(saved.owned.strikeorb) === soAfter, 'transition persistée dans localStorage');
    const cyc = w.document.getElementById('cycleSelect');
    cyc.value = '5';
    cyc.dispatchEvent(new w.Event('change', { bubbles: true }));
    w.document.getElementById('superRebirthBtn').click();
    assert(w.__test.getState().targetCycle === 1, 'cycle 5 boucle vers 1');
    const btn = w.document.getElementById('superRebirthBtn');
    assert(btn.textContent === 'SUPER RB', 'libellé EN du bouton (obtenu : "' + btn.textContent + '")');
  }

  /* ---- 16. Badge « prêt » du panneau RB : 3/3 en base ---- */
  console.log('\n[16] Badge « prêt » du panneau RB');
  {
    const seed = JSON.stringify({ owned: { cb: [2, 0, 0, 0, 0], pit: [2, 0, 0, 0, 0], drk1: [2, 0, 0, 0, 0] }, targetRB: 1, targetCycle: 1 });
    const { window: w } = boot(seed);
    const badge2 = w.document.getElementById('readyBadge');
    assert(badge2.textContent === '✓ Rebirth ready', 'badge "✓ Rebirth ready" quand 3/3');
    assert(badge2.classList.contains('all'), 'badge pulsant quand 3/3');
  }

  /* ---- 17. Filtres à compteurs ---- */
  console.log('\n[17] Filtres à compteurs');
  {
    const { window: w } = boot();
    const side = w.document.getElementById('filtersSide');
    const chips = w.document.getElementById('filtersChips');
    assert(side && side.querySelectorAll('.chip').length === 9, '9 filtres dans la sidebar');
    assert(chips && chips.querySelectorAll('.chip').length === 9, '9 chips mobiles');
    const all = side.querySelector('[data-filter="all"] .chip-count');
    assert(all && all.textContent === '92', 'compteur TOUS = 92 (obtenu : ' + (all && all.textContent) + ')');
    const worker = side.querySelector('[data-filter="Worker"] .chip-count');
    const astro = side.querySelector('[data-filter="Astromech"] .chip-count');
    const battle = side.querySelector('[data-filter="Battle"] .chip-count');
    const proto = side.querySelector('[data-filter="Protocol"] .chip-count');
    assert(parseInt(worker.textContent,10)+parseInt(astro.textContent,10)+parseInt(battle.textContent,10)+parseInt(proto.textContent,10) === 92,
      'compteurs par classe (4 classes) sommant à 92');
    assert(proto && proto.textContent === '5', 'filtre Protocol = 5 (SA-5, LOM, PZ, TDA + C-3PO ; obtenu : ' + (proto && proto.textContent) + ')');
    // clic sur un filtre côté sidebar → filtre actif des deux côtés
    side.querySelector('[data-filter="Worker"]').click();
    assert(side.querySelector('[data-filter="Worker"]').classList.contains('active'), 'filtre actif sidebar');
    assert(chips.querySelector('[data-filter="Worker"]').classList.contains('active'), 'filtre actif chips');
  }

  /* ---- 18. Icônes de carte (type + crédits) ---- */
  console.log('\n[18] Icônes de carte');
  {
    const { window: w } = boot();
    // icône de classe sur la carte
    const gonk = findCard(w, 'Gonk');
    assert(gonk && gonk.querySelector('.type-ico.t-worker'), 'icône de classe Worker sur Gonk');
    // ligne valeur avec icône crédits
    assert(gonk.querySelector('.value-line .ico-cred'), 'icône crédits dans la ligne de valeur');
  }

  /* ---- 19. Pages SEO générées ---- */
  console.log('\n[19] Pages SEO générées');
  {
    const read = f => fs.readFileSync(path.join(SITE, f), 'utf8');
    const vl = read('value-list/index.html');
    assert(vl.includes('Strike-Orb') && vl.includes('Beskar'), 'value list : droïdes + libellés longs');
    assert((vl.match(/<tr>/g) || []).length >= 60, 'value list : ≥ 60 lignes de tableau');
    assert(vl.includes('<th>Galactic</th>'), 'value list : colonne Galactic');
    assert(vl.includes('<th>Stellar</th>'), 'value list : colonne Stellar');
    // maillage interne éditorial (v1.16.4) : liens descriptifs dans le contenu
    assert(vl.includes('seo-see-also') && vl.includes('rebirth requirements for all ' + MAX_RB + ' levels and 5 cycles'),
      'value list : bloc « pour aller plus loin » avec ancres descriptives');
    // un tableau de revenus ET un tableau de coûts par rareté (5 raretés
    // standard ; les Iconiques ne s'achètent pas, donc pas de tableau de coûts)
    assert((vl.match(/Income per variant/g) || []).length === 6, 'value list : 6 tableaux de revenus');
    assert((vl.match(/Cost per variant/g) || []).length === 5, 'value list : 5 tableaux de coûts (hors Iconiques)');
    assert(!vl.includes('<th>Beskar cost</th>') && !vl.includes('<th>Galactic cost</th>'),
      'value list : plus de colonne de coût unique');
    // Gonk : 4/s en Basic et 96/s en Galactique, coûts 3K → 60K
    // (Arc-en-ciel = 36K depuis que le wiki documente des coûts Rainbow distincts — 0,75× Beskar)
    assert(vl.includes('<td>Gonk</td><td>Worker</td><td>4/s</td>') &&
      vl.includes('<td>Gonk</td><td>Worker</td><td>3K</td><td>12K</td><td>24K</td><td>36K</td><td>48K</td><td>60K</td>'),
      'value list : revenus et coûts des 6 variantes du Gonk');
    // toutes les lignes alignées sur leur en-tête, dans les deux tableaux
    {
      const tables = vl.match(/<table>[\s\S]*?<\/table>/g) || [];
      const bad = tables.filter(tb => {
        const cols = ((tb.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0].match(/<th>/g) || []).length;
        return (tb.match(/<tr><td>[\s\S]*?<\/tr>/g) || []).some(r => {
          const span = /colspan="(\d+)"/.exec(r);
          return (r.match(/<td/g) || []).length + (span ? +span[1] - 1 : 0) !== cols;
        });
      });
      assert(tables.length === 11 && bad.length === 0,
        `value list : ${tables.length} tableaux, lignes alignées (${bad.length} écart(s))`);
    }
    const rb = read('rebirth-requirements/index.html');
    assert(rb.includes('32T') && rb.includes('Cycle 4'), 'rebirths : crédits max + 4 cycles');
    assert(rb.includes('100T'), 'rebirths : RB30 (100T) présent');
    assert(rb.includes('<td>40</td>') && rb.includes('15Qa'), 'rebirths : RB40 (15Qa) présent');
    // v1.14.0 : titles/meta orientés CTR (les cycles sont le sujet différenciant)
    assert(rb.includes('All ' + MAX_RB + ' Levels &amp; Cycles 2-5'), 'rebirths : title ciblé sur les cycles 2-5');
    assert(rb.includes('Super Rebirth cycles 2 to 5'), 'rebirths : description nommant les cycles 2 à 5');
    const faq = read('faq/index.html');
    assert(faq.includes('"@type": "FAQPage"') || faq.includes('"@type":"FAQPage"'), 'FAQ : JSON-LD FAQPage');
    assert(faq.includes('What is the Galactic variant'), 'FAQ : entrée dédiée à la variante Galactic');
    // table Flawless complète : le palier Galactic manquait jusqu'au 29/07/2026
    assert(faq.includes('1 in 75'), 'FAQ : odds Flawless du palier Galactic');
    assert(faq.includes('1 in 125') && faq.includes('1 in 500'), 'FAQ : odds Flawless intermédiaires (Gold, Rainbow)');
    assert(faq.includes('Flawless Charm'), 'FAQ : Flawless Charm (doublement des chances)');
    assert(faq.includes('How do I get Galactic droids'), 'FAQ : entrée sur l\'obtention des Galactiques');
    assert(faq.includes('What is the Stellar variant'), 'FAQ : entrée dédiée à la variante Stellar');
    assert(faq.includes('What is the Kyber variant') && read('fr/faq/index.html').includes('variante Kyber'),
      'FAQ EN+FR : entrée dédiée à la variante Kyber');
    assert(vl.includes('<th>Kyber</th>'), 'value list : colonne Kyber');
    // la veille ne doit plus dépendre de la position des colonnes de la source
    const gen = fs.readFileSync(path.join(__dirname, '..', 'tools', 'update-gamedata.py'), 'utf8');
    assert(gen.includes("head.index('Beskar Cost')") && gen.includes("'KYBER': 7"),
      'générateur : colonnes repérées par en-tête + palier KYBER');
    assert(faq.includes('Flawless Odds, Galactic Droids'), 'FAQ : title orienté requêtes (Flawless, Galactic)');
    const st = read('stats/index.html');
    assert(st.includes('In game right now') && st.includes('stats.js'), 'stats : tuiles statiques + script d\'hydratation');
    assert(st.includes('"@type": "Dataset"') || st.includes('"@type":"Dataset"'), 'stats : JSON-LD Dataset');
    assert(st.includes('id="stats-tbody"') && st.includes('Peak CCU'), 'stats : tableau jour par jour');
    assert(st.includes('summary_large_image') && st.includes('og/og-stats-1200x630.png'), 'stats : carte twitter + image OG dédiée');
    assert(vl.includes('summary_large_image') && vl.includes('og/og-1200x630.png'), 'pages SEO : carte twitter + image OG générique');
    // versions françaises : contenu traduit + hreflang + redirection EN→FR
    const vlfr = read('fr/value-list/index.html');
    assert(vlfr.includes('lang="fr"') && vlfr.includes('Liste des valeurs de Droid Tycoon'), 'FR : value list traduite');
    assert(vlfr.includes('<th>Diamant</th>') && vlfr.includes('<th>Galactique</th>'), 'FR : en-têtes de variantes traduits');
    assert(vl.includes('hreflang="fr"') && vlfr.includes('hreflang="en"'), 'hreflang croisés EN↔FR');
    assert(vl.includes('lang-redirect.js'), 'pages EN : script de détection de langue');
    const faqfr = read('fr/faq/index.html');
    assert(faqfr.includes('variante Galactique'), 'FR : FAQ traduite (entrée Galactique)');
    assert(faqfr.includes('1 sur 75'), 'FAQ FR : odds Flawless du palier Galactique');
    assert(faqfr.includes('Comment obtenir des droïdes Galactiques'), 'FAQ FR : entrée sur l\'obtention');
    const stfr = read('fr/stats/index.html');
    assert(stfr.includes('En jeu en ce moment'), 'FR : page stats traduite');
    const rbfr = read('fr/rebirth-requirements/index.html');
    assert(rbfr.includes('les ' + MAX_RB + ' niveaux et cycles 2-5'), 'FR : title rebirths ciblé cycles');
    // v1.14.0 : signaux d'entité — « Droidex » est disputé par des sites tiers,
    // le sameAs ancre l'entité sur notre GitHub et notre compte X
    const home = read('index.html');
    assert(/name="description" content="[^"]*Kyber/.test(home), 'home : meta description à jour (Kyber)');
    assert(home.includes('"sameAs"') && home.includes('x.com/Nackz_X'), 'home : JSON-LD sameAs (GitHub + X)');
    assert(rb.includes('"sameAs"') && faq.includes('"sameAs"'), 'pages SEO : sameAs dans le JSON-LD');
    // v1.18.0 : mesure d'audience anonyme (Umami auto-hébergé, sans cookie) —
    // la balise doit être dans le <head> de TOUTES les pages publiques.
    // v1.18.1 : servie en PREMIÈRE PARTIE (chemin relatif u/script.js proxifié
    // par nginx), donc la CSP reste 'self' strict et ne cite plus umami.nackz.dev
    const UMAMI = /<script defer src="(\.\.\/)*u\/script\.js" data-website-id="8d4cdf0e-f8c2-440d-8c94-50f6068bb634"><\/script>/;
    ['index.html', 'value-list/index.html', 'rebirth-requirements/index.html', 'faq/index.html', 'stats/index.html',
      'fr/value-list/index.html', 'fr/rebirth-requirements/index.html', 'fr/faq/index.html', 'fr/stats/index.html']
      .forEach(f => {
        const pg = read(f);
        const head = pg.slice(0, pg.indexOf('</head>'));
        assert(UMAMI.test(head), 'umami : balise première partie dans le <head> de ' + f);
      });
    const csp = fs.readFileSync(path.join(SITE, '..', 'deploy', 'security-headers.conf'), 'utf8');
    assert(!csp.includes('umami.nackz.dev') && csp.includes("script-src 'self';"),
      'umami : CSP strictement self (proxy première partie)');
    const ngx = fs.readFileSync(path.join(SITE, '..', 'deploy', 'nginx.conf'), 'utf8');
    assert(/location \/u\/ \{[\s\S]*proxy_pass \$umami;/.test(ngx) && ngx.includes('${UMAMI_UPSTREAM}'),
      'nginx : location /u/ proxifiée vers ${UMAMI_UPSTREAM}');
    assert(fs.readFileSync(path.join(SITE, '..', 'Dockerfile'), 'utf8').includes('templates/default.conf.template'),
      'Dockerfile : nginx.conf installé comme gabarit (substitution de UMAMI_UPSTREAM)');
    assert(faq.includes('measured anonymously, without cookies') && faqfr.includes('mesure d\'audience anonyme'),
      'FAQ EN+FR : la mesure d\'audience anonyme est déclarée');
    assert(!faq.includes('no tracking') && !home.includes('no tracking'),
      'plus de promesse « no tracking » (inexacte depuis Umami)');
    const sm = read('sitemap.xml');
    assert((sm.match(/<loc>/g) || []).length === 9, 'sitemap : 9 URLs (1 + 4 EN + 4 FR)');
    ['value-list','rebirth-requirements','stats','faq'].forEach(p => {
      assert(sm.includes('https://droidex.nackz.dev/' + p + '/'), 'sitemap contient ' + p);
      assert(sm.includes('https://droidex.nackz.dev/fr/' + p + '/'), 'sitemap contient fr/' + p);
    });
  }

  /* ---- 20. Panneau d'aide : auto-ouvert à la première visite, tappable ensuite ---- */
  console.log('\n[20] Panneau d\'aide (première visite + pastille)');
  {
    // première visite : registre vide → aide visible d'office
    const { window: w } = boot();
    const btn = w.document.getElementById('hintI');
    const panel = w.document.getElementById('hintPanel');
    assert(panel && panel.hidden === false, 'première visite (registre vide) → aide visible d\'office');
    assert(panel.textContent.includes('2 taps = in base'), 'le panneau contient l\'aide des taps (EN)');
    assert(btn.getAttribute('aria-expanded') === 'true', 'aria-expanded=true ouvert');
    // phase d'apprentissage : un clic ailleurs ne le ferme PAS
    w.document.getElementById('search').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert(panel.hidden === false, 'clic ailleurs pendant l\'apprentissage → panneau toujours ouvert');
    // 29 droïdes distincts possédés → toujours ouvert
    for (let i = 0; i < 29; i++) {
      const cards = [...w.document.querySelectorAll('.droid')];
      cards[i].querySelector('.tier[data-t="0"]').click();
    }
    assert(panel.hidden === false, '29 droïdes distincts → panneau toujours ouvert');
    // 30e droïde distinct → fermeture automatique + mémorisée
    [...w.document.querySelectorAll('.droid')][29].querySelector('.tier[data-t="0"]').click();
    assert(panel.hidden === true, '30 droïdes distincts → panneau fermé automatiquement');
    assert(w.localStorage.getItem('droidex-hint-seen') === '1', 'fermeture mémorisée (droidex-hint-seen)');
    // la pastille reste utilisable et un clic ailleurs referme désormais
    btn.click();
    assert(panel.hidden === false, 'tap sur « i » → panneau rouvert');
    w.document.getElementById('search').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert(panel.hidden === true, 'après apprentissage : clic ailleurs → fermé');
  }
  {
    // registre entamé (< 30 distincts), aide jamais fermée → encore visible
    const { window: w } = boot(JSON.stringify({ owned: { gonk: [1,0,0,0,0] }, targetRB: 1, targetCycle: 1 }));
    assert(w.document.getElementById('hintPanel').hidden === false, '1 droïde distinct sans fermeture → aide encore visible');
    // fermeture explicite via la pastille → mémorisée
    w.document.getElementById('hintI').click();
    assert(w.document.getElementById('hintPanel').hidden === true && w.localStorage.getItem('droidex-hint-seen') === '1',
      'fermeture via la pastille → mémorisée');
  }
  {
    // registre avancé (≥ 30 distincts) → aide cachée d'office
    const ids = ['mouse','pit','gonk','cb','r3','r5','r8','improbe','b1battle','drk1','id10','bdx','arg','senate','bu4d',
                 'balcore','rollr','2bb','alt','r4','r9','b1sec','navex','vectarm','hovr','groundmech','lo','amp','sentri','optipod'];
    const owned = {}; ids.forEach(id => owned[id] = [1,0,0,0,0]);
    const { window: w } = boot(JSON.stringify({ owned, targetRB: 1, targetCycle: 1 }));
    assert(w.document.getElementById('hintPanel').hidden === true, '30 droïdes distincts au chargement → aide cachée');
  }

  /* ---- 21. Variantes Galactique (6ᵉ) / Stellar (7ᵉ) / Kyber (8ᵉ palier) + RB28/RB31/RB36 ---- */
  console.log('\n[21] Variantes Galactique/Stellar/Kyber et RB28/RB31/RB36');
  {
    const { window: w } = boot();
    // une pastille par variante : GLC, STL puis KYB
    const tiers = findCard(w, 'R6').querySelectorAll('.tier');
    assert(tiers.length === TIER_N && TIER_N >= 8, TIER_N + ' pastilles de variante par carte (obtenu : ' + tiers.length + ')');
    assert(tiers[5].dataset.t === '5' && tiers[5].textContent.includes('GLC'), '6ᵉ pastille libellée GLC');
    assert(tiers[6].dataset.t === '6' && tiers[6].textContent.includes('STL'), '7ᵉ pastille libellée STL');
    assert(tiers[7].dataset.t === '7' && tiers[7].textContent.includes('KYB'), '8ᵉ pastille libellée KYB');
    // compteur Flawless à vide (fidèle à l'écran du jeu : « ✦ x/62 (×0.0x) »)
    const fc = w.document.getElementById('flawlessCount');
    assert(fc && fc.textContent === '✦ 0/83 (×0.00)', 'compteur Flawless "✦ 0/79 (×0.00)" (obtenu : "' + (fc && fc.textContent) + '")');
    // Proto-Roller Galactique en base → badge RB28 vert, compteur principal unifié incrémenté
    findCard(w, 'Proto-Roller').querySelector('.tier[data-t="5"]').click();  // 0 → 1
    findCard(w, 'Proto-Roller').querySelector('.tier[data-t="5"]').click();  // 1 → 2 en base
    setTarget(w, 28);
    // Proto-Roller a plusieurs exigences (dont RB12) : on cible le badge RB28
    const badge = [...findCard(w, 'Proto-Roller').querySelectorAll('.req-badge')].find(b => b.textContent.includes('RB28'));
    assert(badge && badge.textContent === '✓ RB28·GLC', 'badge "✓ RB28·GLC" (obtenu : "' + (badge && badge.textContent) + '")');
    assert(badge.classList.contains('ready') && !badge.classList.contains('done'), 'badge RB28 vert non barré');
    assert(w.document.getElementById('rbCreditsBig').textContent.includes('45T'), 'crédits RB28 : 45T');
    assert(w.document.getElementById('progressLabel').textContent === counter(1),
      'Galactique possédé : compteur unifié passé à ' + counter(1));
    assert(w.document.getElementById('collectionBonus').textContent.includes('+1%'),
      'droïde possédé en Galactique seul → compte comme distinct (+1%)');
    // SEN-TRI Stellar en base → badge RB31 vert, compteur unifié à 002/442
    findCard(w, 'SEN-TRI').querySelector('.tier[data-t="6"]').click();  // 0 → 1
    findCard(w, 'SEN-TRI').querySelector('.tier[data-t="6"]').click();  // 1 → 2 en base
    setTarget(w, 31);
    const badge31 = [...findCard(w, 'SEN-TRI').querySelectorAll('.req-badge')].find(b => b.textContent.includes('RB31'));
    assert(badge31 && badge31.textContent === '✓ RB31·STL', 'badge "✓ RB31·STL" (obtenu : "' + (badge31 && badge31.textContent) + '")');
    assert(w.document.getElementById('rbCreditsBig').textContent.includes('150T'), 'crédits RB31 : 150T');
    assert(w.document.getElementById('progressLabel').textContent === counter(2),
      'Stellar possédé : compteur unifié passé à ' + counter(2));
    // BDX Explorer Kyber en base → badge RB36 vert (cycle 1 : bdx, 2bb, a-lt en Kyber)
    findCard(w, 'BDX Explorer').querySelector('.tier[data-t="7"]').click();  // 0 → 1
    findCard(w, 'BDX Explorer').querySelector('.tier[data-t="7"]').click();  // 1 → 2 en base
    setTarget(w, 36);
    const badge36 = [...findCard(w, 'BDX Explorer').querySelectorAll('.req-badge')].find(b => b.textContent.includes('RB36'));
    assert(badge36 && badge36.textContent === '✓ RB36·KYB', 'badge "✓ RB36·KYB" (obtenu : "' + (badge36 && badge36.textContent) + '")');
    assert(/Qa/.test(w.document.getElementById('rbCreditsBig').textContent), 'crédits RB36 en quadrillions (Qa)');
    // un Kyber valide une exigence inférieure : BDX Kyber en base satisfait toute exigence BDX antérieure
    const lower = [...findCard(w, 'BDX Explorer').querySelectorAll('.req-badge')].filter(b => !b.textContent.includes('RB36'));
    assert(lower.every(b => !b.classList.contains('warn')), 'BDX Kyber en base : aucune exigence inférieure en ⚠');
    assert(w.document.getElementById('progressLabel').textContent === counter(3),
      'Kyber possédé : compteur unifié passé à ' + counter(3));
    // toggle ✦ sur SEN-TRI → compteur Flawless et multiplicateur du jeu
    findCard(w, 'SEN-TRI').querySelector('.icon-btn.flaw').click();
    assert(w.document.getElementById('flawlessCount').textContent === '✦ 1/83 (×0.01)',
      'compteur Flawless "✦ 1/83 (×0.01)" (obtenu : "' + w.document.getElementById('flawlessCount').textContent + '")');
  }
  {
    // le Galactique satisfait une exigence inférieure (règle variante supérieure)
    const seed = JSON.stringify({ owned: { r6: [0, 0, 0, 0, 0, 2] }, inBase: {}, targetRB: 9 });  // req R6 [[9,1]]
    const { window: w } = boot(seed);
    const badge = findCard(w, 'R6').querySelector('.req-badge');
    assert(badge.textContent === '✓ RB9·GLD' && badge.classList.contains('ready'),
      'R6 Galactique en base satisfait l\'exigence Or (obtenu : "' + badge.textContent + '")');
  }

  /* ---- 22. Compteur de joueurs en direct (Ecosystem API Epic) ---- */
  console.log('\n[22] Compteur de joueurs en direct');
  {
    const { window: w } = boot();
    await sleep(50);   // fetch stub + microtâches
    const el = w.document.getElementById('liveCcu');
    assert(el && el.hidden === false, 'badge CCU visible après fetch');
    assert(el.textContent === '● 12.5K in game',
      'texte "● 12.5K in game", dernier bucket null ignoré (obtenu : "' + (el && el.textContent) + '")');
    w.__test.setLang('fr');
    assert(el.textContent === '● 12.5K en jeu', 'bascule FR : "● 12.5K en jeu" (obtenu : "' + el.textContent + '")');
  }
  {
    const { window: w } = boot(null, null, null, () => Promise.reject(new Error('API down')));
    await sleep(50);
    assert(w.document.getElementById('liveCcu').hidden === true, 'API en échec → badge caché, pas d\'erreur');
  }

  /* ---- 23. Synchro : la comparaison ignore les migrations de format ---- */
  console.log('\n[23] Comparaison de synchro insensible aux migrations');
  {
    // sauvegarde serveur d'AVANT la v1.5.0 (tableaux à 5) vs état local migré (6) :
    // sémantiquement identiques → PAS de dialogue de conflit
    const serverOld = { owned: { r6: [1, 2, 0, 0, 0], strikeorb: [0, 0, 2, 0, 0] }, inBase: {}, targetRB: 10, targetCycle: 1 };
    const { window: w } = boot(JSON.stringify(serverOld));   // le local est migré au chargement
    assert(w.__test.syncStatesEqual(serverOld, w.__test.getState()) === true,
      'serveur 5 entrées ≍ local migré 6 entrées (sinon : boucle de conflit à chaque visite)');
    // très vieille sauvegarde (booléens + inBase global) : toujours équivalente
    const serverBool = { owned: { r6: [true, true, false, false, false], strikeorb: [false, false, true, false, false] }, inBase: { r6: true, strikeorb: true }, targetRB: 10, targetCycle: 1 };
    const localFromBool = JSON.parse(JSON.stringify(w.__test.getState()));
    localFromBool.owned.r6 = [1, 2, 0, 0, 0, 0];
    assert(w.__test.syncStatesEqual(serverBool, { owned: { r6: [1, 2, 0, 0, 0, 0], strikeorb: [0, 0, 2, 0, 0, 0] }, inBase: {}, targetRB: 10, targetCycle: 1 }) === true,
      'serveur format booléens ≍ état migré équivalent');
    // et un VRAI conflit reste détecté
    const serverDiff = { owned: { r6: [1, 1, 0, 0, 0] }, inBase: {}, targetRB: 10, targetCycle: 1 };
    assert(w.__test.syncStatesEqual(serverDiff, w.__test.getState()) === false,
      'états réellement différents → conflit toujours détecté');
  }

  /* ---- 24. Synchro horodatée : la plus récente gagne, l'écartée est stashée ---- */
  console.log('\n[24] Synchro : résolution par fraîcheur');
  {
    const { window: w } = boot();
    // persistState horodate la sauvegarde
    findCard(w, 'Gonk').querySelector('.tier[data-t="0"]').click();
    await sleep(600);
    const saved = JSON.parse(w.localStorage.getItem('droidex-tracker-v1'));
    assert(typeof saved.savedAt === 'string' && !isNaN(Date.parse(saved.savedAt)),
      'persistState horodate la sauvegarde (savedAt ISO)');
    // savedAt n'entre pas dans la comparaison d'égalité
    const clone = JSON.parse(JSON.stringify(saved)); clone.savedAt = '1999-01-01T00:00:00.000Z';
    assert(w.__test.syncStatesEqual(saved, clone) === true, 'savedAt ignoré par syncStatesEqual');
    // résolution : la plus récente gagne
    const older = { savedAt: '2026-07-18T10:00:00.000Z' };
    const newer = { savedAt: '2026-07-21T10:00:00.000Z' };
    assert(w.__test.syncNewerSide(newer, '', older) === 'server', 'serveur plus récent → server');
    assert(w.__test.syncNewerSide(older, '', newer) === 'local', 'local plus récent → local');
    // sauvegarde serveur sans savedAt (ancien format) : repli sur updated PocketBase
    assert(w.__test.syncNewerSide({}, '2026-07-21 12:00:00.000Z', older) === 'server',
      'sans savedAt serveur : repli sur record.updated');
    assert(w.__test.syncNewerSide({}, '2026-07-10 12:00:00.000Z', newer) === 'local',
      'updated serveur plus vieux → local');
    // état local sans savedAt (pré-v1.9) : le serveur (référence) gagne
    assert(w.__test.syncNewerSide({ savedAt: '2026-07-18T10:00:00.000Z' }, '', {}) === 'server',
      'local sans savedAt → le compte reste la référence');
    // la version écartée est mise de côté (filet de récupération)
    w.__test.syncStashReplaced({ owned: { gonk: [1,0,0,0,0,0] } }, 'local');
    const rescue = JSON.parse(w.localStorage.getItem('droidex-rescue'));
    assert(rescue && rescue.side === 'local' && rescue.state.owned.gonk[0] === 1 && rescue.at,
      'version écartée stashée dans droidex-rescue (side, state, at)');
  }

  /* ---- 25. Contenu statique de la home + bandeau de langue (v1.15.0) ----
     Contexte : élagage d'index Google du 28-29/07/2026 (7 URLs sur 9 sorties,
     « Explorée, actuellement non indexée ») — la home app-shell n'offrait que
     le noscript comme contenu indexable, et la redirection auto EN→FR sur
     navigator.language était un signal ambigu (les guidelines Google
     recommandent de suggérer, pas de rediriger). */
  console.log('\n[25] Contenu statique home + bandeau de langue');
  {
    // le bloc « à propos » est du HTML statique VISIBLE (pas seulement noscript)
    const home = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
    const visible = home.replace(/<noscript>[\s\S]*?<\/noscript>/, '');
    assert(visible.includes('id="about"'), 'home : section #about statique hors noscript');
    assert(new RegExp('id="about"[\\s\\S]*' + TOTAL + '[\\s\\S]*Kyber').test(visible), 'about : chiffres clés indexables (' + TOTAL + ', Kyber)');
    assert(/id="about"[\s\S]*href="value-list\/"[\s\S]*href="rebirth-requirements\/"/.test(visible),
      'about : liens internes vers les pages de contenu');
    // rendu + bascule FR via l'i18n de l'app
    const { window: w } = boot();
    const about = w.document.getElementById('about');
    assert(about && about.textContent.includes('rebirth'), 'about rendu en anglais par défaut');
    w.__test.setLang('fr');
    assert(about.textContent.includes('renaissance'), 'about traduit à la bascule FR');
    // lang-redirect : plus de redirection auto sur navigator.language —
    // un bandeau de suggestion, la redirection ne reste que sur choix stocké
    const lrSrc = fs.readFileSync(path.join(SITE, 'lang-redirect.js'), 'utf8');
    const page = new JSDOM('<!doctype html><html lang="en"><head>' +
      '<link rel="alternate" hreflang="fr" href="https://droidex.nackz.dev/fr/value-list/">' +
      '</head><body></body></html>', { url: 'http://localhost/value-list/', runScripts: 'outside-only' });
    Object.defineProperty(page.window.navigator, 'language', { get: () => 'fr-FR' });
    page.window.eval(lrSrc); // toute navigation jsdom jetterait « not implemented »
    page.window.document.dispatchEvent(new page.window.Event('DOMContentLoaded', { bubbles: true }));
    const banner = page.window.document.getElementById('langBanner');
    assert(banner, 'navigateur FR sans choix stocké → bandeau, pas de redirection');
    const bLink = banner && banner.querySelector('a');
    assert(bLink && bLink.getAttribute('href') === '/fr/value-list/',
      'le lien du bandeau pointe vers le chemin FR relatif à l\'hôte');
    assert(/stored\s*===\s*'fr'/.test(lrSrc) && !/want\s*===\s*'fr'[\s\S]*location\.replace/.test(lrSrc),
      'la redirection auto ne subsiste que pour le choix explicite stocké');
    // choix explicite déjà enregistré → pas de bandeau (la redirection, non
    // simulable en jsdom, est couverte par l'assert de source ci-dessus)
    const page2 = new JSDOM('<!doctype html><html lang="en"><head></head><body></body></html>',
      { url: 'http://localhost/value-list/', runScripts: 'outside-only' });
    Object.defineProperty(page2.window.navigator, 'language', { get: () => 'en-US' });
    page2.window.eval(lrSrc);
    page2.window.document.dispatchEvent(new page2.window.Event('DOMContentLoaded', { bubbles: true }));
    assert(!page2.window.document.getElementById('langBanner'),
      'navigateur anglophone → aucun bandeau');
  }

  console.log('\n[26] Droïdes fusion (v1.27) et D-O (v1.28)');
  {
    const { window: w } = boot();
    // les 17 fusion sont dans les données, avec une recette de 3 ids connus
    const dataSrc = fs.readFileSync(path.join(SITE, 'data.js'), 'utf8');
    const ids = new Set([...dataSrc.matchAll(/\{id:'([^']+)'/g)].map(m => m[1]));
    const recipes = [...dataSrc.matchAll(/fusion:true,fus:\[([^\]]*)\]/g)]
      .map(m => m[1].split(',').map(s => s.replace(/'/g, '').trim()));
    assert(recipes.length === 17, '17 droïdes fusion dans data.js (obtenu : ' + recipes.length + ')');
    assert(recipes.every(r => r.length === 3 && r.every(i => ids.has(i))),
      'chaque recette de fusion référence 3 ids de droïdes existants');
    // carte WHL-EX : 7 pastilles + ligne de recette avec les noms d'affichage
    const whlex = findCard(w, 'WHL-EX');
    assert(whlex && whlex.querySelectorAll('.tier').length === TIER_N, 'WHL-EX : carte à ' + TIER_N + ' pastilles de variante');
    const fline = whlex.querySelector('.fusion-line');
    assert(fline && fline.textContent === '⚗ Mouse + Mouse + ARG',
      'WHL-EX : recette "⚗ Mouse + Mouse + ARG" (obtenu : "' + (fline && fline.textContent) + '")');
    assert(!findCard(w, 'Gonk').querySelector('.fusion-line'), 'Gonk : pas de ligne de fusion');
    // un tap sur une variante fusion incrémente le compteur unifié
    findCard(w, 'X-ONK').querySelector('.tier[data-t="0"]').click();
    assert(w.document.getElementById('progressLabel').textContent === counter(1),
      'X-ONK Basic possédé : compteur unifié à ' + counter(1));
    // D-O : 9ᵉ Iconique, toggles possédé/en base comme les autres
    const doCard = findCard(w, 'D-O');
    assert(doCard && doCard.querySelector('.iconic-own') && !doCard.querySelector('.tier'),
      'D-O : carte Iconique (toggle possédé, pas de variantes)');
    assert((dataSrc.match(/iconic:true/g) || []).length === 9, '9 Iconiques dans data.js');
    // pages SEO : marqueur ⚗ dans la value list, entrée FAQ fusion EN + FR
    const readPage = f => fs.readFileSync(path.join(SITE, f), 'utf8');
    const vlEn = readPage('value-list/index.html');
    assert(vlEn.includes('WHL-EX ⚗') && vlEn.includes('RIV-3T ⚗'), 'value list EN : droïdes fusion marqués ⚗');
    assert(readPage('faq/index.html').includes('What is Droid Fusion'), 'FAQ EN : entrée Droid Fusion');
    assert(readPage('fr/faq/index.html').includes('fusion de droïdes'), 'FAQ FR : entrée fusion de droïdes');
    // repli du générateur : les stats fusion publiées survivent à une panne du wiki
    const gen = fs.readFileSync(path.join(SITE, '..', 'tools', 'update-gamedata.py'), 'utf8');
    assert(gen.includes('parse_previous_fusion') && gen.includes('FUSION_RECIPES'),
      'générateur : repli parse_previous_fusion + recettes statiques');
  }

  /* ---- 27. Droïdes Protocol (v1.30) ---- */
  console.log('\n[27] Droïdes Protocol (v1.30) : 4ᵉ classe, compteurs 590/83, stats de la source');
  {
    const { window: w } = boot();
    const dataSrc = fs.readFileSync(path.join(SITE, 'data.js'), 'utf8');
    ['sa5', 'lom', 'pz', 'tda'].forEach(id => {
      assert(new RegExp("\\{id:'" + id + "',n:'[^']+',t:'Protocol'").test(dataSrc), 'data.js : ' + id + ' de classe Protocol');
    });
    assert(/\{id:'c3po',n:'C-3PO',t:'Protocol'/.test(dataSrc), 'data.js : C-3PO reclassé Protocol');
    // depuis le 15/09/2026 tycoon-tools documente les 4 Protocol (revenus ×7, coût Beskar, perk « N credit mult »)
    const tdaData = GAME.DROIDS.find(d => d.id === 'tda');
    assert(tdaData && tdaData.r === 'Mythic' && tdaData.inc.length === TIER_N && tdaData.inc.slice(0, 5).every(n => n > 0) &&
      tdaData.bskCost && /credit mult/.test(tdaData.perk || ''),
      'data.js : TDA Mythique, ' + TIER_N + ' revenus (Basic→Beskar documentés), coût Beskar et perk de la source');
    // carte : une pastille par variante, revenus Basic → Beskar + coût Beskar + perk, icône de classe
    const tda = findCard(w, 'TDA');
    assert(tda && tda.querySelectorAll('.tier').length === TIER_N, 'TDA : carte à ' + TIER_N + ' pastilles de variante');
    const vl = tda && tda.querySelector('.value-line');
    assert(vl && !vl.textContent.includes('null') && /\/s → .+\/s · BSK .+ · .+credit mult/.test(vl.textContent),
      'TDA : value-line revenus + BSK + perk (obtenu : "' + (vl && vl.textContent) + '")');
    // garde conservée pour un futur droïde aux stats inconnues (inc tout null) : seul le perk, jamais « null/s »
    const ghost = w.renderDroid({ id: 'ghost', n: 'GHOST', t: 'Protocol', r: 'Rare', inc: Array(TIER_N).fill(null), perk: 'Ghost Perk' });
    const gvl = ghost.querySelector('.value-line');
    assert(gvl && gvl.textContent === 'Ghost Perk', 'droïde sans revenus documentés : value-line = perk seul (obtenu : "' + (gvl && gvl.textContent) + '")');
    assert(tda.querySelector('.type-ico.t-protocol'), 'TDA : icône de classe Protocol');
    // tap → compteur unifié 590 et distincts sur 92
    tda.querySelector('.tier[data-t="0"]').click();
    assert(w.document.getElementById('progressLabel').textContent === counter(1), 'TDA Basic possédé : compteur unifié à ' + counter(1));
    // filtre Protocol actif → seuls les 5 Protocol restent visibles
    w.document.querySelector('#filtersSide [data-filter="Protocol"]').click();
    const visible = w.document.querySelectorAll('#list .droid');
    assert(visible.length === 5, 'filtre Protocol : 5 cartes rendues (obtenu : ' + visible.length + ')');
    // libellé FR du filtre
    w.setLang('fr');
    assert(w.document.querySelector('#filtersSide [data-filter="Protocol"]').textContent.includes('Protocole'), 'filtre Protocol libellé « Protocole » en FR');
    // pages SEO : value list avec les 4 Protocol (revenus, coûts « — »), FAQ Protocol EN+FR, Flawless Stellar 1/50
    const readPage = f => fs.readFileSync(path.join(SITE, f), 'utf8');
    const vlEn = readPage('value-list/index.html');
    assert(vlEn.includes('SA-5') && vlEn.includes('TDA') && vlEn.includes('Protocol'), 'value list EN : droïdes Protocol listés');
    assert(readPage('faq/index.html').includes('Protocol droids') && readPage('fr/faq/index.html').includes('droïdes Protocol'), 'FAQ EN+FR : entrée droïdes Protocol');
    assert(readPage('faq/index.html').includes('1 in 50 for Stellar') && readPage('fr/faq/index.html').includes('1 sur 50 en Stellaire'), 'FAQ EN+FR : odds Flawless du Stellar');
    // générateur : injection Protocol + repli sur la page individuelle du wiki
    const gen = fs.readFileSync(path.join(SITE, '..', 'tools', 'update-gamedata.py'), 'utf8');
    assert(gen.includes("'Protocol': 3") && gen.includes('parse_droid_page_costs'), 'générateur : TYPE_ORDER Protocol + repli page individuelle');
  }

  /* ---- 28. /fr/ → /?lang=fr (v1.20.1) ----
     /fr/ n'avait pas de page : 403 d'index de dossier. nginx redirige vers la
     home en français ; l'app lit ?lang=, le persiste puis le retire de l'URL. */
  console.log('\n[28] Paramètre ?lang= (cible de la redirection /fr/)');
  {
    const { window: w, errors } = boot(null, null, 'en-US', null, 'http://localhost/?lang=fr#x');
    assert(errors.length === 0, '?lang=fr : aucune erreur JS');
    assert(w.document.documentElement.lang === 'fr' && w.document.getElementById('langSelect').value === 'fr',
      '?lang=fr sur un navigateur anglais → interface en français');
    assert(w.localStorage.getItem('droidex-lang') === 'fr', '?lang=fr persisté comme un choix explicite');
    assert(w.location.search === '' && w.location.hash === '#x', 'paramètre retiré de l\'URL (ancre conservée)');
    // le paramètre prime sur un choix enregistré, une valeur inconnue est ignorée
    const en = boot(null, 'fr', 'fr-FR', null, 'http://localhost/?lang=en').window;
    assert(en.document.documentElement.lang === 'en' && en.localStorage.getItem('droidex-lang') === 'en',
      '?lang=en remplace un choix FR enregistré');
    const bad = boot(null, 'fr', 'en-US', null, 'http://localhost/?lang=xx').window;
    assert(bad.document.documentElement.lang === 'fr' && bad.location.search === '?lang=xx',
      '?lang=xx ignoré (choix enregistré conservé, URL intacte)');
    const conf = fs.readFileSync(path.join(SITE, '..', 'deploy', 'nginx.conf'), 'utf8');
    assert(/location ~ \^\/fr\/\?\$ \{[\s\S]*?return 301 \/\?lang=fr;/.test(conf), 'nginx : /fr et /fr/ → 301 /?lang=fr');
  }

  /* ---- 29. Préavis de fermeture (v1.21.0) ----
     Bandeau toujours visible annonçant la fermeture du 4 janvier 2027, sur le
     tracker (EN/FR via I18N) et sur les 8 pages de contenu générées. */
  console.log('\n[29] Bandeau de préavis de fermeture');
  {
    const { window: w, errors } = boot();
    assert(errors.length === 0, 'préavis : aucune erreur JS');
    const ban = w.document.getElementById('closingBanner');
    assert(ban && !ban.hidden && ban.textContent.includes('January 4, 2027') && ban.textContent.includes('Export'),
      'tracker EN : bandeau visible avec la date et l\'invitation à exporter');
    w.__test.setLang('fr');
    assert(ban.textContent.includes('4 janvier 2027') && ban.textContent.includes('Exporter'),
      'tracker FR : bandeau relibellé en français');
    const pages = ['value-list', 'rebirth-requirements', 'stats', 'faq'];
    const readPage = f => fs.readFileSync(path.join(SITE, f), 'utf8');
    assert(pages.every(p => readPage(p + '/index.html').includes('class="closing-banner"') &&
      readPage(p + '/index.html').includes('January 4, 2027')), 'pages de contenu EN : bandeau présent');
    assert(pages.every(p => readPage('fr/' + p + '/index.html').includes('4 janvier 2027')), 'pages de contenu FR : bandeau présent');
  }

  /* ---- 30. Inscriptions fermées (v1.21.1) ----
     createRule = null : un compte Google inconnu reçoit 403 → message dédié ;
     les autres échecs gardent le message générique. */
  console.log('\n[30] Inscriptions fermées');
  {
    const { window: w } = boot();
    const stubPb = status => ({ authStore: { isValid: false, record: null },
      collection: () => ({ authWithOAuth2: () => Promise.reject({ status }) }) });
    const txt = () => w.document.getElementById('syncStatusText').textContent;
    w.__test.setPb(stubPb(403));
    await w.__test.syncLogin();
    assert(txt().includes('New accounts are closed') && w.document.getElementById('syncStatus').classList.contains('err'),
      'connexion refusée en 403 → « New accounts are closed » en erreur');
    w.__test.setPb(stubPb(400));
    await w.__test.syncLogin();
    assert(txt() === 'Sign-in cancelled or failed', 'autre échec → message générique inchangé');
    w.__test.setLang('fr');
    w.__test.setPb(stubPb(403));
    await w.__test.syncLogin();
    assert(txt().startsWith('Inscriptions fermées'), 'FR : « Inscriptions fermées »');
    const mig = fs.readFileSync(path.join(SITE, '..', 'deploy', 'pb_migrations', '1764800000_close_signups.js'), 'utf8');
    assert(/users\.createRule = null;/.test(mig), 'migration : createRule des users à null');
  }

  console.log('\n' + (failures ? '❌ ' + failures + ' échec(s)' : '✅ Tous les tests passent'));
  process.exit(failures ? 1 : 0);
})();
