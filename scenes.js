// Scene modes: Day, Summer dusk, Christmas with snow, Christmas without snow. One town model; the modes only
// change light, sky and what is added. Everything here is made in code, so no extra pictures are downloaded.
import * as THREE from './vendor/three.module.js';

let church = null;                                                   // inside St. Jakob
let water = null;                                                    // the fountains' falling water
export const inside = () => !!church?.isInside();
export const walkChurch = (dx, dz) => !!church?.walk(dx, dz);

export const phone = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 600;
const NL = phone ? 12 : 24;                                          // lamps that light the surfaces around the camera

export const U = {
  scOn: {value: 0}, scSnow: {value: 0}, scAmb: {value: new THREE.Vector3(1, 1, 1)},
  scSun: {value: new THREE.Vector3()}, scSunDir: {value: new THREE.Vector3(-1, .25, -.35).normalize()},
  scLamp: {value: new THREE.Vector3(1.9, 1.0, .34)}, scLamps: {value: Array.from({length: NL}, () => new THREE.Vector4())},
  scCoverRect: {value: new THREE.Vector4(0, 0, 1, 0)}, scCover: {value: new Uint32Array(128)}
};
const OFF = {value: 0}, ON = {value: 1}, DUSTING = {value: -1};

// ---- every material in the town gets the same grading step, added where its fog is applied ----------------
THREE.ShaderChunk.fog_pars_vertex += '\nvarying vec3 vScW;\n';
THREE.ShaderChunk.fog_vertex += '\nvScW = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);\n';
THREE.ShaderChunk.fog_pars_fragment += `
varying vec3 vScW;
uniform float scOn, scSnow, scGround;
uniform vec3 scAmb, scSun, scSunDir, scLamp;
uniform vec4 scLamps[${NL}];
uniform vec4 scCoverRect;
uniform uvec4 scCover[32];
float scBit(ivec2 g){ if(g.x<0||g.y<0||g.x>63||g.y>63) return 0.; int i=g.y*64+g.x; return (scCover[i>>7][(i>>5)&3] & (1u<<uint(i&31)))!=0u ? 1. : 0.; }
float scCovered(vec2 p){ vec2 q=(p-scCoverRect.xy)/scCoverRect.z-.5; ivec2 g=ivec2(floor(q)); vec2 f=q-floor(q);
  return mix(mix(scBit(g),scBit(g+ivec2(1,0)),f.x), mix(scBit(g+ivec2(0,1)),scBit(g+ivec2(1,1)),f.x), f.y); }
float scHash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float scNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(scHash(i),scHash(i+vec2(1.,0.)),f.x), mix(scHash(i+vec2(0.,1.)),scHash(i+1.),f.x), f.y); }
`;
THREE.ShaderChunk.fog_fragment = `
if(scOn>.5){
  vec3 c = gl_FragColor.rgb;
  vec3 n = normalize(cross(dFdx(vScW), dFdy(vScW)));
  if(dot(n, cameraPosition - vScW) < 0.) n = -n;                    // the side we are looking at
  if(scSnow > .5){
    float s = smoothstep(.28,.6,n.y);                               // only what faces the sky
    if(scGround > .5) s *= 1. - .95*scCovered(vScW.xz);             // none under roofs, arches and gateways
    if(scGround < -.5) s *= .3;                                     // only a dusting on the tree
    float a = scNoise(vScW.xz*.9), b = scNoise(vScW.xz*7.);
    s *= scGround > .5 ? .74 + .26*a : .82 + .18*a;
    float lum = dot(c, vec3(.3,.55,.15));
    c = mix(c, vec3(.88,.91,.97) * (.9 + .1*b) * mix(1., .55 + lum, .22), s*.93);
  }
  vec3 light = scAmb + scSun * max(dot(n, scSunDir), 0.);
  float lamps = 0.;
  for(int i=0; i<${NL}; i++){
    vec4 l = scLamps[i]; if(l.w <= 0.) continue;
    vec3 d = l.xyz - vScW; float r2 = dot(d,d); if(r2 > 121.) continue;
    float w = 1. - r2/121.;
    lamps += l.w * w*w / (1. + r2*.16) * (.4 + .6*abs(dot(n, d*inversesqrt(r2+.01))));
  }
  lamps = lamps / (1. + lamps*.75);                                // pools of warm light, not glare
  vec3 lit = c*light + c*scLamp*lamps + scLamp*.01*lamps;
  gl_FragColor.rgb = lit / max(vec3(1.), lit*.9);
}
` + THREE.ShaderChunk.fog_fragment;

Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
  configurable: true,
  get() {
    const own = this._ownCompile;
    return (shader, renderer) => {
      if (own) own.call(this, shader, renderer);
      Object.assign(shader.uniforms, U);
      shader.uniforms.scGround = this.userData.snowGround ? ON : this.userData.dusting ? DUSTING : OFF;
      shader.uniforms.scOn = this.userData.noGrade ? OFF : U.scOn;
    };
  },
  set(f) { this._ownCompile = f; }
});
THREE.Material.prototype.customProgramCacheKey = function () { return this._ownCompile ? this._ownCompile.toString() : ''; };

