// Christmas market on the Marktplatz: a lane of cabins with four kinds of goods leading to a big tree,
// with braziers, lanterns, small firs, garlands on the houses and strings of lights. All shapes and signs are made in code.
import {tr} from './i18n.js?v=51b29d15';
import * as THREE from './vendor/three.module.js';

// position, the way the counter faces (angle about the vertical), kind of goods, roof colour
const STALLS = [                        // the first four make the lane that leads to the tree
  [77, 49.5, Math.PI/2, 0, 0x6d2a22], [88.4, 49.5, -Math.PI/2, 1, 0x2f4a34], [77.4, 58.5, Math.PI/2, 2, 0x2f4a34], [88.4, 58.5, -Math.PI/2, 3, 0x6d2a22],
  [93.2, 35.5, -Math.PI/2, 1, 0x2f4a34], [93.8, 43, -Math.PI/2, 2, 0x5a3a24],
  [65, 68.5, Math.PI, 3, 0x2f4a34], [74, 69, Math.PI, 0, 0x5a3a24]];
const SIGNS = ['Mulled wine · Punch', 'Gingerbread', 'Tree decorations', 'Candles & wooden toys'];   // tr() gives the German
const TREE = [82.6, 39.5], BIG = 1.14;                            // BIG: stall size
const TORCHES = [[94, 56], [95, 62], [56, 66.5], [74.5, 31.5]];
const POLES = [[75, 33], [90.5, 32.5], [91.8, 54], [75.8, 54], [76, 65.5], [90.5, 65.5]];
const STRINGS = [[0, 3], [1, 2], [3, 2], [3, 4], [2, 5], [4, 5], [0, 'T'], [1, 'T'], [2, 'T'], [3, 'T']];
const FIRES = [[79.6, 54], [92, 49.5], [75.6, 37]];                // braziers in barrels
const TABLES = [[85.6, 54], [70, 63.5]];
const LANTERNS = [[78.9, 46.6], [78.8, 52.4], [79.2, 55.8], [86.5, 46.6], [86.6, 51.8], [86.7, 56.2], [79.3, 61.5], [86.3, 61.5], [78.9, 43.4], [86.4, 43.4], [91.5, 33], [92, 39.5]];
const FIRS = [[77.4, 45.6], [88, 45.6], [77.6, 62.8], [88, 62.6], [78, 54], [87.7, 54.2], [92.6, 31.5], [76, 34.5]];

let rnd = 7;
const random = () => (rnd = (rnd*16807) % 2147483647) / 2147483647;
function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const planks = (base, across) => canvasTexture(256, 256, (g, w, h) => {
  for (let i = 0; i < 8; i++) {
    const v = random()*26-13, x = i*32;
    g.fillStyle = `rgb(${base[0]+v},${base[1]+v},${base[2]+v})`;
    if (across) g.fillRect(0, x, w, 32); else g.fillRect(x, 0, 32, h);
    g.strokeStyle = 'rgba(40,24,12,.35)'; g.lineWidth = 1;
    for (let k = 0; k < 9; k++) { const p = x+random()*30, q = random()*h; g.beginPath(); if (across) { g.moveTo(q, p); g.lineTo(q+40, p); } else { g.moveTo(p, q); g.lineTo(p, q+40); } g.stroke(); }
    g.fillStyle = 'rgba(30,18,10,.8)'; if (across) g.fillRect(0, x, w, 2); else g.fillRect(x, 0, 2, h);
  }
}, true);
const shingles = canvasTexture.bind(null, 256, 256, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let i = -1; i < 9; i++) {
    const v = 190+random()*60|0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i*32+(r%2)*16+1, r*32, 30, 30);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i*32+(r%2)*16+1, r*32+28, 30, 4);
  }
}, true);
let tinted0;
const std = (o) => new THREE.MeshStandardMaterial({roughness: .9, ...o});

