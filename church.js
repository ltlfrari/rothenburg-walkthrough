// Inside St. Jakob. The room is made in code; altars, coloured windows, organ and choir stalls are cut from
// photographs (church/CREDITS.txt). Sizes are estimates from those photographs, not a measured survey.
// Local coordinates: u = metres east along the church, v = metres south of its middle line, y = above the floor.
import {tr} from './i18n.js?v=51b29d15';
import * as THREE from './vendor/three.module.js';

const O = [-52.6, -29.1], D = [.9867, -.1625], S = [.1625, .9867];          // the church's axis in the town
const world = (u, v) => [O[0] + D[0]*u + S[0]*v, O[1] + D[1]*u + S[1]*v];
const local = (x, z) => [(x-O[0])*D[0] + (z-O[1])*D[1], (x-O[0])*S[0] + (z-O[1])*S[1]];
const DOOR = [-6.75, -19.45];                                               // front of the carved south porch
const FACE_IN = .163, EAST = -1.408;                                        // headings: north, and east up the church
export const ENTRANCE = {stand: [DOOR[0] + S[0]*7.5, DOOR[1] + S[1]*7.5], look: DOOR};
const PLAN = [[-4,-3],[0,-5.6],[4,-5.6],[4,-11.2],[50,-11.2],[50,-5.8],[73,-5.8],[77,-2.8],[77,2.8],[73,5.8],[50,5.8],[50,11.2],[4,11.2],[4,5.6],[0,5.6],[-4,3]];
const PIERS = [14, 21.2, 28.4, 35.6, 42.8, 50], PEWS = [[22, 37], [41.6, 45.6]], GALLERY = 7.5, TREE_U = 51, TREE_V = 3.7, DOOR_U = 39.2;

let doorIn = null, doorOut = null, background = null, api, inside = false, room = null, floorY = 0, level = 0, last = null, flyButton = null;
export const isInside = () => inside;

// ---- walking ------------------------------------------------------------------------------------------------
function floorAt(u, v, y) {
  if (u < 14) return y > 4 ? GALLERY : 0;
  if (u < 26 && v < -8.9) return (26-u)/12*GALLERY;                           // the stair up to the gallery
  if (u > 69) return .54;
  return u > 68 ? .36 : u > 67 ? .18 : 0;
}
function inPlan(u, v) {
  let hit = false, near = 1e9;
  for (let i = 0, j = PLAN.length-1; i < PLAN.length; j = i++) {
    const [ax, ay] = PLAN[i], [bx, by] = PLAN[j];
    if ((ay > v) !== (by > v) && u < (bx-ax)*(v-ay)/(by-ay) + ax) hit = !hit;
    const t = Math.max(0, Math.min(1, ((u-ax)*(bx-ax) + (v-ay)*(by-ay)) / ((bx-ax)**2 + (by-ay)**2)));
    near = Math.min(near, Math.hypot(u-ax-(bx-ax)*t, v-ay-(by-ay)*t));
  }
  return hit && near > .4;
}
const box = (u, v, u0, u1, v0, v1) => u > u0-.3 && u < u1+.3 && v > v0-.3 && v < v1+.3;
function solid(u, v, y) {
  if (!inPlan(u, v)) return true;
  if (y > 4 && u < 14.1) return box(u, v, 11.4, 14, -3, 3) || box(u, v, -2.2, .2, -2.4, 2.4);      // organ, altar
  for (const pu of PIERS) if (Math.hypot(u-pu, Math.abs(v)-5.6) < .95) return true;
  if (Math.hypot(u-14, v) < .7) return true;
  if ((mood === 'night' || mood === 'snow') && Math.hypot(u-TREE_U, Math.abs(v)-TREE_V) < 1.35) return true;        // the Christmas trees
  for (const [a, b] of PEWS) if (box(u, v, a, b, -4.7, -.9) || box(u, v, a, b, .9, 4.7)) return true;
  if (u > 52.5 && u < 66.5 && Math.abs(v) > 4.1) return true;                                       // choir stalls
  if (box(u, v, 43.7, 46.4, -5.4, -5)) return true;                                                 // pulpit stair
  if (Math.hypot(u-57, v) < 1) return true;                                                         // font
  if (box(u, v, 71.6, 74, -3.6, 3.6)) return true;                                                  // high altar
  if (box(u, v, 48.8, 50, 6.8, 10.2)) return true;                                                  // Mary altar
  if (Math.hypot(u-42.8, v+4.6) < 1.1) return true;                                                 // pulpit
  return false;
}
function place(u, v) {
  const [x, z] = world(u, v);
  api.position.set(x, floorY + level + 1.7, z);
  last = [x, z];
}
async function enter() {
  if (inside) return;
  inside = true;
  api.stop();
  floorY = api.terrain(DOOR[0], DOOR[1]); level = 0;
  if (!room) { room = build(); room.traverse(o => o.layers.set(1)); }
  room.position.set(O[0], floorY, O[1]);
  api.walk();
  api.camera.layers.set(1);
  background = api.scene.background; api.scene.background = new THREE.Color(0x8f877a);
  setMood();
  place(DOOR_U, 9.4);
  api.turn(FACE_IN, .14);
  flyButton.disabled = true; flyButton.title = 'No flying inside the church';
  flyButton.style.opacity = .4; flyButton.style.cursor = 'not-allowed';
  api.invalidate(); api.sound?.changed();
}
function leave(toDoor) {
  if (!inside) return;
  inside = false;
  api.camera.layers.set(0);
  api.scene.background = background;
  flyButton.disabled = false; flyButton.title = ''; flyButton.style.opacity = ''; flyButton.style.cursor = '';
  if (toDoor) {
    const x = DOOR[0] + S[0]*3.2, z = DOOR[1] + S[1]*3.2;
    api.position.set(x, api.terrain(x, z) + 1.72, z);
    api.turn(FACE_IN + Math.PI, .02);
  }
  api.invalidate(); api.sound?.changed();
}
// called for every walking step: true when the church has dealt with it
export function walk(dx, dz) {
  if (!inside) {
    const x = api.position.x + dx, z = api.position.z + dz;
    if (Math.hypot(x-DOOR[0], z-DOOR[1]) < 1.7 && dx*S[0] + dz*S[1] < 0 && api.mode() === 'walk') { enter(); return true; }
    return false;
  }
  const n = Math.ceil(Math.hypot(dx, dz)/.12) || 1;
  let [u, v] = local(api.position.x, api.position.z);
  const du = (dx*D[0] + dz*D[1])/n, dv = (dx*S[0] + dz*S[1])/n;
  const free = (a, b) => Math.abs(floorAt(a, b, level) - level) <= .45 && !solid(a, b, level);
  for (let i = 0; i < n; i++) {
    if (dv > 0 && level < 1 && v + dv > 10.3 && Math.abs(u-DOOR_U) < 1.4) { leave(true); return true; }
    if (free(u+du, v+dv)) { u += du; v += dv; }
    else if (free(u+du, v)) u += du;
    else if (free(u, v+dv)) v += dv;
    level = floorAt(u, v, level);
  }
  place(u, v);
  return true;
}
export function tick(now) {                                          // the town list, map or a route moved us elsewhere
  if (inside && mood === 'snow' && now - drawn > 60) { drawn = now; for (const side of ['sun', 'shade']) paneMap('snow', side).userData.draw(now/1000); }
  if (inside && last && Math.hypot(api.position.x-last[0], api.position.z-last[1]) > .05) leave(false);
}