// ---- sky ----------------------------------------------------------------------------------------------------
const SKIES = {                                                      // horizon, mid, zenith, fog, fog density
  day: null,
  dusk:  {h: [.99,.60,.32], m: [.72,.45,.55], z: [.20,.27,.52], fog: [.66,.45,.44], d: .0010, stars: .15, sun: 1},
  snow:  {h: [.24,.29,.40], m: [.13,.17,.28], z: [.05,.07,.15], fog: [.19,.23,.33], d: .0042, stars: .2, sun: 0},
  night: {h: [.13,.19,.33], m: [.05,.09,.21], z: [.01,.02,.08], fog: [.08,.11,.21], d: .0012, stars: 1, sun: 0}
};
const LIGHT = {
  dusk:  {amb: [.56,.47,.60], sun: [.78,.40,.10], dir: [-1,.22,-.4], lamps: .45},
  snow:  {amb: [.33,.39,.58], sun: [.10,.12,.18], dir: [.4,.75,.35], lamps: 1},
  night: {amb: [.22,.26,.44], sun: [.13,.16,.26], dir: [.4,.75,.35], lamps: 1}
};
function makeSky() {
  const m = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {h: {value: new THREE.Vector3()}, m: {value: new THREE.Vector3()}, z: {value: new THREE.Vector3()}, stars: {value: 0}, sun: {value: 0}},
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 h,m,z; uniform float stars,sun; varying vec3 d;
      float hh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c = y<.22 ? mix(h,m,y/.22) : mix(m,z,smoothstep(.22,.9,y));
        vec3 west=normalize(vec3(-1.,.06,-.4));
        float g=max(dot(v,west),0.); c += sun*(vec3(.55,.25,.02)*pow(g,8.) + vec3(.6,.5,.3)*pow(g,600.));
        vec3 cell=floor(v*260.); float s=step(.9975,hh(cell)); c += stars*s*smoothstep(.05,.3,v.y)*(.35+.65*hh(cell+7.));
        gl_FragColor=vec4(c,1.); }`});
  const s = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 16), m);
  s.renderOrder = -10; s.frustumCulled = false; s.userData.noCover = true; s.visible = false;
  return s;
}

// ---- flames, lantern glows and fairy-light bulbs: one soft point each --------------------------------------
export const time = {value: 0}, pointScale = {value: 800};
export function glows(list) {                                        // {p:[x,y,z], size, kind 0 glow 1 flame 2 bulb 3 twinkling bulb, color}
  const n = list.length, pos = new Float32Array(n*3), col = new Float32Array(n*3), a = new Float32Array(n*3);
  list.forEach((g, i) => {
    pos.set(g.p, i*3); new THREE.Color(g.color ?? 0xffb45a).toArray(col, i*3);
    a.set([g.size, g.kind ?? 0, Math.random()*100], i*3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('tint', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('info', new THREE.BufferAttribute(a, 3));
  const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: {time, pointScale},
    vertexShader: `attribute vec3 tint, info; uniform float time, pointScale; varying vec3 vT; varying float vK, vF, vS;
      void main(){ vK=info.y; vT=tint; vS=info.z;
        float t=time*7.+info.z; vF=.82+.18*sin(t)*sin(t*1.73+1.)+.06*sin(t*4.1);
        if(info.y>1.5) vF=.85+.15*sin(time*1.7+info.z);
        if(info.y>2.5) vF=.18+1.5*pow(max(sin(time*(2.+fract(info.z*.137)*2.8)+info.z),0.),4.);   // a twinkler: mostly low, then a flash
        vec4 mv=modelViewMatrix*vec4(position,1.); mv.xyz*=1.-.12/max(length(mv.xyz),1.);
        gl_Position=projectionMatrix*mv; gl_PointSize=clamp(info.x*pointScale*(info.y>2.5 ? .75+.7*vF : .9+.1*vF)/-mv.z, 1.5, 220.); }`,
    fragmentShader: `uniform float time; varying vec3 vT; varying float vK, vF, vS;
      void main(){ vec2 q=gl_PointCoord*2.-1.; float a;
        if(vK>.5 && vK<1.5){                                          // a flame: wide at the foot, licking at the tip
          float h=(1.-q.y)*.5; float sway=sin(time*9.+vS+q.y*4.)*.16*h + sin(time*5.3+vS*2.)*.1*h;
          float w=.42*(1.-h*h)*smoothstep(0.,.25,h)+.02;
          float body=smoothstep(w, w*.25, abs(q.x-sway))*smoothstep(1.,.55,h*(1.25-.25*vF));
          float core=smoothstep(.5,0.,length(vec2(q.x*2.4,(q.y-.45)*1.6)));
          vec3 c=mix(vec3(1.,.28,.03), vec3(1.,.78,.25), smoothstep(.75,.2,h))*body + vec3(1.,.95,.7)*core;
          float halo=exp(-dot(q,q)*3.5)*.28;
          gl_FragColor=vec4(c*vF + vec3(1.,.45,.12)*halo, 1.); return; }
        float r=length(q);
        if(vK>2.5){                                                   // a twinkler is a little star: 4, 6 or 8 points, each turned its own way
          float kind=mod(floor(vS),3.), n=4.+2.*kind, turn=fract(vS*.731)*6.283;
          float ray=pow(abs(cos((atan(q.y,q.x)+turn)*n*.5)), 14.+10.*kind);
          float arm=ray*smoothstep(1.,.12,r)*(.75+.25*cos((atan(q.y,q.x)+turn)*2.));      // some arms shorter than others
          a = arm + exp(-r*r*26.) + exp(-r*r*7.)*.16;
          gl_FragColor=vec4(mix(vT, vec3(1.), exp(-r*r*45.))*a*min(vF,1.35), 1.); return; }
        a = vK>1.5 ? smoothstep(.45,.15,r) + exp(-r*r*5.)*.35 : smoothstep(.3,.08,r)*.9 + exp(-r*r*4.5)*.42;
        gl_FragColor=vec4(vT*a*vF, 1.); }`});
  const points = new THREE.Points(geo, mat);
  points.renderOrder = 6; points.userData.noCover = true; geo.computeBoundingSphere();
  return points;
}

// ---- wall lanterns along the streets ------------------------------------------------------------------------
// name, spacing in metres, lamp posts where no wall is near, which part of the street
const nearChurch = (x, z) => Math.hypot(x+12, z+38) < 72;
const STREETS = [['Herrngasse', 12, true], ['Obere Schmiedgasse', 12, true], ['Marktplatz', 12, false],
  ['Untere Schmiedgasse', 10, false], ['Plönlein', 10, false], ['Hafengasse', 10, false], ['Rödergasse', 11, false, x => x < 415],
  ['Kirchplatz', 11, false, nearChurch], ['Kirchgasse', 11, false, nearChurch], ['Klingengasse', 11, false, nearChurch], ['Klostergasse', 11, false, nearChurch], ['Galgengasse', 17, false, null, 13]];
// worked out a few milliseconds at a time, so the town stays usable while it is done
async function lanternSites(api) {
  const out = [];
  let since0 = performance.now();
  for (const [name, every, mayPost, part, reach = 7.5] of STREETS) {
    let side = 1, since = every/2;
    for (const road of api.data().roads.filter(r => r.name === name)) {
      for (let i = 1; i < road.p.length; i++) {
        const [ax, az] = road.p[i-1], [bx, bz] = road.p[i], len = Math.hypot(bx-ax, bz-az);
        if (len < .1) continue;
        const dx = (bx-ax)/len, dz = (bz-az)/len;
        for (let t = 0; t < len; t += .5) {
          if (performance.now()-since0 > 10) { await new Promise(r => setTimeout(r)); since0 = performance.now(); }
          since += .5; if (since < every) continue;
          const x = ax+dx*t, z = az+dz*t;
          if (part && !part(x, z)) continue;
          let placed = false;
          for (const s of [side, -side]) {                            // on the house front, on one side
            const nx = -dz*s, nz = dx*s; let hit = 0;
            for (let d = 1.2; d < reach; d += .12) if (api.wallDistance(x+nx*d, z+nz*d) < .3) { hit = d; break; }
            if (!hit) continue;
            const lx = x+nx*(hit-.18), lz = z+nz*(hit-.18);
            if (out.some(o => Math.hypot(o.x-lx, o.z-lz) < 7)) continue;
            out.push({x: lx, z: lz, y: api.terrain(lx, lz)+2.95, nx: -nx, nz: -nz});
            since = 0; side = -s; placed = true; break;
          }
          if (!placed && mayPost) {                     // the street is wide here: a lamp on a post
            const nx = -dz*side, nz = dx*side, lx = x+nx*3.4, lz = z+nz*3.4;
            if (!api.occupied(lx, lz) && !out.some(o => Math.hypot(o.x-lx, o.z-lz) < 7)) {
              out.push({x: lx, z: lz, y: api.terrain(lx, lz)+2.8, nx: -nx, nz: -nz, post: true});
              since = 0; side = -side;
            }
          }
        }
      }
    }
  }
  return out;
}
async function lanterns(api) {
  const sites = await lanternSites(api), group = new THREE.Group(), o = new THREE.Object3D();
  const iron = new THREE.MeshBasicMaterial({color: 0x1c1a18}), glass = new THREE.MeshBasicMaterial({color: 0xffc97a, toneMapped: false});
  glass.userData.noGrade = true;
  const parts = [                                                    // geometry, material, offset (along arm, up)
    [new THREE.BoxGeometry(.05,.05,.55), iron, -.1, .34], [new THREE.BoxGeometry(.2,.3,.2), glass, .14, 0],
    [new THREE.ConeGeometry(.2,.16,4).rotateY(Math.PI/4), iron, .14, .23], [new THREE.BoxGeometry(.24,.04,.24), iron, .14, -.17]];
  for (const [g, m, along, up] of parts) {
    const inst = new THREE.InstancedMesh(g, m, sites.length);
    sites.forEach((s, i) => { o.position.set(s.x+s.nx*along, s.y+up, s.z+s.nz*along); o.rotation.set(0, Math.atan2(s.nx, s.nz), 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
    inst.computeBoundingSphere(); group.add(inst);
  }
  const posts = sites.filter(s => s.post), pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .07, 3.3, 8), iron, posts.length);
  posts.forEach((s, i) => { o.position.set(s.x-s.nx*.12, s.y-1.3, s.z-s.nz*.12); o.rotation.set(0, 0, 0); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); });
  pole.computeBoundingSphere(); group.add(pole);
  const at = s => [s.x+s.nx*.14, s.y, s.z+s.nz*.14];
  group.add(glows(sites.map(s => ({p: at(s), size: .95, kind: 0, color: 0xffa64a}))));
  group.add(glows(sites.map(s => ({p: [s.x+s.nx*.14, s.y+.02, s.z+s.nz*.14], size: .3, kind: 1}))));       // the flame inside
  return {group, posts, lamps: sites.map(s => ({p: at(s), power: 1.5, flame: true, phase: Math.random()*100}))};
}

// ---- switching ----------------------------------------------------------------------------------------------
export const MODES = [['day','Day'], ['dusk','Summer dusk'], ['snow','Christmas · snow'], ['night','Christmas · no snow']];
let api, sky, moon = null, lamp = null, lit = null, market = null, snow = null, mode = 'day', near = [], nextNear = 0, dayFog, dayBack, lastDraw = 0, wanted = 'day';

let moonWords = null;
export const moonText = () => moonWords ? moonWords() : '';
export const sites = () => lamp ? lamp.lamps.map(l => l.p.map(v => Math.round(v))) : [];
export function blocked(x, z) {                                      // walk mode goes round stalls, torches and lamp posts
  if (lamp && lamp.group.visible && lamp.posts.some(s => Math.hypot(x-s.x, z-s.z) < .25)) return true;
  return !!(market && market.group.visible && market.blocked(x, z));
}

let lampMade = null, note = null;
function preparing(on) {                                              // a word while the first switch gets ready
  if (on && !note) {
    note = document.createElement('div'); note.textContent = 'Preparing the scene…';
    note.style.cssText = 'position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:30;background:#1f2f2cee;color:#e9eee9;border:1px solid #d8b45f;border-radius:8px;padding:.6em 1.2em;pointer-events:none';
    document.body.append(note);
  }
  if (note) note.hidden = !on;
}

async function set(next) {
  wanted = next;
  const christmas = next === 'snow' || next === 'night';
  // the first time, things have to be made: they stay hidden until they and their shaders are ready
  const fresh = next !== 'day' && (!lamp || christmas && (!lit || !market) || next === 'snow' && !snow);
  if (fresh) preparing(true);
  if (next !== 'day' && !lamp) await (lampMade ||= lanterns(api).then(l => { lamp = l; l.group.visible = false; api.scene.add(l.group); }));
  if (christmas && !lit) {
    const [w, list] = await Promise.all([import('./windows.js?v=' + api.version), fetch('windows.json?v=' + api.version).then(r => r.json())]);
    if (!lit) { lit = w.build(list, {time}); lit.userData.list = list; lit.visible = false; api.scene.add(lit); }
  }
  if (christmas && !market) { const m = await import('./market.js?v=' + api.version); if (!market) { market = m.build(api, {glows, windows: lit.userData.list}); market.group.visible = false; api.scene.add(market.group); } }
  if (next === 'snow' && !snow) { const s = await import('./snow.js?v=' + api.version); if (!snow) { snow = s.build(api, {U, phone, pointScale, time}); snow.points.visible = false; api.scene.add(snow.points); } }
  if (fresh) await api.renderer.compileAsync(api.scene, api.camera).catch(e => console.warn(e));
  if (wanted !== next) return;                                       // another button was pressed while loading
  preparing(false);
  mode = next;
  const sk = SKIES[mode], light = LIGHT[mode];
  U.scOn.value = sk ? 1 : 0; U.scSnow.value = mode === 'snow' ? 1 : 0;
  if (light) { U.scAmb.value.fromArray(light.amb); U.scSun.value.fromArray(light.sun); U.scSunDir.value.fromArray(light.dir).normalize(); }
  sky.visible = !!sk;
  if (moon) moon.day(!sk);
  if (sk) {
    for (const k of ['h','m','z']) sky.material.uniforms[k].value.fromArray(sk[k]);
    for (const k of ['stars','sun']) sky.material.uniforms[k].value = sk[k];
    api.scene.fog.color.setRGB(...sk.fog, THREE.SRGBColorSpace); api.scene.fog.density = sk.d;
  } else { api.scene.fog.color.copy(dayFog.color); api.scene.fog.density = dayFog.density; }
  if (lamp) lamp.group.visible = !!sk;
  if (market) market.group.visible = christmas;
  if (lit) lit.visible = christmas;
  if (snow) snow.points.visible = mode === 'snow';
  if (christmas) market.moveOut(api.position);
  near = []; nextNear = 0;
  const sel = document.querySelector('#sceneSelect'); if (sel) sel.value = mode;
  church?.setMood(next);
  api.sound?.changed();
  api.invalidate();
}

export function tick(now) {                                          // true when the picture has to be drawn again
  church?.tick(now);
  const wet = !!water?.tick(now);
  if (mode === 'day' || !api) return wet;
  if (now - lastDraw < 32) return wet;                               // about 30 pictures a second is enough
  lastDraw = now;
  const cam = api.camera.position, t = now/1000;
  time.value = t; sky.position.copy(cam);
  pointScale.value = api.renderer.domElement.height * .5 * api.camera.projectionMatrix.elements[5];
  if (now > nextNear) {
    nextNear = now + 300;
    const all = lamp.lamps.concat(market && market.group.visible ? market.lamps : []);
    near = all.map(l => [Math.hypot(l.p[0]-cam.x, l.p[2]-cam.z), l]).sort((a, b) => a[0]-b[0]).slice(0, NL).map(a => a[1]);
  }
  const k = LIGHT[mode].lamps;
  U.scLamps.value.forEach((v, i) => {
    const l = near[i];
    if (!l) return v.set(0, 0, 0, 0);
    const f = .88 + .08*Math.sin(t*9+l.phase)*Math.sin(t*5.7+l.phase*2) + .05*Math.sin(t*23+l.phase) * (l.flame ? 2.4 : 1);
    v.set(l.p[0], l.p[1], l.p[2], l.power*f*k);
  });
  if (snow && mode === 'snow') snow.update(now);
  return true;
}

export function init(hooks) {
  api = hooks; dayFog = {color: api.scene.fog.color.clone(), density: api.scene.fog.density};
  if (!api.renderer) return;                                         // the simple fallback drawing has no scene modes
  api.indoor = inside; api.glows = glows;
  import('./church.js?v=' + api.version).then(m => { church = m; window.__church = m; m.init(api); m.setMood(mode); });
  sky = makeSky(); api.scene.add(sky);
  import('./water.js?v=' + api.version).then(m => { water = m.build(api, {U}); window.__water = water; api.scene.add(water.group); });
  import('./moon.js?v=' + api.version).then(m => { moonWords = () => m.moonWords(); moon = m.makeMoon(api.invalidate); moon.mesh.raycast = () => {}; moon.day(mode === 'day'); api.scene.add(moon.mesh); });
  const css = document.createElement('style');
  css.textContent = `.scenes{margin-left:.6rem}#sceneSelect{background:#1f2f2c;color:#e9eee9;border:1px solid #ffffff44;border-radius:6px;padding:.45em .4em;font:inherit;font-size:.82rem;cursor:pointer}
header{gap:.6rem!important;padding:0 .9rem!important}@media(max-width:1500px){header .brand{min-width:0}header .brand b,header .brand small{display:none}}
@media(max-width:600px){.scenes{position:fixed;left:8px;bottom:150px;z-index:20;margin:0}#sceneSelect{padding:.6em}}`;
  document.head.append(css);
  const box = document.createElement('div'); box.className = 'scenes';          // one drop-down, to leave room on the bar
  box.innerHTML = `<select id="sceneSelect" aria-label="Scene" title="Scene">${MODES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>`;
  document.querySelector('header .mode').after(box);
  box.querySelector('select').onchange = e => { e.target.blur?.(); set(e.target.value); };      // keep the walking keys working
  import('./i18n-text.js?v=' + api.version).then(() => Promise.all([import('./finder.js?v=' + api.version), import('./history.js?v=' + api.version)])).then(([f, h]) => { f.init(api, api.goPlace); h.init(api); });
  import('./sound.js?v=' + api.version).then(m => m.init(api, () => mode));
  const first = new URLSearchParams(location.search).get('scene');
  if (first && MODES.some(m => m[0] === first)) set(first);
}