export function build(api, {glows, windows = []}) {
  const group = new THREE.Group(), lamps = [], lights = [], o = new THREE.Object3D(), m4 = new THREE.Matrix4(), col = new THREE.Color();
  const wood = std({map: planks([150, 104, 62], false)}), dark = std({map: planks([104, 72, 46], true)}),
        roofMat = std({map: shingles()}), green = std({color: 0x24512f, flatShading: true, userData: {dusting: true}}), white = std({color: 0xf2ead8});
  const instanced = (geo, mat, places) => {                           // places: matrices in the world
    const mesh = new THREE.InstancedMesh(geo, mat, places.length);
    places.forEach((p, i) => mesh.setMatrixAt(i, p)); mesh.computeBoundingSphere(); group.add(mesh); return mesh;
  };
  const stalls = STALLS.map(([x, z, a, kind, roof]) => {
    const y = Math.max(...[[0, 0], [1.6, 0], [-1.6, 0], [0, 1.2], [0, -1.2]].map(([u, v]) => api.terrain(x+u*Math.cos(a)+v*Math.sin(a), z-u*Math.sin(a)+v*Math.cos(a))));
    const base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(BIG, BIG, BIG));
    return {x, y, z, a, kind, roof, base};
  });
  const local = (s, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    return new THREE.Matrix4().multiplyMatrices(s.base, o.matrix);
  };
  const all = (f) => stalls.flatMap(s => f(s));
  const world = (s, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(s.base).toArray();

  // the shell: counter, back and side walls, posts, roof with a fir garland
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  instanced(box(3.1, 1.3, .12), wood, all(s => [local(s, 0, .4, .95)]));                  // counter front (and skirt)
  instanced(box(3.3, .09, .55), dark, all(s => [local(s, 0, 1.08, 1)]));
  instanced(box(3.1, 2.9, .1), wood, all(s => [local(s, 0, 1.2, -1)]));
  instanced(box(.1, 1.5, 1.95), wood, all(s => [local(s, -1.52, .5, 0), local(s, 1.52, .5, 0)]));
  instanced(box(.13, 2.65, .13), dark, all(s => [-1.52, 1.52].flatMap(x => [local(s, x, 1.1, .95), local(s, x, 1.1, -.98)])));
  instanced(box(3.0, .06, .3), dark, all(s => [local(s, 0, 1.45, -.8), local(s, 0, 1.95, -.8)]));
  const slope = .5, roofGeo = box(3.6, .09, 1.55);
  const roofMesh = instanced(roofGeo, roofMat, all(s => [local(s, 0, 2.76, .66, slope), local(s, 0, 2.76, -.66, -slope)]));
  stalls.forEach((s, i) => { for (const k of [0, 1]) roofMesh.setColorAt(i*2+k, col.setHex(s.roof)); });
  const gable = new THREE.BufferGeometry();                                                 // both gable ends
  gable.setAttribute('position', new THREE.Float32BufferAttribute([-1.52, 2.4, .98, -1.52, 2.4, -.98, -1.52, 3.1, 0, 1.52, 2.4, -.98, 1.52, 2.4, .98, 1.52, 3.1, 0], 3));
  gable.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, .4, 0, 0, 1, 0, .5, .4], 2));
  gable.computeVertexNormals();
  instanced(gable, std({map: wood.map, side: THREE.DoubleSide}), stalls.map(s => s.base));
  const sprig = new THREE.ConeGeometry(.13, .34, 6);
  instanced(sprig, green, all(s => Array.from({length: 60}, (_, i) => local(s, -1.75+i*.059, 2.34+Math.sin(i*.55)*.05, -1.38, Math.PI*(.7+random()*.6), random()*6, random()*.9-.45))));
  instanced(sprig, green, all(s => Array.from({length: 120}, (_, i) => local(s, -1.82+(i%60)*.0617, 2.36+Math.sin(i*.55)*.06-(i>59 ? .09 : 0), 1.36+random()*.08, Math.PI*(.7+random()*.6), random()*6, random()*.9-.45))));
  tinted0 = instanced(new THREE.SphereGeometry(.05, 8, 6), std({color: 0xffffff, metalness: .5, roughness: .3, emissive: 0x180400}), all(s => Array.from({length: 14}, (_, i) => local(s, -1.65+i*.254, 2.27+random()*.1, 1.47))));
  for (let i = 0; i < tinted0.count; i++) tinted0.setColorAt(i, col.setHex([0xd01c2c, 0xd9a82c, 0xd01c2c, 0xe8e2d4][i%4]));
  // lit from inside: a warm wall of shelves behind the goods
  const inside = canvasTexture(512, 320, (g, w, h) => {
    const r = g.createRadialGradient(w/2, h*.28, 10, w/2, h*.4, w*.62); r.addColorStop(0, '#ffe2a2'); r.addColorStop(.45, '#d98a3c'); r.addColorStop(1, '#5a2a12');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = random()*w, len = 20+random()*70; g.fillStyle = ['#8e1b18', '#b3261e', '#e6c27a', '#3e5a30', '#f1e3c4'][i%5]; g.fillRect(x, 0, 2, len*.6); g.beginPath(); g.arc(x+1, len*.6+7, 5+random()*7, 0, 7); g.fill(); }
    for (const y of [190, 265]) { g.fillStyle = 'rgba(50,22,8,.85)'; g.fillRect(0, y, w, 7); for (let x = 6; x < w; x += 14+random()*20) { g.fillStyle = `hsl(${random()*45},${50+random()*35}%,${25+random()*40}%)`; const t = 14+random()*34; g.fillRect(x, y-t, 8+random()*14, t); } }
  });
  const glowWall = new THREE.MeshBasicMaterial({map: inside, color: 0xd8c6b0}); glowWall.userData.noGrade = true;
  instanced(new THREE.PlaneGeometry(2.96, 1.75), glowWall, all(s => [local(s, 0, 1.55, -.93)]));
  // a plaid cloth hung over the counter front
  const plaid = base => std({map: canvasTexture(256, 96, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(10,30,15,.45)'; g.fillRect(x, 0, 11, h); g.fillStyle = 'rgba(245,220,170,.45)'; g.fillRect(x+18, 0, 2, h); }
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(10,30,15,.45)'; g.fillRect(0, y, w, 11); g.fillStyle = 'rgba(245,220,170,.45)'; g.fillRect(0, y+18, w, 2); }
  }), emissive: 0x1a0604});
  [plaid('#8c1f1f'), plaid('#1f5236')].forEach((m, k) => instanced(new THREE.PlaneGeometry(2.9, .72), m, stalls.filter((_, i) => i%2 === k).map(s => local(s, 0, .58, 1.02))));
  stalls.forEach(s => {
    for (let i = 0; i <= 22; i++) lights.push({p: world(s, -1.78+i*.162, 2.26-Math.abs(Math.sin(i*.86))*.11, 1.5), size: .14, kind: 2, color: 0xffd08a});
    for (const x of [-1.55, 1.55]) for (let i = 0; i < 9; i++) lights.push({p: world(s, x+Math.sin(i*2.2)*.07, .3+i*.22, 1.05), size: .09, kind: 2, color: 0xffd08a});
    for (let i = 0; i <= 16; i++) lights.push({p: world(s, -1.72+i*.215, 2.27-Math.abs(Math.sin(i*.9))*.1, -1.47), size: .13, kind: 2, color: 0xffd08a});
    for (const x of [-1.8, 1.8]) for (let i = 1; i < 7; i++) lights.push({p: world(s, x, 2.4+i*.117, 1.4*(1-i/7)), size: .12, kind: 2, color: 0xffd08a});
    lamps.push({p: world(s, 0, 2.0, .7), power: 1.6, phase: random()*100});
    const paint = (g, w, h) => {
      g.fillStyle = '#3b2616'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a25a'; g.lineWidth = 6; g.strokeRect(5, 5, w-10, h-10);
      g.fillStyle = '#f4dfae'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 46;
      do g.font = `bold ${px--}px Georgia, serif`; while (g.measureText(tr(SIGNS[s.kind])).width > w-40);
      g.fillText(tr(SIGNS[s.kind]), w/2, h/2+3); };
    const words = canvasTexture(512, 86, paint);
    window.addEventListener('langchange', () => { paint(words.image.getContext('2d'), 512, 86); words.needsUpdate = true; api.invalidate(); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .42), new THREE.MeshBasicMaterial({map: words}));
    sign.matrixAutoUpdate = false; sign.matrix.copy(local(s, 0, 2.62, 1.47)); group.add(sign);
  });

  instanced(new THREE.TorusGeometry(.34, .09, 6, 18), green, all(s => [local(s, 0, 1.75, -1.08)]));    // a wreath on each back wall
  instanced(box(.22, .12, .06), std({color: 0xa4262c}), all(s => [local(s, -.08, 1.4, -1.16, 0, 0, .5), local(s, .08, 1.4, -1.16, 0, 0, -.5)]));
  // goods: one set of shapes per kind, placed in every stall of that kind
  const cyl = (r1, r2, h, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n);
  const ball = new THREE.SphereGeometry(1, 12, 9);
  const of = (kind, f) => stalls.filter(s => s.kind === kind).flatMap(f);
  const tinted = (mesh, colours) => { for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, col.setHex(colours[Math.floor(random()*colours.length)])); };
  const row = (n, from, to, f) => Array.from({length: n}, (_, i) => f(from+(to-from)*i/(n-1), i));
  // mulled wine: copper kettle, barrel, rows of mugs
  instanced(cyl(.3, .24, .36), std({color: 0xb0682f, metalness: .5, roughness: .4}), of(0, s => [local(s, -.9, 1.32, .5)]));
  instanced(ball, std({color: 0x8d4f22, metalness: .5, roughness: .4}), of(0, s => [local(s, -.9, 1.5, .5, 0, 0, 0, .31, .12, .31)]));
  instanced(cyl(.34, .34, .8, 14), dark, of(0, s => [local(s, .95, .9, -.45, 0, 0, Math.PI/2)]));
  tinted(instanced(cyl(.055, .05, .13, 9), white.clone(), of(0, s => [...row(9, -.35, 1.35, x => local(s, x, 1.19, 1.02)), ...row(11, -1.2, 1.2, x => local(s, x, 1.55, -.8)), ...row(11, -1.2, 1.2, x => local(s, x, 2.05, -.8))])), [0xb3261e, 0xb3261e, 0x1f4f8a, 0xf2ead8]);
  // gingerbread: iced hearts hanging in rows, tins on the counter
  const heart = new THREE.Shape(); heart.moveTo(0, -.11); heart.bezierCurveTo(-.2, .02, -.1, .16, 0, .07); heart.bezierCurveTo(.1, .16, .2, .02, 0, -.11);
  const hg = new THREE.ExtrudeGeometry(heart, {depth: .035, bevelEnabled: false});
  const hearts = of(1, s => [...row(8, -1.2, 1.2, (x, i) => local(s, x, 2.12-(i%2)*.06, .98, 0, 0, random()*.2-.1)), ...row(7, -1.1, 1.1, x => local(s, x, 1.7, -.9, 0, 0, random()*.3-.15, 1.2, 1.2, 1))]);
  instanced(hg, std({color: 0x7a3f18}), hearts);
  instanced(new THREE.TorusGeometry(.052, .008, 5, 16), white, hearts.map(h => h.clone().multiply(m4.makeTranslation(0, .012, .042))));
  tinted(instanced(cyl(.14, .14, .11), white.clone(), of(1, s => row(7, -1.25, 1.25, x => local(s, x, 1.18, .98)))), [0xa4262c, 0x1f5c41, 0xc9a25a, 0x5a3a24]);
  // tree decorations: glass baubles hanging and in trays, gold stars
  const glass = std({color: 0xffffff, metalness: .65, roughness: .22});
  tinted(instanced(ball, glass, of(2, s => [...row(11, -1.3, 1.3, (x, i) => local(s, x, 2.14-(i%3)*.12, .97, 0, 0, 0, .075, .075, .075)),
    ...row(12, -1.25, 1.25, x => local(s, x, 1.55, -.8, 0, 0, 0, .085, .085, .085)), ...Array.from({length: 40}, () => local(s, random()*2.4-1.2, 1.17+random()*.04, .86+random()*.34, 0, 0, 0, .06, .06, .06))])),
    [0xc0182a, 0x1d5fb0, 0xd9a82c, 0x2f8a4e, 0xd8dde4]);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i%2 ? .045 : .11, t = i*Math.PI/5+Math.PI/2; star[i ? 'lineTo' : 'moveTo'](Math.cos(t)*r, Math.sin(t)*r); }
  instanced(new THREE.ExtrudeGeometry(star, {depth: .02, bevelEnabled: false}), std({color: 0xe0b23c, metalness: .5, roughness: .35, emissive: 0x403008}), of(2, s => row(7, -1.1, 1.1, x => local(s, x, 2.0, -.9))));
  // candles and wooden toys
  const candles = of(3, s => row(12, -1.3, .1, (x, i) => local(s, x, 1.14+(.1+(i%3)*.07)/2, 1.02-(i%2)*.14, 0, 0, 0, 1, (.1+(i%3)*.07)/.2, 1)));
  tinted(instanced(cyl(.035, .035, .2, 8), white.clone(), candles), [0xf2ead8, 0xb3261e, 0xd9a82c]);
  for (const s of stalls.filter(s => s.kind === 3)) for (let i = 0; i < 12; i++) lights.push({p: world(s, -1.3+1.4*i/11, 1.19+.1+(i%3)*.07, 1.02-(i%2)*.14), size: .11, kind: 1});
  tinted(instanced(cyl(.07, .09, .26, 9), white.clone(), of(3, s => [...row(5, .45, 1.3, x => local(s, x, 1.26, 1)), ...row(9, -1.2, 1.2, x => local(s, x, 1.61, -.8))])), [0xa4262c, 0x1f4f8a, 0x1f5c41, 0xc9862c]);
  instanced(ball, std({color: 0xd9a77a}), of(3, s => [...row(5, .45, 1.3, x => local(s, x, 1.45, 1, 0, 0, 0, .065, .065, .065)), ...row(9, -1.2, 1.2, x => local(s, x, 1.8, -.8, 0, 0, 0, .065, .065, .065))]));
  instanced(cyl(.001, .075, .13, 9), std({color: 0x222222}), of(3, s => row(5, .45, 1.3, x => local(s, x, 1.57, 1))));

  // small helpers in world space
  const at = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(sx, sy, sz); o.updateMatrix(); return o.matrix.clone(); };
  const onGround = list => list.map(([x, z]) => [x, api.terrain(x, z), z]);
  const flat = m => { m.userData.noGrade = true; return m; };     // keeps its own colour after dark
  // the tree: hundreds of needled boughs round a dark core
  const needles = canvasTexture(256, 256, (g, w, h) => {
    const twig = (x, y, a, len, width) => {
      const ex = x+Math.cos(a)*len, ey = y+Math.sin(a)*len;
      for (let i = 0; i < len*1.3; i++) { const t = random(), px = x+(ex-x)*t, py = y+(ey-y)*t, na = a+(random() < .5 ? 1 : -1)*(.5+random()*.8), l = width*(1-t*.6)*(.6+random()*.6);
        const v = random(); g.strokeStyle = `rgb(${120+v*95|0},${165+v*90|0},${115+v*75|0})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px+Math.cos(na)*l, py+Math.sin(na)*l); g.stroke(); }
    };
    twig(w/2, 0, Math.PI/2, h*.93, 34);
    for (let i = 0; i < 9; i++) { const y = 12+i*24, side = i%2 ? 1 : -1; twig(w/2, y, Math.PI/2+side*.85, 118-i*9, 22); twig(w/2, y+10, Math.PI/2-side*.95, 105-i*8, 20); }
  });
  const ty = Math.min(...[[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].map(([u, v]) => api.terrain(TREE[0]+u, TREE[1]+v)));
  const H = 12.6, R = 3.9, radius = t => R*Math.pow(1-t, .82)+.16;       // t: 0 foot of the branches, 1 the tip
  const foliage = [], shade = [], bough = new THREE.PlaneGeometry(1, 1); bough.translate(0, -.5, 0);
  bough.rotateX(-Math.PI/2);                                              // lies flat, pointing along +z from the trunk
  for (let i = 0; i < 2100; i++) {
    const t = 1-Math.sqrt(1-random()*.985), a = i*2.39996+random()*.4, r = radius(t), y = ty+1.1+t*(H-1.5)+random()*.25;
    const len = .45+r*.42, from = r-len*.82;
    foliage.push(at(TREE[0]+Math.sin(a)*from, y+.18, TREE[1]+Math.cos(a)*from, len*.85, 1, len, .16+random()*.5, a, random()*.7-.35));
    shade.push(.34+random()*.3+(random() < .12 ? .28 : 0));
  }
  const leaves = instanced(bough, flat(new THREE.MeshBasicMaterial({map: needles, alphaTest: .35, side: THREE.DoubleSide})), foliage);
  shade.forEach((v, i) => leaves.setColorAt(i, col.setRGB(v*.55, v*.62, v*.36, THREE.SRGBColorSpace)));
  instanced(new THREE.ConeGeometry(1, 1, 24, 1, true), flat(new THREE.MeshBasicMaterial({color: 0x0f2415, side: THREE.DoubleSide})), [at(TREE[0], ty+1.3+(H-2)/2, TREE[1], R*.62, H-2, R*.62)]);
  instanced(cyl(.24, .3, 1.5, 10), dark, [at(TREE[0], ty+.7, TREE[1])]);
  instanced(cyl(1.35, 1.45, .7, 10), wood, [at(TREE[0], ty+.32, TREE[1])]);
  const bauble = flat(new THREE.MeshPhongMaterial({color: 0xffffff, emissive: 0x2a1206, specular: 0xffffff, shininess: 90}));
  const hung = [], colours = [];
  for (let i = 0; i < 330; i++) {
    const t = 1-Math.sqrt(1-random()*.93), a = i*2.39996+1.1, r = radius(t)*(.93+random()*.1), k = random() < .25 ? .15 : .1;
    hung.push(at(TREE[0]+Math.sin(a)*r, ty+1.05+t*(H-1.5), TREE[1]+Math.cos(a)*r, k, k, k));
    colours.push([0xc3101f, 0xc3101f, 0xc3101f, 0xe2a924, 0xe2a924, 0xd9dde4][i%6]);
  }
  const balls = instanced(ball, bauble, hung);
  colours.forEach((c, i) => balls.setColorAt(i, col.setHex(c)));
  for (let i = 0; i < 1100; i++) {                                        // fairy lights all through it
    const t = 1-Math.sqrt(1-random()*.97), a = random()*Math.PI*2, r = radius(t)*(.82+random()*.22);
    lights.push({p: [TREE[0]+Math.sin(a)*r, ty+1+t*(H-1.4), TREE[1]+Math.cos(a)*r], size: i%7 === 3 ? .3+.02*(i%5) : i%9 ? .17 : .3, kind: i%7 === 3 ? 3 : 2, color: i%7 === 3 ? [0xfff6dc, 0x7fb8ff, 0xff7f9a, 0x8fffb0, 0xffb23c][(i/7|0)%5] : i%9 ? 0xffc56e : 0xfff0c8});
  }
  for (let i = 0; i < 420; i++) {                                         // and a garland of them wound round
    const t = i/420, a = t*Math.PI*2*7, r = radius(t)*1.04;
    lights.push({p: [TREE[0]+Math.sin(a)*r, ty+1.3+t*(H-1.6)-Math.abs(Math.sin(a*3))*.14, TREE[1]+Math.cos(a)*r], size: .15, kind: 2, color: 0xffdf9a});
  }
  const top = ty+H+.25;                                                   // the star
  const tip = new THREE.Shape(); for (let i = 0; i < 16; i++) { const r = i%2 ? .14 : i%4 ? .36 : .62, q = i*Math.PI/8+Math.PI/2; tip[i ? 'lineTo' : 'moveTo'](Math.cos(q)*r, Math.sin(q)*r); }
  instanced(new THREE.ExtrudeGeometry(tip, {depth: .06, bevelEnabled: false}), flat(new THREE.MeshBasicMaterial({color: 0xfff0b8})), [at(TREE[0], top, TREE[1])]);
  lights.push({p: [TREE[0], top, TREE[1]+.1], size: 2.4, kind: 0, color: 0xffd27a});
  for (const [dx, dz] of [[-3.6, 1], [3.6, 1], [0, 3.8], [0, -3.8]]) lamps.push({p: [TREE[0]+dx, ty+3.2, TREE[1]+dz], power: 2.2, phase: dx+dz+9});

  // presents round the foot
  const gifts = [], giftColours = [];
  for (let i = 0; i < 18; i++) { const a = i*.349+random()*.2, r = 1.75+random()*.45, k = .28+random()*.3; gifts.push(at(TREE[0]+Math.sin(a)*r, api.terrain(TREE[0]+Math.sin(a)*r, TREE[1]+Math.cos(a)*r)+k*.4, TREE[1]+Math.cos(a)*r, k, k*.8, k, 0, random()*3)); giftColours.push([0xa4262c, 0x1f5c41, 0xc9a25a, 0x2a4a80][i%4]); }
  const boxes = instanced(box(1, 1, 1), std({color: 0xffffff, emissive: 0x120806}), gifts);
  giftColours.forEach((c, i) => boxes.setColorAt(i, col.setHex(c)));

  // small firs in tubs, with their own lights
  const firs = onGround(FIRS), sprays = [];
  for (const [x, y, z] of firs) {
    for (let i = 0; i < 90; i++) { const t = 1-Math.sqrt(1-random()*.97), a = i*2.39996, r = .55*(1-t)+.08; sprays.push(at(x, y+.55+t*1.35, z, r*1.3, 1, r*1.15, .2+random()*.5, a, random()*.6-.3)); }
    for (let i = 0; i < 34; i++) { const t = random()*.92, a = i*2.39996+2, r = .6*(1-t)+.07; lights.push({p: [x+Math.sin(a)*r, y+.5+t*1.4, z+Math.cos(a)*r], size: .08, kind: 2, color: 0xffcf80}); }
  }
  const small = instanced(bough, leaves.material, sprays);
  for (let i = 0; i < small.count; i++) { const v = .36+random()*.3; small.setColorAt(i, col.setRGB(v*.62, v*.72, v*.42, THREE.SRGBColorSpace)); }
  instanced(cyl(.3, .22, .45, 10), dark, firs.map(([x, y, z]) => at(x, y+.22, z)));

  // lanterns standing on the cobbles
  const lows = onGround(LANTERNS), iron = std({color: 0x1d1a18, metalness: .4});
  instanced(box(.2, .28, .2), flat(new THREE.MeshBasicMaterial({color: 0xffc468})), lows.map(([x, y, z]) => at(x, y+.2, z)));
  instanced(box(.25, .05, .25), iron, lows.flatMap(([x, y, z]) => [at(x, y+.04, z), at(x, y+.36, z)]));
  instanced(new THREE.ConeGeometry(.17, .13, 4), iron, lows.map(([x, y, z]) => at(x, y+.45, z, 1, 1, 1, 0, Math.PI/4)));
  for (const [x, y, z] of lows) lights.push({p: [x, y+.22, z], size: .65, kind: 0, color: 0xffa040});

  // braziers on barrels, and standing tables with red cloths, stools and candles
  const fires = onGround(FIRES);
  instanced(cyl(.34, .3, .85, 14), dark, fires.map(([x, y, z]) => at(x, y+.42, z)));
  instanced(new THREE.TorusGeometry(.335, .022, 5, 18), iron, fires.flatMap(([x, y, z]) => [at(x, y+.18, z, 1, 1, 1, Math.PI/2), at(x, y+.68, z, 1, 1, 1, Math.PI/2)]));
  for (const [x, y, z] of fires) {
    for (let i = 0; i < 4; i++) lights.push({p: [x+Math.sin(i*1.9)*.12, y+1.04+(i%2)*.08, z+Math.cos(i*1.9)*.12], size: .42, kind: 1});
    lights.push({p: [x, y+1, z], size: 1.6, kind: 0, color: 0xff7a22});
    lamps.push({p: [x, y+1.35, z], power: 2.4, phase: random()*100, flame: true});
  }
  const tables = onGround(TABLES);
  instanced(box(1.7, .5, .85), std({color: 0x93202a, emissive: 0x1c0505}), tables.map(([x, y, z]) => at(x, y+.82, z)));
  instanced(box(.1, .65, .1), dark, tables.flatMap(([x, y, z]) => [-.7, .7].flatMap(u => [-.3, .3].map(v => at(x+u, y+.32, z+v)))));
  const seats = tables.flatMap(([x, y, z]) => [[-.6, .85], [.55, .9], [-.3, -.9], [.7, -.82], [1.35, .05]].map(([u, v]) => [x+u, y, z+v]));
  instanced(cyl(.2, .2, .07, 12), wood, seats.map(([x, y, z]) => at(x, y+.56, z)));
  instanced(cyl(.035, .06, .55, 6), dark, seats.map(([x, y, z]) => at(x, y+.27, z)));
  const lit = tables.flatMap(([x, y, z]) => [-.5, -.1, .35, .6].map((u, i) => [x+u, y+1.17+(i%2)*.06, z+(i%2 ? .15 : -.12)]));
  instanced(cyl(.035, .035, .2, 8), white, lit.map(p => at(p[0], p[1]-.02, p[2])));
  for (const p of lit) lights.push({p: [p[0], p[1]+.13, p[2]], size: .14, kind: 1});

  // warm pools on the cobbles in front of the stalls and round the tree
  const pool = canvasTexture(128, 128, g => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,150,55,.25)'); r.addColorStop(.55, 'rgba(255,120,40,.09)'); r.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const poolMat = flat(new THREE.MeshBasicMaterial({map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  const spot = (x, z, r) => {                                    // a disc that follows the slope
    const geo = new THREE.PlaneGeometry(r*2, r*2, 10, 10); geo.rotateX(-Math.PI/2); const q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) { const px = q.getX(i)+x, pz = q.getZ(i)+z; q.setXYZ(i, px, api.terrain(px, pz)+.045, pz); }
    geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, poolMat); mesh.userData.noCover = true; mesh.raycast = () => {}; group.add(mesh);
  };
  for (const s of stalls) spot(s.x+Math.sin(s.a)*1.9, s.z+Math.cos(s.a)*1.9, 3.1);
  spot(TREE[0], TREE[1], 7.5);

  // fir swags with lights and red bows under the lit windows round the square
  const swag = [], bows = [];
  for (const {p} of windows) {
    const [tl, , br, bl] = p.map(v => new THREE.Vector3(...v)), mid = bl.clone().add(br).multiplyScalar(.5);
    if (mid.x < 40 || mid.x > 112 || mid.z < -5 || mid.z > 92 || mid.y-api.terrain(mid.x, mid.z) < 2) continue;
    const along = br.clone().sub(bl), out = new THREE.Vector3().crossVectors(bl.clone().sub(tl), along).normalize(), width = along.length();
    if (width < .4 || width > 3.5) continue;
    if (out.dot(new THREE.Vector3(TREE[0]-mid.x, 0, 55-mid.z)) < 0) out.negate();
    const n = Math.max(6, Math.round(width/.09));
    for (let i = 0; i <= n; i++) {
      const t = i/n, q = bl.clone().addScaledVector(along, t*1.16-.08).addScaledVector(out, .1); q.y -= .08+Math.sin(Math.PI*t)*.1;
      for (let k = 0; k < 2; k++) swag.push(at(q.x, q.y+random()*.08-.04, q.z, .75, .75, .75, Math.PI*(.7+random()*.6), random()*6, random()-.5));
      if (i%2 === 0) lights.push({p: [q.x+out.x*.1, q.y, q.z+out.z*.1], size: .11, kind: 2, color: 0xffd48c});
    }
    for (const t of [0, 1]) { const q = bl.clone().addScaledVector(along, t).addScaledVector(out, .18); bows.push(at(q.x, q.y-.08, q.z)); }
  }
  if (swag.length) { instanced(sprig, green, swag); instanced(new THREE.SphereGeometry(.07, 8, 6), std({color: 0xc0182a, emissive: 0x3a0505}), bows); }

  // torches
  const ground = TORCHES.map(([x, z]) => [x, api.terrain(x, z), z]);
  instanced(cyl(.045, .06, 1.7, 8), dark, ground.map(([x, y, z]) => at(x, y+.85, z)));
  instanced(new THREE.CylinderGeometry(.17, .09, .24, 9, 1, true), std({color: 0x2a2522, metalness: .4, side: THREE.DoubleSide}), ground.map(([x, y, z]) => at(x, y+1.8, z)));
  for (const [x, y, z] of ground) {
    lights.push({p: [x, y+2.22, z], size: .85, kind: 1}, {p: [x+.05, y+2.1, z-.04], size: .55, kind: 1});
    lamps.push({p: [x, y+2.3, z], power: 1.7, phase: random()*100, flame: true});
  }

  // strings of lights between poles
  const poles = POLES.map(([x, z]) => [x, api.terrain(x, z), z]);
  instanced(cyl(.05, .07, 4.6, 8), dark, poles.map(([x, y, z]) => at(x, y+2.3, z)));
  const wire = [];
  for (const [i, j] of STRINGS) {
    const a = poles[i], b = j === 'T' ? [TREE[0], ty+H-6.1, TREE[1]] : poles[j], len = Math.hypot(b[0]-a[0], b[2]-a[2]), n = Math.round(len/.55);
    let last = null;
    for (let k = 0; k <= n; k++) {
      const t = k/n, p = [a[0]+(b[0]-a[0])*t, a[1]+4.5+(b[1]-a[1])*t - Math.sin(Math.PI*t)*Math.min(1.1, len*.045), a[2]+(b[2]-a[2])*t];
      if (last) wire.push(...last, ...p); last = p;
      lights.push({p: [p[0], p[1]-.08, p[2]], size: .21, kind: 2, color: 0xffd08a});
    }
  }
  const wires = new THREE.BufferGeometry(); wires.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  group.add(new THREE.LineSegments(wires, new THREE.LineBasicMaterial({color: 0x14110e})));
  group.add(glows(lights));

  // walk mode goes round the stalls, the tree, the torches and the poles
  const posts = [...TORCHES.map(([x, z]) => [x, z, .3]), ...POLES.map(([x, z]) => [x, z, .25]), [TREE[0], TREE[1], 4.1],
    ...FIRES.map(([x, z]) => [x, z, .5]), ...TABLES.map(([x, z]) => [x, z, 1.25]), ...FIRS.map(([x, z]) => [x, z, .45]), ...LANTERNS.map(([x, z]) => [x, z, .2])];
  const blocked = (x, z) => posts.some(([px, pz, r]) => Math.hypot(x-px, z-pz) < r) || stalls.some(s => {
    const dx = x-s.x, dz = z-s.z, u = dx*Math.cos(s.a)-dz*Math.sin(s.a), v = dx*Math.sin(s.a)+dz*Math.cos(s.a);
    return Math.abs(u) < 1.75*BIG && v > -1.2*BIG && v < 1.35*BIG;
  });
  return {group, lamps, blocked, moveOut(p) {                          // nobody is left standing inside a stall
    if (!blocked(p.x, p.z)) return;
    for (let r = .5; r < 6; r += .5) for (let a = 0; a < 6.3; a += .5) {
      const x = p.x+Math.cos(a)*r, z = p.z+Math.sin(a)*r;
      if (!blocked(x, z) && !api.occupied(x, z)) { p.x = x; p.z = z; return; }
    }
  }};
}