// ---- drawing the room ---------------------------------------------------------------------------------------
const loader = new THREE.TextureLoader();
function picture(name, w, h, opts = {}) {
  const t = loader.load(`church/${name}.webp?v=${api.version}`, () => api.invalidate());
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.name = name;
  if (opts.repeat) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(opts.repeat, 1); }
  const m = new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, alphaTest: .5, fog: false, color: opts.color ?? 0xffffff, userData: {noGrade: true}});
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
function canvas(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
let seed = 11;
const random = () => (seed = (seed*16807) % 2147483647) / 2147483647;
const mottled = (base, spread, lines) => (g, w, h) => {
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const s = random() < .5 ? 255 : 0;
    g.fillStyle = `rgba(${s},${s},${s},${random()*spread})`;
    g.beginPath(); g.arc(random()*w, random()*h, 1 + random()*9, 0, 7); g.fill();
  }
  lines?.(g, w, h);
};
// light baked into the corners of every shape: brighter from the south windows, dimmer under things
const LIGHT = new THREE.Vector3(.25, .55, .8).normalize();
function shade(geo, tint = 0xffffff, bright = 1) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal, p = geo.attributes.position, col = new Float32Array(p.count*3), c = new THREE.Color(tint), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(n, i);
    const k = bright*(.56 + .34*Math.abs(v.dot(LIGHT)) + .12*Math.min(1, Math.max(0, p.getY(i)/15)));
    col.set([c.r*k, c.g*k, c.b*k], i*3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const solidMat = map => new THREE.MeshBasicMaterial({map, vertexColors: true, side: THREE.DoubleSide, fog: false, userData: {noGrade: true}});

function build() {
  const g = new THREE.Group();
  const plaster = solidMat(canvas(512, 512, mottled('222,214,196', .045), .22, .22));
  const stone = solidMat(canvas(512, 512, mottled('205,196,176', .07, (c, w, h) => {
    c.strokeStyle = 'rgba(90,80,65,.35)'; c.lineWidth = 2;
    for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }), 1, 4));
  const grain = base => solidMat(canvas(512, 512, mottled(base, .035, (c, w, h) => {     // fine, straight oak grain
    for (let i = 0; i < 420; i++) { const x = random()*w, y = random()*h; c.strokeStyle = random() < .7 ? 'rgba(45,28,14,.22)' : 'rgba(255,225,185,.14)'; c.lineWidth = 1 + random(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + random()*3 - 1.5, y + 30 + random()*90); c.stroke(); }
  })));
  const wood = grain('142,108,74'), pewWood = grain('104,82,62');
  const flags = solidMat(canvas(512, 512, mottled('150,142,128', .09, (c, w, h) => {
    c.strokeStyle = 'rgba(60,54,46,.6)'; c.lineWidth = 3;
    for (let r = 0; r < 6; r++) for (let x = (r%2)*60; x <= w + 120; x += 120) c.strokeRect(x-120, r*h/6, 120, h/6);
  }), .28, .28));
  const add = (geo, mat, tint, bright) => { const m = new THREE.Mesh(shade(geo, tint, bright), mat); g.add(m); return m; };
  const block = (u0, u1, y0, y1, v0, v1, mat, tint, bright) => {
    const geo = new THREE.BoxGeometry(u1-u0, y1-y0, v1-v0); geo.translate((u0+u1)/2, (y0+y1)/2, (v0+v1)/2);
    if (mat === flags) { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)); }
    return add(geo, mat, tint, bright);
  };

  // floor, choir steps and walls
  const flat = (pts, y) => { const s = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))); const geo = new THREE.ShapeGeometry(s); geo.rotateX(Math.PI/2); geo.translate(0, y, 0); return geo; };
  add(flat(PLAN, 0), flags);
  [[67, .18], [68, .36], [69, .54]].forEach(([u, y]) => block(u, u === 69 ? 73 : u+1, 0, y, -5.75, 5.75, flags, 0xd8d0c0));
  add(flat([[73,-5.8],[77,-2.8],[77,2.8],[73,5.8]], .54), flags);
  for (let i = 0; i < PLAN.length; i++) {
    const [au, av] = PLAN[i], [bu, bv] = PLAN[(i+1) % PLAN.length], len = Math.hypot(bu-au, bv-av);
    const geo = new THREE.PlaneGeometry(len, 23, Math.ceil(len/2), 8); geo.rotateY(-Math.atan2(bv-av, bu-au)); geo.translate((au+bu)/2, 11.5, (av+bv)/2);
    add(geo, plaster);
  }

  // pointed arches: a wall from (a to b) with the arch-shaped opening cut out underneath
  const arch = (a, b, spring, apex, top, thick = .7) => {
    const s = new THREE.Shape(), m = (a+b)/2;
    s.moveTo(a, spring); s.quadraticCurveTo(a + (m-a)*.12, apex - (apex-spring)*.18, m, apex);
    s.quadraticCurveTo(b - (b-m)*.12, apex - (apex-spring)*.18, b, spring);
    s.lineTo(b, top); s.lineTo(a, top); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {depth: thick, bevelEnabled: false, curveSegments: 14}); geo.translate(0, 0, -thick/2);
    return geo;
  };
  const rim = (a, b, spring, apex, tint = 0xcfc6b2, r = .14) => {             // the moulded stone edge of an arch
    const m = (a+b)/2, path = new THREE.CurvePath();
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(a, spring, 0), new THREE.Vector3(a + (m-a)*.12, apex - (apex-spring)*.18, 0), new THREE.Vector3(m, apex, 0)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(m, apex, 0), new THREE.Vector3(b - (b-m)*.12, apex - (apex-spring)*.18, 0), new THREE.Vector3(b, spring, 0)));
    return shade(new THREE.TubeGeometry(path, 32, r, 6), tint);
  };
  for (let i = 0; i+1 < PIERS.length; i++) for (const v of [-5.6, 5.6]) {
    const [a, b] = [PIERS[i], PIERS[i+1]];
    add(arch(a, b, 7.2, 11.4, 22.5), plaster).position.z = v;
    for (const off of [-.36, .36]) { const m = new THREE.Mesh(rim(a, b, 7.2, 11.4), stone); m.position.z = v + off; g.add(m); }
  }
  for (const v of [-5.6, 5.6]) add(arch(4, 14, 11.5, 15.6, 22.5, .5), plaster).position.z = v;
  for (const u of PIERS) for (const v of [-5.6, 5.6]) {                        // clustered piers
    add(new THREE.CylinderGeometry(.55, .55, 16, 8).translate(u, 8, v), stone);
    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(.17, .17, 17, 8).translate(u + Math.cos(k*Math.PI/2)*.58, 8.5, v + Math.sin(k*Math.PI/2)*.58), stone, 0xf2ecdf);
    add(new THREE.CylinderGeometry(.78, .9, .7, 8).translate(u, .35, v), stone, 0xd5ccb8);
  }
  { const m = add(arch(-5.6, 5.6, 14, 19.5, 22.5, .9).rotateY(Math.PI/2), plaster); m.position.x = 50;          // chancel arch
    const r = new THREE.Mesh(rim(-5.6, 5.6, 14, 19.5, 0xd9b4a4, .2), stone); r.rotation.y = Math.PI/2; r.position.x = 49.5; g.add(r); }

  // vaults with their ribs
  const profile = t => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2*t-1), 2)), .62);
  const ribStone = new THREE.MeshBasicMaterial({color: 0xb7a18e, fog: false, userData: {noGrade: true}});
  const ribRose = new THREE.MeshBasicMaterial({color: 0xb98676, fog: false, userData: {noGrade: true}});
  const vault = (u0, u1, v0, v1, spring, apex, rib, net = true) => {
    const height = (a, b) => spring + (apex-spring)*Math.max(profile(b), profile(a)*.96);
    const geo = new THREE.PlaneGeometry(1, 1, 16, 16), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i)+.5, b = p.getY(i)+.5; p.setXYZ(i, u0 + (u1-u0)*a, height(a, b), v0 + (v1-v0)*b); }
    geo.computeVertexNormals(); add(geo, plaster, 0xffffff, 1.04);
    const line = (a0, b0, a1, b1, r) => {
      const pts = [];
      for (let k = 0; k <= 14; k++) { const a = a0 + (a1-a0)*k/14, b = b0 + (b1-b0)*k/14; pts.push(new THREE.Vector3(u0 + (u1-u0)*a, height(a, b) - .06, v0 + (v1-v0)*b)); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5), rib));
    };
    line(0, 0, 1, 1, .09); line(0, 1, 1, 0, .09); line(0, 0, 0, 1, .12); line(1, 0, 1, 1, .12); line(0, .5, 1, .5, .05);
    if (net) { line(0, 0, .5, .72, .06); line(1, 0, .5, .72, .06); line(0, 1, .5, .28, .06); line(1, 1, .5, .28, .06); }
  };
  for (let i = 0; i+1 < PIERS.length; i++) {
    vault(PIERS[i], PIERS[i+1], -5.6, 5.6, 16, 22, ribRose);
    vault(PIERS[i], PIERS[i+1], -11.2, -5.6, 8.2, 11.8, ribStone, false);
    vault(PIERS[i], PIERS[i+1], 5.6, 11.2, 8.2, 11.8, ribStone, false);
  }
  for (const [a, b] of [[-4, 3], [3, 8.5], [8.5, 14]]) vault(a, b, -5.6, 5.6, 16, 22, ribRose);
  for (const s of [-1, 1]) vault(4, 14, s < 0 ? -11.2 : 5.6, s < 0 ? -5.6 : 11.2, 13, 16, ribStone, false);
  for (const [a, b] of [[50, 57], [57, 63.5], [63.5, 70], [70, 77]]) vault(a, b, -5.8, 5.8, 15.5, 21.6, ribRose);
  for (const u of [50, 57, 63.5, 70]) for (const v of [-5.62, 5.62]) add(new THREE.CylinderGeometry(.16, .16, 15.6, 8).translate(u, 7.8, v), stone);

  // windows: coloured in the east choir, clear leaded glass elsewhere
  const clear = canvas(256, 768, (c, w, h) => {
    c.fillStyle = '#e9f0ee'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6d7370'; c.lineWidth = 2;
    for (let y = 12; y < h; y += 24) for (let x = 12 + ((y/24) % 2 ? 12 : 0); x < w; x += 24) { c.beginPath(); c.arc(x, y, 11.5, 0, 7); c.stroke(); }
    c.fillStyle = '#b9ab90';
    for (const x of [0, w/3-5, 2*w/3-5, w-10]) c.fillRect(x, 0, 10, h);
    for (let y = h*.22; y < h; y += h*.19) c.fillRect(0, y, w, 6);
  });
  const pane = sunny => new THREE.MeshBasicMaterial({map: clear, side: THREE.DoubleSide, fog: false, userData: {noGrade: true, glass: sunny ? 'sun' : 'shade'}});
  const sunGlass = pane(true), shadeGlass = pane(false);
  const pointed = (w, h) => {
    const s = new THREE.Shape(); s.moveTo(-w/2, -h/2); s.lineTo(w/2, -h/2); s.lineTo(w/2, h/2 - w*.85);
    s.quadraticCurveTo(w*.42, h/2 - w*.25, 0, h/2); s.quadraticCurveTo(-w*.42, h/2 - w*.25, -w/2, h/2 - w*.85); s.closePath();
    const geo = new THREE.ShapeGeometry(s, 12), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i)/w + .5, p.getY(i)/h + .5);
    return geo;
  };
  const glass = (u, y, v, turn, w, h) => {
    const m = new THREE.Mesh(pointed(w, h), v > .5 || u < 0 ? sunGlass : shadeGlass); m.position.set(u, y, v); m.rotation.y = turn; g.add(m);
    const frame = new THREE.Mesh(shade(pointed(w+.4, h+.4), 0xc4b9a2), stone); frame.position.copy(m.position); frame.rotation.y = turn;
    frame.translateZ(-.02); g.add(frame); m.translateZ(.02);
  };
  for (let i = 0; i+1 < PIERS.length; i++) {
    const u = (PIERS[i]+PIERS[i+1])/2;
    for (const s of [-1, 1]) {
      const turn = s < 0 ? 0 : Math.PI;
      const altarBelow = s < 0 && Math.abs(u-31.8) < 3;                           // that window starts above the side altar
      if (!(s > 0 && Math.abs(u-DOOR_U) < 4) && !(s < 0 && u < 26)) glass(u, altarBelow ? 6.3 : 5.4, s*11.14, turn, 2.3, altarBelow ? 4.6 : 5.6);
      glass(u, 14.4, s*(5.6-.4), turn, 2.2, 5);                                   // clerestory, seen from the nave
    }
  }
  for (const s of [-1, 1]) { glass(9, 11, s*11.14, s < 0 ? 0 : Math.PI, 2.6, 6); glass(4.06, 11.6, s*8.4, Math.PI/2, 2, 5.4); }
  glass(-3.94, 13.5, 0, Math.PI/2, 3.4, 12);
  for (const s of [-1, 1]) glass(-2, 13.5, s*4.26, s < 0 ? .577 : Math.PI-.577, 2.4, 12);
  const lit = (name, u, y, v, turn, w, h) => { const m = picture(name, w, h); m.material.userData.stained = true; m.position.set(u, y, v); m.rotation.y = turn; m.translateZ(.04); g.add(m); };
  lit('window-1', 76.96, 11.5, 0, -Math.PI/2, 3.1, 15);
  lit('window-2', 74.97, 11.5, -4.28, -.93, 2.5, 15);
  lit('window-3', 74.97, 11.5, 4.28, -Math.PI+.93, 2.5, 15);
  [[55, 'window-2'], [61, 'window-3'], [67, 'window-1']].forEach(([u, name]) => {
    lit(name, u, 12.2, -5.76, 0, 1.9, 9.6); lit(name, u, 12.2, 5.76, Math.PI, 1.9, 9.6);
  });

  // choir: stalls with their painted shields, the font, and the high altar of 1466
  for (const s of [-1, 1]) {
    for (const u of [55.6, 62.7]) { const m = picture('stalls', 7.1, 5.3); m.position.set(u, 2.65, s*5.68); m.rotation.y = s < 0 ? 0 : Math.PI; g.add(m); }
    block(52.2, 66.2, 0, .75, s*4.5, s*4.7, wood, 0xffffff);
    block(52.2, 66.2, .75, .9, s*4.35, s*4.75, wood, 0xf0d8b8);
    block(52.2, 66.2, 0, .45, s*4.9, s*5.65, wood, 0xd8c0a0);
    for (let i = 0; i < 7; i++) { const m = picture(i%2 ? 'shield-2' : 'shield-1', .9, 1.2); m.position.set(53.4 + i*2, 6.35, s*5.72); m.rotation.y = s < 0 ? 0 : Math.PI; g.add(m); }
  }
  // the font: a stepped eight-sided foot, a clustered stem, a round carved bowl and a curved oak cover
  {
    const u = 57, ivory = 0xf0e6d2, deep = 0xcbbd9f, oak = 0xdfae7e;
    const lathe = (pts, sides) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), sides);
    const ring = (r, y, tube, mat, tint) => add(new THREE.TorusGeometry(r, tube, 8, 48).rotateX(Math.PI/2).translate(u, y, 0), mat, tint);
    const eight = (r0, r1, y0, y1, mat, tint) => add(new THREE.CylinderGeometry(r1, r0, y1-y0, 8, 1, false, Math.PI/8).translate(u, (y0+y1)/2, 0), mat, tint);
    eight(.6, .6, 0, .13, stone, ivory); eight(.5, .46, .13, .27, stone, deep); eight(.4, .34, .27, .34, stone, ivory);
    for (let i = 0; i < 16; i++) add(new THREE.ConeGeometry(.055, .16, 4).translate(u + Math.cos(i*Math.PI/8)*.51, .21, Math.sin(i*Math.PI/8)*.51), stone, ivory);
    add(new THREE.CylinderGeometry(.15, .17, .34, 24).translate(u, .51, 0), stone, deep);
    for (let i = 0; i < 8; i++) add(new THREE.CylinderGeometry(.033, .033, .34, 10).translate(u + Math.cos(i*Math.PI/4)*.18, .51, Math.sin(i*Math.PI/4)*.18), stone, ivory);
    ring(.21, .36, .028, stone, ivory); ring(.2, .67, .03, stone, ivory);
    const profile = [[.19,.67],[.28,.71],[.39,.77],[.47,.85],[.52,.94],[.55,1.03],[.56,1.1],[.57,1.16]];
    const carved = picture('font-bowl', 1, 1, {repeat: 6}); carved.material.map.wrapS = THREE.MirroredRepeatWrapping;
    carved.geometry = lathe(profile, 64); carved.position.set(u, 0, 0); g.add(carved);
    ring(.575, 1.165, .03, stone, ivory);
    add(lathe([[.57,1.16],[0,1.16]], 48).translate(u, 0, 0), stone, deep);
    eight(.63, .63, 1.19, 1.24, wood, oak); eight(.6, .52, 1.24, 1.29, wood, 0xf0c494);
    const cover = [[.5,1.29],[.4,1.33],[.27,1.4],[.17,1.5],[.11,1.62],[.075,1.76],[.055,1.9]];          // an ogee curve
    add(lathe(cover, 32).translate(u, 0, 0), wood, 0xc89468);
    for (let i = 0; i < 8; i++) {
      const c = Math.cos(i*Math.PI/4), n = Math.sin(i*Math.PI/4);
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cover.map(([r, y]) => new THREE.Vector3(u + c*(r+.012), y+.01, n*(r+.012)))), 24, .022, 6), wood, oak);
      add(new THREE.SphereGeometry(.035, 10, 8).translate(u + c*.52, 1.32, n*.52), wood, oak);
    }
    add(new THREE.SphereGeometry(.085, 16, 12).translate(u, 1.95, 0), wood, oak);
    block(u-.022, u+.022, 2.02, 2.32, -.022, .022, wood, oak); block(u-.022, u+.022, 2.18, 2.23, -.1, .1, wood, oak);
  }
  block(71.9, 73.1, .54, 1.74, -2.3, 2.3, stone, 0xe2c9a0);
  block(71.82, 73.1, 1.74, 1.86, -2.4, 2.4, stone, 0xfffdf6);
  { const m = picture('high-altar', 7.1, 5.7); m.position.set(73.2, 4.5, 0); m.rotation.y = -Math.PI/2; g.add(m); }
  for (const v of [-1.9, -1.3, 1.3, 1.9]) block(72.3, 72.42, 1.86, 2.5, v-.06, v+.06, plaster, 0xfff6dc, 1.3);

  // pews: shaped and panelled ends, a raked back with a rounded rail, seat, book ledge and foot board
  {
    const parts = [];
    const part = (geo, tint) => parts.push(shade(geo, tint));
    const plank = (du, y, w, h, v0, v1, tint, rake = 0) => { const geo = new THREE.BoxGeometry(w, h, v1-v0); geo.rotateZ(rake); geo.translate(du, y, (v0+v1)/2); part(geo, tint); };
    const half = 1.84;
    for (const s of [-1, 1]) {
      const end = new THREE.Shape();                                            // the bench end, seen from the aisle
      end.moveTo(-.1, 0); end.lineTo(.52, 0); end.lineTo(.52, .5); end.quadraticCurveTo(.5, .66, .34, .66);
      end.quadraticCurveTo(.15, .7, .14, .92); end.quadraticCurveTo(.16, 1.1, .03, 1.14); end.quadraticCurveTo(-.12, 1.12, -.1, .95); end.closePath();
      part(new THREE.ExtrudeGeometry(end, {depth: .06, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1}).translate(0, 0, s*half - .03), 0xc8a078);
      const panel = new THREE.Shape();                                          // a sunk pointed panel on each end
      panel.moveTo(-.02, .1); panel.lineTo(.4, .1); panel.lineTo(.4, .4); panel.quadraticCurveTo(.36, .55, .19, .6); panel.quadraticCurveTo(.02, .55, -.02, .4); panel.closePath();
      part(new THREE.ShapeGeometry(panel).translate(0, 0, s*(half + .046)), 0x7d5a40);
      part(new THREE.SphereGeometry(.055, 10, 8).translate(.02, 1.18, s*half), 0xdab48a);
      plank(.21, .05, .72, .1, s*half - .07, s*half + .07, 0x9a7656);
    }
    plank(.22, .46, .44, .045, -half, half, 0xd2ab82);                            // seat
    plank(.44, .47, .03, .07, -half, half, 0xb48c66);                             // its front lip
    for (const [y, h] of [[.64, .2], [.87, .2]]) plank(.035 - (y-.64)*.2, y, .035, h, -half, half, 0xb9916a, .2);
    part(new THREE.CylinderGeometry(.038, .038, half*2, 10).rotateX(Math.PI/2).translate(-.03, 1.04, 0), 0xdcb890);
    plank(-.13, .84, .17, .03, -half, half, 0xa8825f, -.18);                       // book ledge for the row behind
    plank(.02, .22, .05, .44, -.04, .04, 0x8a6a4e);                                // middle leg
    plank(-.16, .1, .12, .04, -half, half, 0x8a6a4e, .25);                         // foot board
    const merged = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const all = parts.map(p => (p.index ? p.toNonIndexed() : p).attributes[name].array);
      const out = new Float32Array(all.reduce((n, a) => n + a.length, 0)); let at = 0;
      for (const a of all) { out.set(a, at); at += a.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(out, size));
    }
    const rows = [];
    for (const [from, to] of PEWS) for (let u = from + .35; u < to - .4; u += 1.02) for (const s of [-1, 1]) rows.push([u, s*2.78]);   // with a way across by the door
    const pews = new THREE.InstancedMesh(merged, pewWood, rows.length), at = new THREE.Matrix4();
    rows.forEach(([u, v], i) => pews.setMatrixAt(i, at.makeTranslation(u, 0, v)));
    pews.computeBoundingSphere(); g.add(pews);
  }

  // the pulpit on its pier: an eight-sided carved drum on a stepped foot, its stair, and the sounding board above
  {
    const u = 42.8, v = -4.6, oak = 0xd9ae84, dark = 0x9a7458;
    const panel = picture('pulpit-panel', .62, 1.18);
    const octagon = (r0, r1, y0, y1, tint = oak) => add(new THREE.CylinderGeometry(r1, r0, y1-y0, 8, 1, false, Math.PI/8).translate(u, (y0+y1)/2, v), wood, tint);
    const spike = (x, y, z, r, h, tint = oak, down = false) => { const geo = new THREE.ConeGeometry(r, h, 6); if (down) geo.rotateX(Math.PI); add(geo.translate(x, y + (down ? -h/2 : h/2), z), wood, tint); };
    const post = (x, y0, y1, z, r, tint = oak) => add(new THREE.CylinderGeometry(r, r, y1-y0, 6).translate(x, (y0+y1)/2, z), wood, tint);
    const ring = (r, i, turn = 0) => [u + Math.sin(i*Math.PI/4 + turn)*r, v + Math.cos(i*Math.PI/4 + turn)*r];
    // foot, stem and the corbelled underside
    octagon(.34, .26, 0, .22, dark); octagon(.17, .17, .22, 1.25); octagon(.2, .34, 1.25, 1.55); octagon(.34, .52, 1.55, 1.82, dark);
    octagon(.52, .78, 1.82, 2.08); octagon(.8, .99, 2.08, 2.24, dark); octagon(1.02, 1.02, 2.24, 2.34);
    for (let i = 0; i < 24; i++) spike(u + Math.sin(i*Math.PI/12)*.93, 2.14, v + Math.cos(i*Math.PI/12)*.93, .045, .17, oak, true);
    // the drum: a carved panel on every face, a little shaft at every corner
    octagon(.88, .88, 2.34, 3.66, dark); octagon(.98, .98, 3.66, 3.74); octagon(1.05, 1.05, 3.74, 3.84, 0xe8c098); octagon(.97, .97, 2.34, 2.44);
    const face = .88*Math.cos(Math.PI/8) + .008;
    for (let i = 0; i < 8; i++) {
      const m = panel.clone(); m.position.set(u + Math.sin(i*Math.PI/4)*face, 3.04, v + Math.cos(i*Math.PI/4)*face); m.rotation.y = i*Math.PI/4; g.add(m);
      const [x, z] = ring(.93, i, Math.PI/8);
      post(x, 2.34, 3.66, z, .045, 0xe6bd94); spike(x, 3.84, z, .045, .2);
    }
    // the stair up to it: a closed flight on a sloping beam, with a carved rail of pointed openings
    {
      const x0 = u + 3.45, x1 = u + .85, rise = 2.34, steps = 9, dx = (x0-x1)/steps, dy = rise/steps, slope = rise/(x0-x1);
      const near = v - .36, far = v - .84, line = x => (x0-x)*slope;                    // beside the pier, clear of the pews
      const slab = (shape, z0, depth, tint) => add(new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false}).translate(0, 0, z0), wood, tint);
      const flight = new THREE.Shape(); flight.moveTo(x0, 0);
      for (let k = 0; k < steps; k++) { flight.lineTo(x0 - k*dx, (k+1)*dy); flight.lineTo(x0 - (k+1)*dx, (k+1)*dy); }
      flight.lineTo(x1, rise - .34); flight.lineTo(x0 - .34/slope, 0); flight.closePath();
      slab(flight, far, near - far, 0xb98a64);
      for (let k = 0; k < steps; k++) block(x0 - (k+1)*dx, x0 - k*dx + .04, (k+1)*dy, (k+1)*dy + .035, far - .02, near + .02, wood, 0xe6bd94);   // treads
      const rail = new THREE.Shape(); rail.moveTo(x0, line(x0) + .1); rail.lineTo(x1, line(x1) + .1); rail.lineTo(x1, line(x1) + .92); rail.lineTo(x0, line(x0) + .92); rail.closePath();
      for (let k = 0; k < steps; k++) {
        const c = x0 - (k+.5)*dx, w = dx*.3, foot = line(c) + .3, hole = new THREE.Path();
        hole.moveTo(c + w, foot); hole.lineTo(c + w, foot + .26); hole.quadraticCurveTo(c + w*.8, foot + .4, c, foot + .46);
        hole.quadraticCurveTo(c - w*.8, foot + .4, c - w, foot + .26); hole.lineTo(c - w, foot); hole.closePath(); rail.holes.push(hole);
      }
      slab(rail, near - .05, .05, oak);
      for (const [from, to, thick] of [[.92, 1.0, .1], [.08, .16, .08]]) {             // hand rail and base moulding
        const s_ = new THREE.Shape(); s_.moveTo(x0, line(x0) + from); s_.lineTo(x1, line(x1) + from); s_.lineTo(x1, line(x1) + to); s_.lineTo(x0, line(x0) + to); s_.closePath();
        slab(s_, near - .025 - thick/2, thick, 0xe8c098);
      }
      for (const [x, y] of [[x0 + .06, 0], [x1, rise]]) {                              // newel posts with pointed caps
        block(x - .06, x + .06, y, y + 1.15, near - .085, near + .035, wood, dark);
        spike(x, y + 1.15, near - .025, .09, .22, oak);
      }
      block(x1 + .02, x1 + .14, 0, rise - .2, far + .16, near - .16, wood, dark);       // the post that carries the top
    }
    // back board on the pier, then the sounding board with its gables, pinnacles and openwork spire
    block(u-.55, u+.55, 3.84, 5.55, v-.62, v-.52, wood, dark);
    octagon(1.12, 1.12, 5.55, 5.63, dark); octagon(1.2, 1.2, 5.63, 5.74, 0xe8c098);
    for (let i = 0; i < 8; i++) {
      const gable = new THREE.Shape(); gable.moveTo(-.44, 0); gable.lineTo(0, .78); gable.lineTo(.44, 0); gable.closePath();
      const hole = new THREE.Path(); hole.moveTo(-.25, .1); hole.quadraticCurveTo(-.14, .4, 0, .48); hole.quadraticCurveTo(.14, .4, .25, .1); hole.closePath(); gable.holes.push(hole);
      const r = 1.2*Math.cos(Math.PI/8), turn = i*Math.PI/4;
      add(new THREE.ExtrudeGeometry(gable, {depth: .07, bevelEnabled: false}).rotateY(turn).translate(u + Math.sin(turn)*(r-.07), 5.74, v + Math.cos(turn)*(r-.07)), wood, oak);
      spike(u + Math.sin(turn)*(r-.03), 6.5, v + Math.cos(turn)*(r-.03), .05, .24);
      const [x, z] = ring(1.17, i, Math.PI/8);
      post(x, 5.74, 6.5, z, .045); spike(x, 6.5, z, .08, .42); spike(x, 5.55, z, .07, .26, dark, true);
    }
    for (const [r, y0, y1, n] of [[.6, 5.74, 7.3, 8], [.42, 7.3, 8.6, 8], [.24, 8.6, 9.7, 4]]) {
      for (let i = 0; i < n; i++) { const [x, z] = ring(r, i*8/n, Math.PI/8); post(x, y0, y1, z, .03); spike(x, y1, z, .055, .38); }
      octagon(r*1.12, r*1.12, y1-.08, y1); post(u, y0, y1, v, .07, dark);
    }
    spike(u, 9.7, v, .17, 1.5);
  }

  // side altars
  { const m = picture('louis-altar', 2.7, 2.02); m.position.set(31.8, 2.17, -11.02); g.add(m); block(30.6, 33, 0, 1.15, -11.2, -10.5, stone, 0xe6dccb); }
  { const m = picture('mary-altar', 3, 6.5); m.position.set(49.55, 4.2, 8.5); m.rotation.y = -Math.PI/2; g.add(m); block(49, 49.9, 0, 1, 7.3, 9.7, stone, 0xe6dccb); }

  // west gallery on two arches, the organ at its front and Riemenschneider's Holy Blood altar behind it
  add(flat([[-4,-3],[0,-5.6],[4,-5.6],[4,-11.2],[14,-11.2],[14,11.2],[4,11.2],[4,5.6],[0,5.6],[-4,3]], GALLERY - .02), flags, 0xc8bca8);
  add(flat([[4,-11.2],[14,-11.2],[14,11.2],[4,11.2]], GALLERY - .45), plaster, 0xfff0d8);
  block(-.3, 0, 0, GALLERY - .45, -5.6, 5.6, plaster, 0xffe6bc);
  for (const [a, b] of [[-11.2, -6.1], [-5.1, -.35], [.35, 5.1], [6.1, 11.2]]) {
    const m = add(arch(a, b, 2.9, 5.9, GALLERY - .02, .6).rotateY(Math.PI/2), stone, 0xece4d2); m.position.x = 13.7;
    const r = new THREE.Mesh(rim(a, b, 2.9, 5.9, 0xbcb09a), stone); r.rotation.y = Math.PI/2; r.position.x = 14.02; g.add(r);
  }
  // the arch geometry runs south as -z after turning, so the openings mirror each other about the middle line
  for (const v of [-11.2, -5.6, 0, 5.6, 11.2]) block(13.4, 14, 0, GALLERY - .02, v - .5, v + .5, stone, 0xe8dfcc);
  // the railing stops short of the north wall, where the stair comes up
  for (const [from, to] of [[-8.9, -5.4], [-5.4, -1.6], [-1.6, 1.6], [1.6, 4.8], [4.8, 8], [8, 11.2]]) {
    const w = to - from, m = picture(from === -1.6 ? 'balustrade-mid' : 'balustrade', w, 1.15);
    m.position.set(14.05, GALLERY + .55, (from+to)/2); m.rotation.y = Math.PI/2; g.add(m);
    block(13.93, 14.12, GALLERY + 1.1, GALLERY + 1.2, from, to, stone, 0xe6ddc8);
  }
  block(13.9, 14.15, GALLERY, GALLERY + 1.35, -9.05, -8.85, stone, 0xe6ddc8);        // a post to end it
  { const m = picture('organ', 5.2, 10.8); m.position.set(14, GALLERY + 6.4, 0); m.rotation.y = Math.PI/2; g.add(m); }
  block(11.6, 13.9, GALLERY, GALLERY + 4.2, -2.6, 2.6, wood, 0xf2d4a8);
  block(12, 13.8, GALLERY + 4.2, GALLERY + 9, -1.9, 1.9, wood, 0xe8c898);
  block(-1.9, -.6, GALLERY, GALLERY + 1.05, -1.5, 1.5, stone, 0xe6dccb);
  { const m = picture('holy-blood', 4.6, 9.1); m.position.set(-1.2, GALLERY + 5.45, 0); m.rotation.y = Math.PI/2; g.add(m); }

  const glow = canvas(128, 128, c => {
    const f = c.createRadialGradient(64, 64, 2, 64, 64, 63); f.addColorStop(0, 'rgba(255,214,140,.95)'); f.addColorStop(.35, 'rgba(255,190,105,.4)'); f.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = f; c.fillRect(0, 0, 128, 128);
  });
  const lamp = new THREE.MeshBasicMaterial({map: glow, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, userData: {noGrade: true}});
  const glowAt = (u, y, v, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lamp); m.position.set(u, y, v); m.rotation.y = Math.PI/2; g.add(m); };
  [['painting-1', -2.8], ['painting-2', 2.8]].forEach(([name, v]) => {
    const m = picture(name, 1.35, 1.6); m.position.set(.1, 2.6, v); m.rotation.y = Math.PI/2; g.add(m); block(0, .06, 1.72, 3.48, v-.76, v+.76, wood, 0x6a4c34);
  });
  for (const v of [-4.4, -1.2, 1.2, 4.4]) { glowAt(.2, 2.7, v, 3.6); block(.12, .2, 2.55, 2.85, v-.05, v+.05, plaster, 0xfff0c8, 1.5); }

  // stairs up to the gallery, along the north wall
  for (let i = 0; i < 40; i++) {
    const u1 = 26 - i*.3, y = (i+1)*GALLERY/40;
    block(u1-.3, u1, y-.4, y, -11.18, -9, stone, 0xd8cfbc);
    block(u1-.17, u1-.13, y, y+.99, -9.02, -8.98, wood);                             // a baluster on every step
  }

  // the stair's sloping hand rail and the beam under the balusters, each one straight piece from foot to top
  for (const [lift, thick, wide] of [[1.02, .09, .09], [.02, .2, .12]]) {
    const geo = new THREE.BoxGeometry(Math.hypot(12, GALLERY), thick, wide); geo.rotateZ(Math.atan2(GALLERY, -12) - Math.PI);
    add(geo.translate(20 - .15, GALLERY/2 + .09 + lift, -9), wood, 0xe0b890);
  }
  block(25.8, 25.96, 0, 1.3, -9.08, -8.92, wood, 0xc89a70); block(13.94, 14.1, GALLERY, GALLERY + 1.3, -9.08, -8.92, wood, 0xc89a70);   // newel posts

  // the way out: the door under the south porch
  const doorway = door('Exit', 'St. Jakob', 2.6, 3.9);
  doorway.position.set(DOOR_U, 0, 11.12); doorway.rotation.y = Math.PI; g.add(doorway); doorIn = doorway;

  dimWestEnd(g);
  seasons(g);
  g.rotation.y = Math.atan2(-D[1], D[0]);
  g.traverse(o => { o.layers.set(1); o.userData.noCover = true; });
  api.scene.add(g);
  return g;
}

