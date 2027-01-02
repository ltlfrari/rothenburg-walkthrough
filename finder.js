// Street finder (David, 31 December 2026): type a street or place, or part of one, or a misspelling of one, and go
// to the middle of the street (or to the place). English speakers' spellings of German names are allowed for.
import {tr} from './i18n.js?v=51b29d15';

// ways people write the same sound: ä/ae/a, ß/ss, ei/ie/ai/y, sch/sh, ck/k, th/t, v/f/w, z/ts, doubled letters
export const sound = s => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
  .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/[^a-z0-9]/g, '')
  .replace(/strasse|strase|strass|stras\b|street|str\b/g, 'str').replace(/lane/g, 'gas').replace(/gasse|gassse|gase|gass|gas/g, 'gas')
  .replace(/platz|plats|plaz|square/g, 'plats').replace(/sch|sh/g, 'S').replace(/ch|ck|c|q/g, 'k').replace(/th|dt/g, 't')
  .replace(/ph|v|w/g, 'f').replace(/tz|z/g, 's').replace(/ei|ie|ai|ay|ey|y/g, 'i').replace(/eu|oi|oy/g, 'i').replace(/(.)\1+/g, '$1').replace(/h(?![aeiou])/g, '');

// fewest slips (missing, extra, wrong or swapped letters) to find q somewhere inside name
function slips(q, name) {
  const m = q.length, n = name.length;
  let two = null, one = new Array(n+1).fill(0), best = m;
  for (let i = 1; i <= m; i++) {
    const row = [i];
    for (let j = 1; j <= n; j++) {
      let v = Math.min(one[j-1] + (q[i-1] === name[j-1] ? 0 : 1), one[j] + 1, row[j-1] + 1);
      if (i > 1 && j > 1 && q[i-1] === name[j-2] && q[i-2] === name[j-1]) v = Math.min(v, two[j-2] + 1);
      row[j] = v;
    }
    two = one; one = row;
  }
  for (let j = 0; j <= n; j++) best = Math.min(best, one[j]);
  return best;
}
export function search(entries, text, most = 7) {
  const all = category(entries, text);
  if (all) return all;
  const q = sound(spell(text));
  if (q.length < 2) return [];
  // "kapellen well" asks for a well, not the street of that name
  if (/\b(fountains?|wells?)\b|brunnen\b/.test(spell(text))) {
    const water = entries.filter(e => e.kind === 'fountain' || e.kind === 'well');
    if (water.length < entries.length) { const hits = search(water, text.replace(/fountains?|wells?|brunnen\b/i, m => m + ' ').trim(), most); if (hits.length) return hits; }
  }
  const allow = q.length < 4 ? 0 : Math.ceil(q.length*.3);
  // "Klingen Strasse" for Klingengasse: also try without the kind of street
  const tail = /(str|gas|plats)$/, bare = q.replace(tail, '');
  return entries.map(e => {
    let score = 99;
    for (const key of e.keys) {
      const d = slips(q, key);
      if (d <= allow) score = Math.min(score, d*10 + (key.startsWith(q) ? 0 : 2) + Math.abs(key.length-q.length)*.2);
      if (bare !== q && bare.length > 3 && tail.test(key)) {
        const b = slips(bare, key.replace(tail, ''));
        if (b <= Math.floor(bare.length*.25)) score = Math.min(score, b*10 + 6 + Math.abs(key.length-q.length)*.2);
      }
    }
    return [score, e];
  }).filter(a => a[0] < 99).sort((a, b) => a[0]-b[0] || a[1].name.localeCompare(b[1].name, 'de'))
  // they all end in "brunnen" or "fountain": once one of them fits well, leave out the ones that fit far worse
    .filter((a, i, all) => !['fountain', 'well'].includes(a[1].kind) || a[0] < all[0][0]+6).slice(0, most).map(a => a[1]);
}

