// Falling snow around the camera, moved in the vertex shader. A height picture of the town, drawn from above
// each time the camera has moved a few metres, keeps flakes out from under roofs, arches and gateways and
// tells the ground where not to lie white.
import * as THREE from './vendor/three.module.js';

const SPAN = 64, RES = 512, CELLS = 64;                              // metres covered, height picture size, ground cells

export function build(api, {U, phone, pointScale, time}) {
  const N = phone ? 2600 : 9000, seed = new Float32Array(N*3), size = new Float32Array(N);
  for (let i = 0; i < N; i++) { seed.set([Math.random(), Math.random(), Math.random()], i*3); size[i] = Math.pow(Math.random(), 2.2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));

  const target = new THREE.WebGLRenderTarget(RES, RES, {type: THREE.FloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true});
  const rect = new THREE.Vector3(0, 0, SPAN);
  const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false,
    uniforms: {time, pointScale, cover: {value: target.texture}, rect: {value: rect}},
    vertexShader: `attribute float size; uniform float time, pointScale; uniform sampler2D cover; uniform vec3 rect; varying float vA;
      void main(){
        vec3 box=vec3(44.,24.,44.);
        vec3 p=position*box;
        float fall=.55+size*.75+fract(position.x*17.)*.25;            // bigger flakes fall a little faster
        p.y-=time*fall;
        float gust=sin(time*.13)*1.6+sin(time*.047)*2.4;              // light wind that rises and drops
        p.x+=time*.42+gust+sin(time*(.5+position.x)+position.z*40.)*.38;
        p.z+=time*.16+gust*.4+cos(time*(.4+position.z)+position.x*40.)*.38;
        vec3 o=cameraPosition-vec3(box.x*.5, box.y*.38, box.z*.5);    // the snowfall stays centred on the camera
        p=mod(p-o,box)+o;
        float top=texture2D(cover, vec2((p.x-rect.x)/rect.z, 1.-(p.z-rect.y)/rect.z)).r-1000.;
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        if(p.y<top) gl_Position=vec4(2.,2.,2.,1.);                    // under a roof, arch or the ground: none
        float px=(.022+size*.05)*pointScale/-mv.z;
        gl_PointSize=clamp(px,1.3,14.);
        vA=clamp(px/1.3,.35,1.)*smoothstep(.35,1.2,-mv.z);
      }`,
    fragmentShader: `varying float vA; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(.95,.97,1., smoothstep(1.,.25,r)*.9*vA); }`});
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; points.renderOrder = 7; points.userData.noCover = true;

  const top = new THREE.OrthographicCamera(-SPAN/2, SPAN/2, SPAN/2, -SPAN/2, 1, 700);
  top.up.set(0, 0, -1);
  const height = new THREE.ShaderMaterial({side: THREE.DoubleSide,
    vertexShader: `varying float y; void main(){ vec4 w=vec4(position,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      w=modelMatrix*w; y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(y+1000.,0.,0.,1.); }'});
  const pixels = new Float32Array(RES*RES*4), at = new THREE.Vector2(1e9, 1e9), black = new THREE.Color(0, 0, 0), keep = new THREE.Color();
  let meshes = 0, next = 0;

  function capture(cx, cz) {
    const r = api.renderer, scene = api.scene;
    rect.set(cx-SPAN/2, cz-SPAN/2, SPAN);
    top.position.set(cx, 500, cz); top.lookAt(cx, 0, cz); top.updateMatrixWorld();
    const hidden = [];
    for (const o of scene.children) if (o.visible && (o.isPoints || o.isSprite || o.userData.noCover || o.isInstancedMesh)) { o.visible = false; hidden.push(o); }
    const back = scene.background, over = scene.overrideMaterial, alpha = r.getClearAlpha();
    r.getClearColor(keep); scene.background = null; scene.overrideMaterial = height;
    r.setRenderTarget(target); r.setClearColor(black, 1); r.clear(); r.render(scene, top);
    r.readRenderTargetPixels(target, 0, 0, RES, RES, pixels);
    r.setRenderTarget(null); r.setClearColor(keep, alpha); scene.background = back; scene.overrideMaterial = over;
    for (const o of hidden) o.visible = true;
    // which 1 m cells around the camera have something overhead
    const bits = U.scCover.value, cell = SPAN/CELLS; bits.fill(0);
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const x = rect.x+(i+.5)*cell, z = rect.y+(j+.5)*cell;
      const px = Math.floor((i+.5)/CELLS*RES), py = Math.floor((1-(j+.5)/CELLS)*RES);
      if (pixels[(py*RES+px)*4]-1000 > api.terrain(x, z)+2.1) { const k = j*CELLS+i; bits[k>>5] |= 1<<(k&31); }
    }
    U.scCoverRect.value.set(rect.x, rect.y, cell, 0);
  }
  return {points, update(now) {
    const c = api.camera.position;
    let n = api.scene.children.length;                               // more of the town has arrived: draw it again
    if (Math.hypot(c.x-at.x, c.z-at.y) > 7 || (now > next && n !== meshes)) { at.set(c.x, c.z); meshes = n; next = now+2500; capture(c.x, c.z); }
  }};
}