// The gallery end gets less daylight than the choir: stone, organ and balustrade there are toned down and warmed.
function dimWestEnd(g) {
  const p = new THREE.Vector3(), tone = u => { const t = Math.max(0, Math.min(1, (u-12)/24)); return [.56 + .44*t, .52 + .48*t, .45 + .55*t]; };
  g.updateMatrixWorld(true);
  for (const o of g.children) {
    if (!o.isMesh || o.isInstancedMesh) continue;
    const col = o.geometry.attributes.color;
    if (col && o.material.vertexColors) {
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrix);
        const k = tone(p.x); col.setXYZ(i, col.getX(i)*k[0], col.getY(i)*k[1], col.getZ(i)*k[2]);
      }
    } else if (/organ|balustrade/.test(o.material.map?.userData?.name || '')) o.material.color.setRGB(.66, .62, .55);
  }
}

// ---- a decorated fir: needled boughs round a dark core, glass baubles, straw stars, red bows, candles and lights
let fir = null;
function firParts() {
  if (fir) return fir;
  const needles = canvas(256, 256, (g, w, h) => {
    const twig = (x, y, a, len, width) => {
      const ex = x+Math.cos(a)*len, ey = y+Math.sin(a)*len;
      for (let i = 0; i < len*1.3; i++) { const t = random(), px = x+(ex-x)*t, py = y+(ey-y)*t, na = a+(random() < .5 ? 1 : -1)*(.5+random()*.8), l = width*(1-t*.6)*(.6+random()*.6);
        const v = random(); g.strokeStyle = `rgb(${120+v*95|0},${165+v*90|0},${115+v*75|0})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px+Math.cos(na)*l, py+Math.sin(na)*l); g.stroke(); }
    };
    twig(w/2, 0, Math.PI/2, h*.93, 34);
    for (let i = 0; i < 9; i++) { const y = 12+i*24, side = i%2 ? 1 : -1; twig(w/2, y, Math.PI/2+side*.85, 118-i*9, 22); twig(w/2, y+10, Math.PI/2-side*.95, 105-i*8, 20); }
  });
  const sheen = canvas(128, 128, c => {                              // a glass ball's highlight, needing no lamps
    const f = c.createRadialGradient(46, 42, 3, 64, 64, 66); f.addColorStop(0, '#ffffff'); f.addColorStop(.16, '#f2ece4'); f.addColorStop(.55, '#a59c92'); f.addColorStop(1, '#3a332e');
    c.fillStyle = f; c.fillRect(0, 0, 128, 128);
  });
  const basic = o => new THREE.MeshBasicMaterial({side: THREE.DoubleSide, fog: false, userData: {noGrade: true, keep: true}, ...o});
  const bough = new THREE.PlaneGeometry(1, 1); bough.translate(0, -.5, 0); bough.rotateX(-Math.PI/2);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i%2 ? .42 : 1, q = i*Math.PI/5+Math.PI/2; star[i ? 'lineTo' : 'moveTo'](Math.cos(q)*r, Math.sin(q)*r); }
  const bow = new THREE.Shape(); bow.moveTo(0, 0); bow.lineTo(-1, .55); bow.lineTo(-1, -.35); bow.lineTo(-.12, -.12); bow.lineTo(-.55, -1.3); bow.lineTo(-.2, -1.2);
  bow.lineTo(0, -.2); bow.lineTo(.2, -1.2); bow.lineTo(.55, -1.3); bow.lineTo(.12, -.12); bow.lineTo(1, -.35); bow.lineTo(1, .55); bow.closePath();
  const rays = [];                                                    // an eight-rayed straw star
  for (let i = 0; i < 4; i++) { const q = new THREE.PlaneGeometry(2, .14); q.rotateZ(i*Math.PI/4); rays.push(q.toNonIndexed().attributes.position.array); }
  const straw = new THREE.BufferGeometry(), all = new Float32Array(rays.reduce((n, a) => n+a.length, 0));
  rays.reduce((at, a) => (all.set(a, at), at+a.length), 0); straw.setAttribute('position', new THREE.BufferAttribute(all, 3));
  return fir = {
    bough, leaves: basic({map: needles, alphaTest: .35}), ball: new THREE.SphereGeometry(1, 16, 12),
    glass: new THREE.MeshMatcapMaterial({matcap: sheen, fog: false, userData: {noGrade: true, keep: true}}),
    star: new THREE.ShapeGeometry(star), bow: new THREE.ShapeGeometry(bow), straw, flat: basic({color: 0xffffff})
  };
}
function christmasTree(group, lights, u, v) {
  const P = firParts(), dummy = new THREE.Object3D(), tint = new THREE.Color();
  const H = 6.4, R = 1.55, radius = t => R*Math.pow(1-t, .85) + .1;
  const many = (geo, mat, list) => {                                    // list: [x, y, z, sx, sy, sz, rx, ry, rz, colour]
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, c], i) => {
      dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, rz, 'YXZ'); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      if (c !== undefined) m.setColorAt(i, typeof c === 'number' ? tint.setHex(c) : tint.setRGB(...c, THREE.SRGBColorSpace));
    });
    m.computeBoundingSphere(); group.add(m); return m;
  };
  const at = (t, a, out = 1) => [u + Math.sin(a)*radius(t)*out, .9 + t*(H-1.1), v + Math.cos(a)*radius(t)*out];
  const boughs = [];
  for (let i = 0; i < 900; i++) {
    const t = 1-Math.sqrt(1-random()*.985), a = i*2.39996 + random()*.4, r = radius(t);
    const len = .22 + r*.46, from = r - len*.82, shade = .3 + random()*.3 + (random() < .12 ? .25 : 0);
    boughs.push([u + Math.sin(a)*from, .95 + t*(H-1.15) + random()*.14 + .09, v + Math.cos(a)*from, len*.85, 1, len, .16 + random()*.5, a, random()*.7 - .35, [shade*.55, shade*.66, shade*.38]]);
  }
  many(P.bough, P.leaves, boughs);
  const core = new THREE.Mesh(new THREE.ConeGeometry(R*.6, H-1.4, 20, 1, true), P.flat.clone()); core.material.color.setHex(0x0f2415); core.material.userData = P.flat.userData; core.position.set(u, .9 + (H-1.4)/2, v); group.add(core);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, 1.1, 10), P.flat.clone()); trunk.material.color.setHex(0x3a2617); trunk.material.userData = P.flat.userData; trunk.position.set(u, .55, v); group.add(trunk);
  many(new THREE.CylinderGeometry(.5, .42, .5, 20), P.glass, [[u, .25, v, 1, 1, 1, 0, 0, 0, 0x8a2a22]]);           // the red tub
  many(new THREE.TorusGeometry(.5, .028, 8, 32), P.glass, [[u, .5, v, 1, 1, 1, Math.PI/2, 0, 0, 0xd8a838], [u, .08, v, .87, .87, 1, Math.PI/2, 0, 0, 0xd8a838]]);
  const balls = [], straws = [], bows = [];
  for (let i = 0; i < 150; i++) {
    const t = 1-Math.sqrt(1-random()*.92), a = i*2.39996 + 1.1, k = random() < .28 ? .095 : .062;
    balls.push([...at(t, a, .95 + random()*.1), k, k, k, 0, 0, 0, [0xc3101f, 0xc3101f, 0xc3101f, 0xe2a924, 0xe2a924, 0xdfe4ea][i%6]]);
  }
  many(P.ball, P.glass, balls);
  for (let i = 0; i < 60; i++) { const t = .03 + random()*.82, a = i*2.39996 + 3; const k = .1 + random()*.04; straws.push([...at(t, a, 1.06), k, k, k, 0, a, random()*3, 0xf0d488]); }
  many(P.straw, P.flat, straws);
  for (let i = 0; i < 26; i++) { const t = .06 + i/26*.8, a = i*2.39996 + 5, k = .13*(1 - t*.4); bows.push([...at(t, a, 1.08), k, k, k, 0, a, 0, 0xc81a22]); }
  many(P.bow, P.flat, bows);
  const wax = [];
  for (let i = 0; i < 36; i++) {                                        // real-looking candles sitting on the boughs
    const t = .04 + (i/36)*.84, a = i*2.39996 + .4, [x, y, z] = at(t, a, 1.04);
    wax.push([x, y + .07, z, 1, 1, 1, 0, 0, 0, 0xf6ead0]);
    lights.push({p: [x, y + .19, z], size: .13, kind: 1}); lights.push({p: [x, y + .19, z], size: .3, kind: 0, color: 0xffa64a});
  }
  many(new THREE.CylinderGeometry(.017, .017, .15, 8), P.flat, wax);
  for (let i = 0; i < 200; i++) { const t = i/200, a = t*Math.PI*2*6.5, [x, y, z] = at(t*.96, a, 1.03); lights.push({p: [x, y - Math.abs(Math.sin(a*3))*.07, z], size: i%7 === 3 ? .15+.015*(i%5) : .075, kind: i%7 === 3 ? 3 : 2, color: i%7 === 3 ? [0xfff6dc, 0x7fb8ff, 0xff7f9a, 0x8fffb0, 0xffb23c][(i/7|0)%5] : 0xffdf9a}); }
  many(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i%2 ? .15 : .36, q = i*Math.PI/5+Math.PI/2; s[i ? 'lineTo' : 'moveTo'](Math.cos(q)*r, Math.sin(q)*r); } return s; })(), {depth: .05, bevelEnabled: false}), P.glass,
    [[u, H + .12, v, 1, 1, 1, 0, -Math.PI/2, 0, 0xffd860]]);
  lights.push({p: [u - .08, H + .12, v], size: 1.1, kind: 0, color: 0xffd27a});
  const gifts = [], ribbons = [];
  for (let i = 0; i < 11; i++) {
    const a = i*.571 + random()*.3, d = .78 + random()*.4, k = .2 + random()*.2, x = u + Math.sin(a)*d, z = v + Math.cos(a)*d, turn = random()*3;
    gifts.push([x, k*.38, z, k, k*.76, k, 0, turn, 0, [0xa4262c, 0x1f5c41, 0xc9a25a, 0x2a4a80][i%4]]);
    ribbons.push([x, k*.38, z, k*1.03, k*.78, k*.14, 0, turn, 0, 0xf0d488], [x, k*.38, z, k*.14, k*.78, k*1.03, 0, turn, 0, 0xf0d488]);
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  many(cube, P.glass, gifts); many(cube, P.flat, ribbons);
}

// ---- the scene chosen at the top of the page, seen from inside ------------------------------------------------
let mood = 'day', extras = {};
const TONES = {                                  // what multiplies stone and wood, pictures, coloured glass, the dark
  day:   {stone: [1, 1, 1],       art: [1, 1, 1],       stained: [1, 1, 1],          back: 0x8f877a},
  dusk:  {stone: [.84, .66, .57], art: [.95, .80, .68], stained: [1.25, 1.02, .82],  back: 0x4a3430},
  night: {stone: [.40, .32, .28], art: [.74, .60, .46], stained: [.20, .23, .36],    back: 0x141218},
  snow:  {stone: [.39, .33, .31], art: [.72, .60, .48], stained: [.24, .29, .44],    back: 0x151620}
};
const PANES = {                                  // the sky behind the clear glass: top, bottom (sunny side / shady side)
  day:   {sun: ['#eef4f4', '#e4ecea'], shade: ['#e6eeef', '#dde6e4'], lead: '#6d7370'},
  dusk:  {sun: ['#f2a25a', '#ffd27a'], shade: ['#8d6f9e', '#e59a86'], lead: '#4a2f28'},
  night: {sun: ['#0b1230', '#1c2a55'], shade: ['#090f28', '#17234a'], lead: '#05070f'},
  snow:  {sun: ['#1a2442', '#3a4a70'], shade: ['#151e3a', '#31405f'], lead: '#0a0e1a'}
};
const paneMaps = {};
function paneMap(name, side) {
  if (paneMaps[name+side]) return paneMaps[name+side];
  const sheet = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 768; return c; };
  const sky = sheet(), lead = sheet(), w = 256, h = 768;
  let c = sky.getContext('2d');
  const shade = c.createLinearGradient(0, 0, 0, h); shade.addColorStop(0, PANES[name][side][0]); shade.addColorStop(1, PANES[name][side][1]);
  c.fillStyle = shade; c.fillRect(0, 0, w, h);
  c = lead.getContext('2d'); c.strokeStyle = PANES[name].lead; c.lineWidth = 2;
  for (let y = 12; y < h; y += 24) for (let x = 12 + ((y/24) % 2 ? 12 : 0); x < w; x += 24) { c.beginPath(); c.arc(x, y, 11.5, 0, 7); c.stroke(); }
  c.fillStyle = name === 'day' ? '#b9ab90' : name === 'dusk' ? '#7a5a42' : '#1c1a1e';          // the stone mullions, against the light
  for (const x of [0, w/3-5, 2*w/3-5, w-10]) c.fillRect(x, 0, 10, h);
  for (let y = h*.22; y < h; y += h*.19) c.fillRect(0, y, w, 6);
  const tex = canvas(w, h, g => { g.drawImage(sky, 0, 0); g.drawImage(lead, 0, 0); });
  tex.userData.draw = name !== 'snow' ? null : seconds => {             // a light fall of snow outside, behind the leading
    const g = tex.image.getContext('2d');
    g.drawImage(sky, 0, 0);
    g.fillStyle = 'rgba(232,238,255,.8)';
    for (const f of flakes[side]) {
      const y = (f.y + seconds*f.speed) % (h + 8) - 4, x = (f.x + Math.sin(seconds*.7 + f.y)*7 + w) % w;
      g.beginPath(); g.arc(x, y, f.r, 0, 7); g.fill();
    }
    g.drawImage(lead, 0, 0); tex.needsUpdate = true;
  };
  tex.userData.draw?.(0);
  return paneMaps[name+side] = tex;
}
const flurry = () => Array.from({length: 34}, () => ({x: random()*256, y: random()*776, r: 1.1 + random()*1.5, speed: 28 + random()*34}));
let flakes = {sun: flurry(), shade: flurry()}, drawn = 0;
function seasons(g) {
  const additive = (map, opacity) => new THREE.MeshBasicMaterial({map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, userData: {noGrade: true, keep: true}});
  // summer dusk: the low sun in the south-west throws shafts and patches of coloured light across the church
  const dusk = new THREE.Group();
  const patch = canvas(256, 256, (c, w, h) => {
    const hues = ['#ff5a2a', '#ffb31f', '#ffd76a', '#c2367a', '#3f66d8', '#2f9e6a', '#ff8430'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) {
      c.fillStyle = hues[Math.floor(random()*hues.length)]; c.globalAlpha = .5 + random()*.5;
      c.beginPath(); c.moveTo(48 + x*34, 14 + y*29); c.lineTo(64 + x*34, 28 + y*29); c.lineTo(48 + x*34, 42 + y*29); c.lineTo(32 + x*34, 28 + y*29); c.fill();
    }
  });
  const shaft = canvas(64, 256, (c, w, h) => {
    const down = c.createLinearGradient(0, 0, 0, h); down.addColorStop(0, 'rgba(255,190,110,1)'); down.addColorStop(1, 'rgba(255,150,80,0)');
    c.fillStyle = down; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    const across = c.createLinearGradient(0, 0, w, 0); across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(.5, '#000'); across.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = across; c.fillRect(0, 0, w, h);
  });
  const patchMat = additive(patch, .55), shaftMat = additive(shaft, .16);
  const beam = (from, to, width) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), along = a.clone().sub(b), len = along.length();
    along.normalize();
    for (const turn of [0, Math.PI/2]) {                                              // two crossed sheets
      const side = new THREE.Vector3(1, 0, 0).addScaledVector(along, -along.x).normalize().applyAxisAngle(along, turn);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), shaftMat);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, along, side.clone().cross(along)));
      m.position.copy(a).add(b).multiplyScalar(.5); dusk.add(m);
    }
  };
  const lay = (x, y, z, w, h, flat, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), patchMat); m.position.set(x, y, z); if (flat) m.rotation.set(-Math.PI/2, 0, turn); dusk.add(m); };
  for (const u of [17.6, 24.8, 32, 46.4]) { lay(u+4.6, .03, 6.4, 2.6, 4.8, true, -.75); beam([u, 6, 11], [u+4.8, 0, 6.2], 1.9); }
  for (const u of [24.8, 32, 39.2, 46.4]) { lay(u+3.4, 13.4, -5.21, 2.2, 3.6, false); beam([u, 14.6, 5.1], [u+3.4, 13.2, -5.2], 1.7); }
  for (const u of [55, 61]) { lay(u+2.6, .03, 2, 2.6, 4.6, true, -.75); beam([u, 13, 5.6], [u+2.8, 0, 1.6], 1.9); }
  beam([-3.8, 15, 0], [8, 7.6, -1.5], 2.6); lay(8, GALLERY + .03, -1.5, 3, 4, true, -1.57);
  // Christmas: candles in the aisles, choir and gallery, and two lit firs beside the altar steps
  const feast = new THREE.Group(), lights = [];
  const flame = (u, y, v, size = .26) => lights.push({p: [u, y, v], size, kind: 1});
  const halo = (u, y, v, size, color = 0xffa64a) => lights.push({p: [u, y, v], size, kind: 0, color});
  const wax = new THREE.MeshBasicMaterial({color: 0xf4e7c4, fog: false, userData: {noGrade: true, keep: true}});
  const candle = (u, y, v, h = .34) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, h, 8), wax); m.position.set(u, y + h/2, v); feast.add(m); flame(u, y + h + .07, v); halo(u, y + h + .07, v, .75); };
  for (const [from, to] of PEWS) for (let u = from + .5; u < to; u += 3.06) for (const s of [-1, 1]) candle(u, 1.2, s*.93, .26);
  for (const v of [-1.9, -1.3, -.7, .7, 1.3, 1.9]) candle(72.35, 1.86, v, .55);
  for (const s of [-1, 1]) { for (let u = 53; u < 66; u += 2.6) candle(u, .9, s*4.5); for (const u of PIERS) candle(u, 2.3, s*4.85, .3); }
  for (const v of [-1.2, -.6, .6, 1.2]) candle(-1.1, GALLERY + 1.05, v, .4);
  for (const v of [-TREE_V, TREE_V]) christmasTree(feast, lights, TREE_U, v);
  if (api.glows) feast.add(api.glows(lights));
  dusk.visible = feast.visible = false; g.add(dusk, feast); extras = {dusk, feast};
}
export function setMood(next) {
  mood = next || mood;
  if (!room) return;
  const tone = TONES[mood], seen = new Set();
  room.traverse(o => {
    const m = o.material;
    if (!o.isMesh || !m || seen.has(m) || m.userData.keep || m.blending === THREE.AdditiveBlending) return;
    seen.add(m);
    if (m.userData.glass) { m.map = paneMap(mood, m.userData.glass); return; }
    m.userData.base ??= m.color.clone();
    const name = m.map?.userData?.name, k = m.userData.stained ? tone.stained : name && !/stalls|shield|balustrade|pulpit|font/.test(name) ? tone.art : tone.stone;
    m.color.setRGB(m.userData.base.r*k[0], m.userData.base.g*k[1], m.userData.base.b*k[2]);
  });
  extras.dusk.visible = mood === 'dusk';
  extras.feast.visible = mood === 'night' || mood === 'snow';
  if (inside) api.scene.background = new THREE.Color(tone.back);
  api.invalidate();
}

// a pair of oak doors in a pointed stone arch, with a name board above
function door(title, sub, w, h) {
  const g = new THREE.Group();
  const flat = (tex, mw, mh, y, cut) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshBasicMaterial({map: tex, alphaTest: cut ? .5 : 0, fog: false, side: THREE.DoubleSide, userData: {noGrade: true}})); m.position.y = y; g.add(m); return m; };
  const leaf = canvas(512, 768, (c, W, H) => {
    const shape = inset => { c.beginPath(); c.moveTo(inset, H); c.lineTo(inset, H*.36); c.quadraticCurveTo(W*.1 + inset*.6, H*.08 + inset, W/2, inset); c.quadraticCurveTo(W*.9 - inset*.6, H*.08 + inset, W-inset, H*.36); c.lineTo(W-inset, H); c.closePath(); };
    shape(2); c.fillStyle = '#c3b294'; c.fill();
    shape(48); c.fillStyle = '#5a3820'; c.fill(); c.save(); c.clip();
    for (let x = 48; x < W-48; x += 52) { c.fillStyle = x % 104 < 52 ? '#64402a' : '#573620'; c.fillRect(x, 0, 49, H); }
    c.fillStyle = '#2a1a0f'; c.fillRect(W/2-4, 0, 8, H);
    c.fillStyle = '#1d1a18';
    for (const y of [H*.42, H*.64, H*.86]) { c.fillRect(48, y, W*.33, 14); c.fillRect(W*.67-48, y, W*.33, 14); }
    for (const x of [W/2-34, W/2+34]) { c.beginPath(); c.arc(x, H*.68, 14, 0, 7); c.fill(); }
    c.restore();
  });
  leaf.wrapS = leaf.wrapT = THREE.ClampToEdgeWrapping;
  flat(leaf, w, h, h/2, true);
  const paint = (c, W, H) => {
    c.fillStyle = '#1f3a31'; c.fillRect(0, 0, W, H); c.strokeStyle = '#d8b45f'; c.lineWidth = 10; c.strokeRect(9, 9, W-18, H-18);
    c.textAlign = 'center'; c.fillStyle = '#f4ecd6'; c.font = '600 108px Georgia, serif'; c.fillText(tr(title), W/2, 130);
    c.fillStyle = '#d8b45f'; c.font = '54px Georgia, serif'; c.fillText(sub, W/2, 200);
  };
  const board = canvas(640, 240, paint);
  window.addEventListener('langchange', () => { paint(board.image.getContext('2d'), 640, 240); board.needsUpdate = true; api.invalidate(); });
  flat(board, 1.7, .64, 2.55).position.z = .05;
  return g;
}

// a mouse click on either door goes through it (a drag only turns the view)
function doorUnder(e) {
  const el = api.renderer.domElement, box = el.getBoundingClientRect();
  const ray = new THREE.Raycaster();
  api.camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2 - 1, 1 - (e.clientY-box.top)/box.height*2), api.camera);
  const isDoor = (o, door) => { for (; o; o = o.parent) if (o === door) return true; return false; };
  if (inside) {
    ray.layers.set(1);
    room.updateMatrixWorld(true);
    const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };          // not another scene's extras
    const hit = ray.intersectObjects(room.children, true).find(h => h.object.isMesh && shown(h.object) && !h.object.material.transparent);      // pillars and pews are in the way
    return !!hit && hit.distance < 25 && isDoor(hit.object, doorIn);
  }
  doorOut.updateMatrixWorld(true);
  const c = api.camera.position, inFront = (c.x-DOOR[0])*S[0] + (c.z-DOOR[1])*S[1] > .5;
  const hit = ray.intersectObject(doorOut, true)[0];
  return inFront && !!hit && hit.distance < 60;
}
function clickableDoors() {
  const el = api.renderer.domElement;
  let from = null;
  el.addEventListener('pointerdown', e => { from = e.button === 0 ? [e.clientX, e.clientY] : null; });
  el.addEventListener('pointerup', e => {
    if (!from || Math.hypot(e.clientX-from[0], e.clientY-from[1]) > 6) { from = null; return; }
    from = null;
    if (doorUnder(e)) { if (inside) leave(true); else enter(); }
  });
  let looked = 0;
  el.addEventListener('pointermove', e => {                               // show a hand over a door
    if (e.buttons || e.timeStamp - looked < 90) return;
    looked = e.timeStamp;
    el.style.cursor = doorUnder(e) ? 'pointer' : '';
  });
}

export function init(hooks) {
  api = hooks; flyButton = document.querySelector('#fly');
  const outside = door('Entrance', 'St. Jakob', 2.5, 3.7);
  outside.position.set(DOOR[0] + S[0]*.22, api.terrain(DOOR[0], DOOR[1]) - .05, DOOR[1] + S[1]*.22);
  outside.rotation.y = Math.atan2(S[0], S[1]);
  api.scene.add(outside);
  doorOut = outside; clickableDoors();
  const entry = api.data().locs.find(l => l.name === 'St. Jakob');
  if (entry) { entry.p = ENTRANCE.stand; entry.look = ENTRANCE.look; entry.desc = 'Church entrance · walk in at the door'; entry.atDoor = true;
    const small = document.querySelector(`.place[data-loc="${api.data().locs.indexOf(entry)}"] small`); if (small) small.textContent = entry.desc; }
  const credits = document.querySelector('#infoDialog');
  if (credits) {
    const p = document.createElement('p'); p.id = 'churchCredits';
    p.innerHTML = 'Inside St. Jakob: walk up to the door marked Entrance. Altars, windows, organ and stalls are from Wikimedia Commons photographs by Holger Uwe Schmitt, Tilman2007 and José Luiz (CC BY-SA 4.0); <a href="church/CREDITS.txt" target="_blank">full list</a>. The room itself is modelled by estimate.';
    credits.append(p);
  }
  if (new URLSearchParams(location.search).has('church')) enter();
}
export function visit(u, v, y, yaw, pitch) {                          // for testing: stand at a spot inside
  enter(); level = y; place(u, v); api.turn(yaw ?? EAST, pitch ?? 0); api.invalidate();
}