// the middle of a street: half way along its longest joined-up run
export function middle(segments) {
  const key = p => p[0].toFixed(0) + ',' + p[1].toFixed(0), ends = new Map();
  segments.forEach((s, i) => [s[0], s[s.length-1]].forEach(p => ends.set(key(p), [...(ends.get(key(p)) || []), i])));
  const used = new Set(), runs = [];
  const order = segments.map((s, i) => i).sort((a, b) => ([segments[a][0], segments[a].at(-1)].filter(p => ends.get(key(p)).length > 1).length) - ([segments[b][0], segments[b].at(-1)].filter(p => ends.get(key(p)).length > 1).length));
  for (const first of order) {
    if (used.has(first)) continue;
    used.add(first);
    let run = [...segments[first]];
    for (let turn = 0; turn < 2; turn++) {
      for (;;) {
        const tail = run.at(-1), next = (ends.get(key(tail)) || []).find(i => !used.has(i));
        if (next === undefined) break;
        used.add(next);
        const s = segments[next];
        run.push(...(key(s[0]) === key(tail) ? s.slice(1) : [...s].reverse().slice(1)));
      }
      run.reverse();
    }
    runs.push(run);
  }
  const length = r => r.slice(1).reduce((t, p, i) => t + Math.hypot(p[0]-r[i][0], p[1]-r[i][1]), 0);
  const run = runs.sort((a, b) => length(b)-length(a))[0];
  let left = length(run)/2;
  for (let i = 1; i < run.length; i++) {
    const [ax, az] = run[i-1], [bx, bz] = run[i], len = Math.hypot(bx-ax, bz-az);
    if (left <= len && len > 0) return {x: ax+(bx-ax)*left/len, z: az+(bz-az)*left/len, dx: (bx-ax)/len, dz: (bz-az)/len};
    left -= len;
  }
  return {x: run[0][0], z: run[0][1], dx: 1, dz: 0};
}

// places people ask for that are not streets: name, x, z, where to look, other names
const EXTRA = [
  ['Rathaus', [85, 52], [60, 45], ['town hall']],
  ['Ratstrinkstube (Meistertrunk)', [88, 52], [92, 22], ['councillors tavern', 'clock']],
  ['Weißer Turm', null, null, ['white tower', 'weisser turm'], 'Georgengasse'],
  ['Reichsstadtmuseum', null, null, ['imperial city museum'], 'Klosterhof'],
  ['Kriminalmuseum', null, null, ['crime museum', 'medieval museum', 'torture museum'], 'Burggasse'],
  ['Christkindlmarkt / Reiterlesmarkt', [85, 52], [82.6, 39.5], ['christmas market']],
  ['Käthe Wohlfahrt', null, null, ['christmas shop', 'weihnachtsmuseum'], 'Herrngasse'],
  ['Burggarten', null, null, ['castle garden'], 'Burggarten'],
];
// the fountains and wells (David, 31 December 2026): name, kind, where to stand, where the water is, other names
const WATER = [
  ['St. Georgsbrunnen (Marktplatz)', 'fountain', [64, 85], [70.1, 80.2], ['st georges fountain', 'saint george fountain', 'sankt georgsbrunnen', 'georgsbrunnen', 'george and the dragon', 'herterichsbrunnen', 'herterich fountain', 'marktbrunnen', 'market fountain']],
  ['Herrnbrunnen (Herrngasse)', 'fountain', [-40, 78.7], [-48.8, 78.7], ['herren brunnen', 'herrengasse fountain', 'herrngasse fountain', 'herrn fountain', 'lords fountain']],
  ['Röderbrunnen (Rödergasse)', 'fountain', [300.5, 49.1], [293.5, 49.1], ['roeder fountain', 'roder brunnen', 'rodergasse fountain', 'paradeisgasse fountain']],
  ['Seelhausbrunnen (Kapellenplatz)', 'fountain', [187, -26], [181.4, -31.7], ['seelhaus fountain', 'selhaus', 'kapellenplatz fountain', 'milchmarkt fountain']],
  ['Johannisbrunnen (An der Eich)', 'fountain', [120.5, 213], [129.6, 209.5], ['johannis fountain', 'st johns fountain', 'eichbrunnen', 'an der eich fountain', 'eich fountain', 'merman fountain']],
  ['Schwarzadlerbrunnen (Klingengasse)', 'fountain', [-53, -153.5], [-53.5, -147.2], ['schwarz adler', 'schwarzer adler', 'black eagle fountain', 'adlerbrunnen', 'klingengasse fountain', 'judengasse fountain', 'lion fountain']],
  ['Heringsbrunnen (Heringsbronnengäßchen)', 'fountain', [-139.5, 101.1], [-134.9, 101.5], ['heringsbronnen', 'herring fountain', 'hering fountain']],
  ['Klingentorbrunnen (Klingengasse)', 'fountain', [-109, -281], [-103.6, -285.2], ['klingen tor fountain', 'klingentor troughs', 'klingen gate fountain']],
  ['Brunnen am Plönlein', 'fountain', [154, 351], [161.3, 352.7], ['plonlein fountain', 'ploenlein brunnen', 'plonleinbrunnen']],
  ['Hofbronnen (Hofbronnengasse)', 'well', [73.8, 102.6], [69.6, 106.8], ['hofbrunnen', 'hofbronnen well', 'roofed well', 'covered well', 'court well']],
  ['Eckelesbrunnen (Sülzengäßchen)', 'well', [85.4, -97.2], [86.6, -92.9], ['eckele well', 'eckeles well', 'draw well', 'sulzengasschen well']],
  ['Kapellenplatzbrunnen (Richard-Wagner-Gasse)', 'well', [137.9, -1.5], [134.9, -6], ['kapellenplatz well', 'chapel square well', 'richard wagner gasse well']],
];
// short ways of writing fountain and Brunnen
const spell = t => t.toLowerCase().replace(/\b(fntn|ftn|fnt|fount|fountn|fontain|foutain|fountian)s?\b\.?/g, 'fountain').replace(/(br)\.(?=\s|$)|\b(brn)\b/g, 'brunnen').replace(/\bst\.?(?=\s)/g, 'st');
// a bare category word, in English or German whatever the language chosen: lists all of that kind
const KINDS = [[['fountain', 'fountains', 'springbrunnen'], 'fountain'], [['well', 'wells', 'ziehbrunnen'], 'well'],
  [['brunnen', 'brünnen', 'bronnen', 'fountains and wells', 'wells and fountains'], null]].map(([words, kind]) => [words.map(sound), kind]);
