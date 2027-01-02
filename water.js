// Water falling from the fountain spouts: each stream follows its arc with streaks that travel at the speed of free
// fall, breaks into drops near the bottom, splashes where it lands and spreads rings on the surface.
import * as THREE from './vendor/three.module.js';

const NEAR = 55;                                                      // metres: beyond this the water is not drawn
export function build(api, {U}) {
  const group = new THREE.Group(); group.visible = false;
  const time = {value: 0}, dim = {value: 0}, scale = {value: 800};
  let sites = [], last = 0;
  const TINT = 'uniform float dim; vec3 tint(vec3 c){ return mix(c, c*vec3(.34,.42,.6), dim); }';
  const NOISE = 'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x), mix(h(i+vec2(0.,1.)),h(i+1.),f.x), f.y); }';
  const material = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: {time, dim, scale}, vertexShader, fragmentShader});

  // the falling column: uv.x goes round it, uv.y is the time since leaving the spout (0 to 1)
  const stream = material(`attribute float fall; attribute vec3 out_; uniform float time; varying vec2 v; varying float vT, vEdge;
    void main(){ v=uv; vT=fall; vec3 p=position; float t=uv.y;
      p += out_ * (sin(time*19.-t*26.)*.006 + sin(time*31.-t*41.)*.004) * t;       // the column trembles as it falls
      vec4 mv=modelViewMatrix*vec4(p,1.); vEdge=abs(dot(normalize(normalMatrix*normal), normalize(-mv.xyz)));
      gl_Position=projectionMatrix*mv; }`,
    `uniform float time; varying vec2 v; varying float vT, vEdge; ${TINT} ${NOISE}
    void main(){ float s=v.y - time/vT;                                             // moves with the water
      float a=n(vec2(v.x*7., s*13.)), b=n(vec2(v.x*13.+4., s*34.));
      float body=.34+.3*a+.45*smoothstep(.55,.95,b);
      float broken=smoothstep(.55,1.,v.y); body*=mix(1., smoothstep(.3,.65,n(vec2(v.x*4., s*21.))), broken);
      vec3 c=mix(vec3(.62,.76,.82), vec3(1.), smoothstep(.45,.9,b)*.9 + (1.-vEdge)*.5);
      gl_FragColor=vec4(tint(c), clamp(body*(.55+.45*vEdge) + (1.-vEdge)*.18, 0., .92)); }`);

  // drops: thrown up where the stream lands, and a few shaken loose on the way down
  const drops = material(`attribute vec3 vel; attribute vec3 info; uniform float time, scale; varying float vA;
    void main(){ float life=info.x, t=fract(time/life+info.y)*life;
      vec3 p=position + vel*t - vec3(0., 4.9*t*t, 0.); vA=1.-smoothstep(.6,1.,t/life);
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(info.z*scale/-mv.z, 1., 14.); }`,
    `varying float vA; ${TINT}
    void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard;
      gl_FragColor=vec4(tint(vec3(.9,.96,1.)), vA*(1.-r*r)*.85); }`);

  // rings and foam on the water around the point of impact
  const rings = material('varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `uniform float time; varying vec2 v; ${TINT} ${NOISE}
    void main(){ float r=length(v); if(r>1.) discard;
      float wave=pow(max(0., sin((r*3.2 - time*2.6)*6.283)), 6.) * (1.-r);
      float foam=smoothstep(.34,.0,r) * (.45+.55*n(v*9.+vec2(time*7., -time*5.)));
      gl_FragColor=vec4(tint(vec3(.86,.94,.97)), clamp(wave*.55 + foam*.8, 0., .85)); }`);

  function make(site, random) {
    const g = new THREE.Group(); g.userData.noCover = true;
    const P = [], N = [], UV = [], FALL = [], OUT = [], I = [], dp = [], dv = [], di = [];
    for (const [x, y, z, ox, oz, drop] of site.streams) {
      const SEG = 20, RND = 7, base = P.length/3, T = Math.sqrt(2*Math.max(.05, drop)/9.81);
      const at = t => new THREE.Vector3(x+ox*t, y-drop*t*t, z+oz*t);
      const side = new THREE.Vector3(-oz, 0, ox); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
      for (let i = 0; i <= SEG; i++) {
        const t = i/SEG, c = at(t), d = new THREE.Vector3(ox, -2*drop*t, oz).normalize();
        const e = new THREE.Vector3().crossVectors(d, side).normalize(), r = .017 + .016*t*t;
        for (let k = 0; k <= RND; k++) {
          const a = k/RND*Math.PI*2, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a));
          P.push(c.x+n.x*r, c.y+n.y*r, c.z+n.z*r); N.push(n.x, n.y, n.z); UV.push(k/RND, t); FALL.push(T); OUT.push(side.x, 0, side.z);
        }
      }
      for (let i = 0; i < SEG; i++) for (let k = 0; k < RND; k++) {
        const a = base+i*(RND+1)+k, b = a+RND+1; I.push(a, b, a+1, a+1, b, b+1);
      }
      const hit = at(1);
      for (let i = 0; i < 46; i++) {                                    // splash
        const a = random()*6.283, out = .08+random()*.38, up = .45+random()*.95, life = 2*up/9.81;
        dp.push(hit.x, hit.y+.01, hit.z); dv.push(Math.cos(a)*out, up, Math.sin(a)*out); di.push(life, random(), .014+random()*.018);
      }
      for (let i = 0; i < 14; i++) {                                    // loose drops beside the column
        const t = .35+random()*.55, c = at(t);
        dp.push(c.x+(random()-.5)*.04, c.y, c.z+(random()-.5)*.04); dv.push(ox/T+(random()-.5)*.1, -2*drop*t/T, oz/T+(random()-.5)*.1);
        di.push(Math.max(.08, T*(1-t)), random(), .012+random()*.012);
      }
      const R = drop < .35 ? .16 : .3, ring = new THREE.Mesh(new THREE.PlaneGeometry(2*R, 2*R).rotateX(-Math.PI/2), rings);
      ring.position.set(hit.x, hit.y+.008, hit.z); ring.renderOrder = 3; g.add(ring);
    }
    const tube = new THREE.BufferGeometry();
    for (const [name, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['fall', FALL, 1], ['out_', OUT, 3]]) tube.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    tube.setIndex(I);
    const spray = new THREE.BufferGeometry();
    for (const [name, a] of [['position', dp], ['vel', dv], ['info', di]]) spray.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
    tube.computeBoundingSphere(); spray.computeBoundingSphere(); spray.boundingSphere.radius += .5;
    const column = new THREE.Mesh(tube, stream), points = new THREE.Points(spray, drops);
    column.renderOrder = 4; points.renderOrder = 5; g.add(column, points);
    g.traverse(o => { o.raycast = () => {}; });                        // never in the way of a click
    return g;
  }

  fetch('geodata/water.json', {cache: 'no-cache'}).then(r => r.json()).then(d => {
    let seed = 7; const random = () => (seed = (seed*16807)%2147483647)/2147483647;
    sites = Object.values(d).flat().map(s => ({...s, mesh: make(s, random)}));
    for (const s of sites) group.add(s.mesh);
    api.invalidate();
  });

  return {group,
    tick(now) {                                                        // true when the picture has to be drawn again
      if (now - last < 32 || document.hidden) return false;
      const c = api.camera.position; let any = false;
      for (const s of sites) { s.mesh.visible = Math.hypot(s.x-c.x, s.z-c.z, s.y-c.y) < NEAR; any ||= s.mesh.visible; }
      const was = group.visible; group.visible = any;
      if (!any) return was;
      last = now; time.value = (now/1000) % 600;
      dim.value = U.scOn.value ? (U.scSnow.value || U.scAmb.value.x < .4 ? .75 : .3) : 0;
      scale.value = api.renderer.domElement.height * .5 * api.camera.projectionMatrix.elements[5];
      return true;
    },
    state: () => ({sites: sites.length, shown: sites.filter(s => s.mesh.visible).length, on: group.visible, time: time.value})};
}
