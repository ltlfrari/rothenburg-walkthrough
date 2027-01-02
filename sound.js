// Sounds of the town. Christmas: a band round the Marktplatz, an organ at St Jakob, voices in the streets worked in
// detail, and footsteps in the snow where those have faded away. Day: shoppers, children, birds in the trees, pigeons
// on the Marktplatz, a murmur inside St Jakob. Summer dusk: diners round the Marktplatz, a pigeon now and then, wings.
// Off until the Sound button is pressed (browsers need a press before playing).
const STREETS = ['Marktplatz', 'Hafengasse', 'Obere Schmiedgasse', 'Untere Schmiedgasse', 'Plönlein', 'Herrngasse'];
const SPOTS = [[-12, -38, 25], [80, 48, 30]];                  // St Jakob and the square itself: x, z, radius
const CENTRE = [82, 45];                                       // the Christmas tree
const CAROLS = ['band-stille', 'band-baum', 'carol-silent', 'band-morgen'];
const CHURCH = [-12, -38], ORGAN = ['organ-stille', 'organ-baum', 'organ-morgen'];
const ramp = (v, near, far) => { const t = Math.min(1, Math.max(0, (far-v)/(far-near))); return t*t*(3-2*t); };

export function init(api, mode) {
  let played = 0, lastStep = 0, organ, organPlayer, piece = 0, on = false, ctx = null, voices, music, player, steps, track = 0, last = null, walked = 0, step = 0, segments = null, timer = 0;
  const christmas = () => mode() === 'snow' || mode() === 'night';
  const beds = {}, shots = {}, due = {}, fired = {};                   // looping backgrounds; single calls; when next
  let trees = null, treesNear = 0, treesAt = null;
  const MARKET = [76, 48];
  let fountains = [], splash = null, splashSide = null;
  // the water of the nearest fountain, louder as you come up to it and from the side it stands on
  function water(p, up) {
    if (!splash) return;
    let best = 0, at = null;
    for (const f of fountains) {
      const v = f.level*ramp(Math.hypot(p.x-f.x, p.z-f.z, (p.y-1.5-f.y)*1.5), 2.5, 30)**2;
      if (v > best) { best = v; at = f; }
    }
    splash.gain.setTargetAtTime(on && !api.indoor?.() ? .56*best*up : 0, ctx.currentTime, .25);
    if (!at) return;
    const m = api.camera.matrixWorld.elements, dx = at.x-p.x, dz = at.z-p.z, d = Math.hypot(dx, dz) || 1;
    splashSide.pan.setTargetAtTime((dx*m[0]+dz*m[2])/d*Math.min(1, d/5)*.75, ctx.currentTime, .15);
  }
  function loop(name) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); beds[name] = g;
    get(name).then(buffer => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.loopStart = .1; s.loopEnd = buffer.duration-.15; s.connect(g); s.start(); });
  }
  // a short piece of a recording, from a random place in it, from one side or the other
  function call(name, length, volume) {
    const buffer = shots[name];
    if (!buffer || volume < .02) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), side = ctx.createStereoPanner(), t = ctx.currentTime, len = Math.min(length, buffer.duration);
    s.buffer = buffer; side.pan.value = Math.random()*1.4-.7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t+.25); g.gain.setValueAtTime(volume, t+len-.5); g.gain.linearRampToValueAtTime(0, t+len);
    s.connect(g).connect(side).connect(ctx.destination); s.start(t, Math.random()*(buffer.duration-len), len); fired[name] = (fired[name] || 0)+1;
  }
  function now_and_then(name, lo, hi, volume, length) {               // every lo to hi seconds while it can be heard
    if (volume < .02) return;
    due[name] ||= performance.now() + 1000*(lo*.3 + Math.random()*lo);
    if (performance.now() < due[name]) return;
    due[name] = performance.now() + 1000*(lo + Math.random()*(hi-lo));
    call(name, length, volume*(.7+Math.random()*.3));
  }
  function treeDistance(x, z) {
    if (!trees) return 1e9;
    if (!treesAt || Math.hypot(x-treesAt[0], z-treesAt[1]) > 1) {
      treesAt = [x, z]; let d = 1e9;
      for (const t of trees) d = Math.min(d, Math.hypot(x-t[1], z-t[2]));
      treesNear = d;
    }
    return treesNear;
  }
  function town(p, up, streets) {
    const inside = !!api.indoor?.(), out = inside ? 0 : up, day = on && mode() === 'day', dusk = on && mode() === 'dusk';
    const market = ramp(Math.hypot(p.x-MARKET[0], p.z-MARKET[1]), 18, 85);
    const set = (name, v) => beds[name]?.gain.setTargetAtTime(v, ctx.currentTime, .5);
    set('shoppers', day ? .09*streets*out : 0);
    set('birds', day ? .55*ramp(treeDistance(p.x, p.z), 4, 22)*out : 0);
    set('diners', dusk ? .6*market*out : 0);
    set('murmur', (day || dusk) && inside ? .3 : 0);
    if (document.hidden) return;
    if (day) { now_and_then('children', 22, 55, .22*streets*out, 6); now_and_then('pigeons', 6, 16, .5*market*out, 3); }
    if (dusk) { now_and_then('pigeons', 35, 90, .35*market*out, 2.5); now_and_then('wings', 25, 70, .5*market*out, 2.2); }
  }
  const near = (x, z) => {                                     // 1 in the detailed streets, fading to 0 well away from them
    segments ||= api.data().roads.filter(r => STREETS.includes(r.name)).flatMap(r => r.p.slice(1).map((b, i) => [...r.p[i], ...b]));
    let d = 1e9;
    for (const [ax, az, bx, bz] of segments) {
      const dx = bx-ax, dz = bz-az, t = Math.min(1, Math.max(0, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      d = Math.min(d, Math.hypot(x-ax-dx*t, z-az-dz*t));
    }
    for (const [sx, sz, r] of SPOTS) d = Math.min(d, Math.max(0, Math.hypot(x-sx, z-sz)-r));
    return ramp(d, 8, 48);
  };
  const get = name => fetch(`sounds/${name}.mp3?v=${api.version}`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
  const play = () => { player.src = `sounds/${CAROLS[track]}.mp3?v=${api.version}`; player.play().catch(() => {}); };

  function start() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    voices = ctx.createGain(); music = ctx.createGain(); voices.gain.value = music.gain.value = 0;
    voices.connect(ctx.destination); music.connect(ctx.destination);
    player = new Audio(); player.preload = 'auto'; ctx.createMediaElementSource(player).connect(music);
    player.onended = () => { track = (track+1)%CAROLS.length; play(); };
    if (christmas()) play();
    organ = ctx.createGain(); organ.gain.value = 0;
    const walls = ctx.createBiquadFilter(); walls.type = 'lowpass'; walls.frequency.value = 3200;     // heard through the church walls
    organ.connect(walls).connect(ctx.destination);
    organPlayer = new Audio(); ctx.createMediaElementSource(organPlayer).connect(organ);
    organPlayer.onended = () => { piece = (piece+1)%ORGAN.length; organPlayer.src = ''; };
    get('voices').then(buffer => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.loopStart = .1; s.loopEnd = buffer.duration-.15; s.connect(voices); s.start(); });
    get('steps').then(buffer => { steps = buffer; });
    for (const name of ['shoppers', 'birds', 'diners', 'murmur']) loop(name);
    splash = ctx.createGain(); splash.gain.value = 0; splashSide = ctx.createStereoPanner(); splash.connect(splashSide).connect(ctx.destination);
    get('fountain').then(buffer => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.loopStart = .1; s.loopEnd = buffer.duration-.15; s.connect(splash); s.start(); });
    fetch('geodata/water.json', {cache: 'no-cache'}).then(r => r.json()).then(d => { fountains = Object.values(d).flat(); });
    for (const name of ['children', 'pigeons', 'wings']) get(name).then(b => { shots[name] = b; });
    // every tree: the measured ones, then the avenue by the Burggarten and the near slopes (baked as triangles)
    fetch(`geodata/trees/instances.json?v=${api.version}`).then(r => r.json()).then(async t => {
      const all = new Map(t.trees.map(v => [`${Math.round(v[1]/4)},${Math.round(v[2]/4)}`, [0, v[1], v[2]]]));
      for (const file of ['trees0', 'tree-near']) {
        const a = new Float32Array(await fetch(`geodata/garden/${file}.bin?v=${api.version}`).then(r => r.arrayBuffer()));
        for (let i = 0; i < a.length; i += 5) all.set(`${Math.round(a[i]/4)},${Math.round(a[i+2]/4)}`, [0, a[i], a[i+2]]);
      }
      trees = [...all.values()]; treesAt = null;
    });
  }

  function footstep(volume) {
    if (!steps) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    step = [1, 2, 3, 4, 6][Math.floor(Math.random()*5)];           // the clips with one footfall each
    s.buffer = steps; s.playbackRate.value = .93+Math.random()*.14; g.gain.value = volume*(.8+Math.random()*.3);
    g.gain.setValueAtTime(g.gain.value, ctx.currentTime+.07); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime+.27);     // a short crunch
    s.connect(g).connect(ctx.destination); s.start(0, step*.6+.02, .3); played++;
  }

  function update() {
    if (!ctx) return;
    const p = api.position, up = ramp(p.y-api.terrain(p.x, p.z), 4, 60);    // quieter when flying high
    const streets = near(p.x, p.z), zone = on && christmas() ? streets : 0;
    town(p, up, streets); water(p, up);
    const out = Math.hypot(p.x-CENTRE[0], p.z-CENTRE[1]), church = api.indoor?.() ? 1 : ramp(Math.hypot(p.x-CHURCH[0], p.z-CHURCH[1]), 30, 75);
    const carols = on && christmas() ? Math.max(ramp(out, 30, 140), zone*.1)*(1-church) : 0;
    const crowd = zone*(.25+.75*ramp(out, 20, 120))*(1-.75*church)*(api.indoor?.() ? 0 : 1);       // busiest on the square, quieter down the streets
    const playing = on && christmas() ? church*up : 0;
    voices.gain.setTargetAtTime(.55*crowd*up, ctx.currentTime, .4);
    organ.gain.setTargetAtTime(.75*playing, ctx.currentTime, .5);
    if (playing > .02 && organPlayer.paused) { if (!organPlayer.getAttribute('src')) organPlayer.src = `sounds/${ORGAN[piece]}.mp3?v=${api.version}`; organPlayer.play().catch(() => {}); }
    else if (playing <= .02 && !organPlayer.paused && organ.gain.value < .02) organPlayer.pause();
    music.gain.setTargetAtTime(.6*carols*up, ctx.currentTime, .4);
    const moved = last ? Math.hypot(p.x-last.x, p.z-last.z) : 0; last = {x: p.x, z: p.z};
    if (!on || mode() !== 'snow' || document.hidden || p.y-api.terrain(p.x, p.z) > 2.6 || moved > 4) { walked = 0; return; }
    const quiet = 1-Math.max(zone, carols, church);
    walked += moved;
    if (walked > .7 && performance.now()-lastStep > 600) { walked = 0; lastStep = performance.now(); if (quiet > .05) footstep(.55*quiet); }
  }

  const button = document.createElement('button'); button.type = 'button'; button.id = 'soundButton';
  const css = document.createElement('style');
  css.textContent = '#soundButton{background:#ffffff0d;color:#e9eee9;border:1px solid #ffffff2b;border-radius:6px;padding:.55em .8em;font:inherit;font-size:.82rem;cursor:pointer;white-space:nowrap;margin-left:.6rem}#soundButton.active{background:#d8b45f;border-color:#d8b45f;color:#1d2a27;font-weight:650}';
  document.head.append(css);
  const TITLES = {day: 'Shoppers, children, birds and pigeons; a murmur inside St. Jakob', dusk: 'Diners around the Marktplatz, pigeons and wings'};
  const show = () => { button.textContent = on ? '♪ Sound on' : '♪ Sound off'; button.classList.toggle('active', on); button.title = TITLES[mode()] || 'Band, church organ, voices and footsteps in the snow'; };
  button.onclick = () => {
    button.blur(); on = !on; show();
    if (on) { start(); ctx.resume(); if (christmas() && player.paused) play(); timer ||= setInterval(update, 100); }
    else if (ctx) { update(); player.pause(); organPlayer.pause(); ctx.suspend(); clearInterval(timer); timer = 0; }
  };
  document.querySelector('.scenes').after(button);
  document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; if (document.hidden) { ctx.suspend(); player.pause(); organPlayer.pause(); } else { ctx.resume(); if (christmas()) player.play().catch(() => {}); } });
  const about = document.querySelector('#infoDialog');
  if (about) about.insertAdjacentHTML('beforeend', '<p>Town sounds: free recordings of shoppers, children, birds, pigeons, diners and a murmuring congregation, and the water of the fountains (Red Library, CC0). <a href="sounds/CREDITS.txt" target="_blank">Full credits</a></p>');
  if (about) about.insertAdjacentHTML('beforeend', '<p>Christmas sounds: traditional carols arranged for this walkthrough, played with the GeneralUser GS instruments; bells by Dan Guillano (CC0); crowd and snow from the Red Library (CC0). <a href="sounds/CREDITS.txt" target="_blank">Full credits</a></p>');
  show();
  api.sound = {changed: () => {
      show();
      if (!ctx || !on) return;
      for (const k in due) delete due[k];
      if (christmas()) { if (player.paused) play(); } else { player.pause(); organPlayer.pause(); }
      update();
    },
    state: () => ({fountain: splash?.gain.value, pan: splashSide?.pan.value, fountains: fountains.length, fired, beds: Object.fromEntries(Object.entries(beds).map(([k, g]) => [k, +g.gain.value.toFixed(3)])), loaded: Object.keys(shots), trees: trees?.length, on, ctx: ctx?.state, voices: voices?.gain.value, music: music?.gain.value, organ: organ?.gain.value, playing: player && !player.paused, track: player?.currentTime, steps: !!steps, played})};
  window.__sound = api.sound;
}
