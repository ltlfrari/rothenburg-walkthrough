// Candle-lit windows for the two Christmas scenes. windows.json holds each pane as four corners on the wall
// (top left, top right, bottom right, bottom left); a = 1 gives it a pointed top. Which windows are lit is a choice.
import * as THREE from './vendor/three.module.js';

export function build(list, {time}) {
  const pos = [], info = [], uv = [];
  list.forEach((w, i) => {
    const [a, b, c, d] = w.p, width = Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]), height = Math.hypot(d[0]-a[0], d[1]-a[1], d[2]-a[2]);
    const phase = (i*37.7) % 100, warm = (i*.618) % 1;
    for (const [p, u, v] of [[a,0,1],[b,1,1],[c,1,0],[a,0,1],[c,1,0],[d,0,0]]) { pos.push(...p); uv.push(u, v); info.push(phase, warm, w.a || 0, width/Math.max(height, .01)); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('at', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('info', new THREE.Float32BufferAttribute(info, 4));
  const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,      // "screen": the photo stays visible
    uniforms: {time},
    vertexShader: `attribute vec2 at; attribute vec4 info; varying vec2 vU; varying vec4 vI;
      void main(){ vU=at; vI=info; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float time; varying vec2 vU; varying vec4 vI;
      void main(){ vec2 u=vU;
        if(vI.z>.5 && u.y>.6){ float k=(u.y-.6)/.4; if(abs(u.x-.5) > .5*sqrt(max(0.,1.-k*k))) discard; }    // rounded head
        float t=time*6.+vI.x; float f=.86+.09*sin(t)*sin(t*.53+vI.x)+.05*sin(t*3.7);
        vec2 q=(u-vec2(.5,.38))*vec2(1.3,1.);
        float pool=1.-smoothstep(0.,.85,length(q));
        vec3 c=mix(vec3(.62,.30,.07), vec3(1.,.66,.24), vI.y*.5+pool*.5) * (.72+.5*pool);
        float bars = (vI.z>.5 || vI.w>.55) ? step(.035, abs(u.x-.5)) : 1.;                                    // glazing bars
        bars *= step(.025, abs(u.y-.62));
        float edge=smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x)*smoothstep(0.,.05,u.y)*smoothstep(1.,.95,u.y);
        gl_FragColor=vec4(c*f*edge*mix(.45,1.,bars), 1.); }`});
  const mesh = new THREE.Mesh(geo, mat);
  geo.computeBoundingSphere(); mesh.renderOrder = 5; mesh.userData.noCover = true;
  return mesh;
}