export function category(entries, text) {
  const q = sound(spell(text).trim());
  const hit = KINDS.find(([words]) => words.some(w => w === q || (q.length > 5 && w.length > 5 && slips(q, w) <= 1 && Math.abs(q.length-w.length) <= 1)));
  return hit ? entries.filter(e => hit[1] ? e.kind === hit[1] : e.kind === 'fountain' || e.kind === 'well') : null;
}
const ALSO = {'St. Jakob': ['st james church', 'jakobskirche', 'sankt jakob', 'saint jacob'], 'Gasthof zum Breiterle': ['hotel', 'breiterle'],
  'Marktplatz': ['market place', 'market square'], 'Markusturm & Röderbogen': ['markus tower', 'roeder arch'], 'Plönlein': ['little square', 'plonlein']};

export function init(api, goPlace) {
  const data = api.data(), entries = [];
  data.locs.forEach((l, i) => entries.push({name: l.name, kind: 'place', loc: i, keys: [l.name, ...(ALSO[l.name] || [])].map(sound)}));
  const streets = new Map();
  for (const r of data.roads) if (r.name) streets.set(r.name, [...(streets.get(r.name) || []), r.p]);
  for (const [name, segs] of streets) if (!entries.some(e => e.name === name)) entries.push({name, kind: 'street', segs, keys: [sound(name)]});
  for (const [name, p, look, also, road] of EXTRA) {
    if (road && !streets.has(road)) continue;
    entries.push({name, kind: 'place', p, look, road, keys: [name, ...also].map(sound)});
  }

  for (const [name, kind, p, look, also] of WATER) entries.push({name, kind, p, look, keys: [name, name.split(' (')[0], ...also].map(sound)});

  const free = (x, z) => !api.occupied(x, z) && api.wallDistance(x, z) > .8;
  function standNear(x, z) {                                   // the nearest open spot
    for (let r = 0; r < 25; r += .6) for (let a = 0; a < 6.28; a += r ? .6/r : 7) { const px = x+Math.cos(a)*r, pz = z+Math.sin(a)*r; if (free(px, pz)) return [px, pz]; }
    return [x, z];
  }
  function go(e) {
    if (e.kind === 'place' && e.loc !== undefined) return goPlace(e.loc);
    let x, z, yaw;
    if (e.p) { [x, z] = standNear(...e.p); yaw = Math.atan2(x-e.look[0], z-e.look[1]); }
    else {
      const m = middle(e.segs || streets.get(e.road));
      [x, z] = standNear(m.x, m.z);
      const open = s => { let d = 0; while (d < 30 && !api.occupied(x+m.dx*s*d, z+m.dz*s*d)) d += 1; return d; };
      const way = open(1) >= open(-1) ? 1 : -1;                // look along the longer view
      yaw = Math.atan2(-m.dx*way, -m.dz*way);
    }
    api.stop(); api.walk();
    api.position.set(x, api.terrain(x, z)+1.72, z); api.turn(yaw, .06); api.invalidate();
  }

  const css = document.createElement('style');
  css.textContent = `#finder{position:relative;margin-left:.5rem;flex:0 1 210px;min-width:120px}#finder input{width:100%;background:#10201e;color:#e9eee9;border:1px solid #ffffff44;border-radius:6px;padding:.5em .6em;font:inherit;font-size:.82rem}
#finder ul{position:absolute;top:calc(100% + 4px);left:0;min-width:100%;width:max-content;max-width:330px;margin:0;padding:4px;list-style:none;background:#1f302df7;border:1px solid #6f806c;border-radius:8px;z-index:6;box-shadow:0 8px 24px #0006;max-height:70vh;overflow-y:auto}
#finder li{padding:.45em .7em;border-radius:5px;cursor:pointer;font-size:.86rem;display:flex;gap:1.2em;justify-content:space-between}#finder li small{color:#b5bcb4}#finder li.on{background:#d8b45f;color:#1d2a27}#finder li.on small{color:#1d2a27}`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'finder';
  box.innerHTML = '<input type="search" autocomplete="off" spellcheck="false" placeholder="Find a street or place…" aria-label="Find a street or place"><ul hidden></ul>';
  document.querySelector('header nav').before(box);
  const input = box.querySelector('input'), list = box.querySelector('ul');
  let found = [], on = 0;
  const mark = () => [...list.children].forEach((li, i) => { li.classList.toggle('on', i === on); if (i === on) li.scrollIntoView({block: 'nearest'}); });
  function show() {
    found = search(entries, input.value); on = 0;
    list.hidden = input.value.trim().length < 2;
    list.replaceChildren(...found.map((e, i) => {
      const li = document.createElement('li'), name = document.createElement('span'), kind = document.createElement('small');
      name.textContent = e.name; name.dataset.noi18n = ''; kind.textContent = e.kind; li.append(name, kind);
      li.onpointerdown = ev => { ev.preventDefault(); pick(i); };
      return li;
    }));
    if (!found.length) { const li = document.createElement('li'); li.textContent = 'Nothing like that found'; list.append(li); }
    else mark();
  }
  function pick(i) {
    const e = found[i];
    if (!e) return;
    input.value = e.name; list.hidden = true; input.blur();
    go(e);
  }
  input.addEventListener('input', show);
  input.addEventListener('focus', () => { input.select(); });
  input.addEventListener('blur', () => { list.hidden = true; });
  for (const type of ['keydown', 'keyup']) input.addEventListener(type, e => e.stopPropagation());    // typing is not walking
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (found.length) { on = (on + (e.key === 'ArrowDown' ? 1 : found.length-1)) % found.length; mark(); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (!found.length) show(); pick(on); }
    else if (e.key === 'Escape') { input.value = ''; list.hidden = true; input.blur(); }
  });
  window.__finder = {search: t => search(entries, t).map(e => e.name), go: t => { const e = search(entries, t)[0]; if (e) go(e); return e?.name; }};
}
