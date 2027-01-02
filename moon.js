// The moon where it really is over Rothenburg at this moment, with today's phase. Drawn about nine times its true
// size so that the dark "seas" can be made out. Position from the usual short lunar series (good to about a degree).
import * as THREE from './vendor/three.module.js';

const LAT = 49.377, LON = 10.179, R = Math.PI/180;

export function moonNow(date = new Date()) {
  const d = date.getTime()/86400000 - 10957.5;                          // days since 1 Jan 2000, noon UT
  const e = 23.4397*R;
  const equ = (l, b) => [Math.atan2(Math.sin(l)*Math.cos(e) - Math.tan(b)*Math.sin(e), Math.cos(l)),
                         Math.asin(Math.sin(b)*Math.cos(e) + Math.cos(b)*Math.sin(e)*Math.sin(l))];
  const M = (134.963 + 13.064993*d)*R, F = (93.272 + 13.229350*d)*R, D = (297.850 + 12.190749*d)*R, Ms = (357.529 + .98560028*d)*R;
  const l = (218.316 + 13.176396*d + 6.289*Math.sin(M) + 1.274*Math.sin(2*D-M) + .658*Math.sin(2*D) + .214*Math.sin(2*M) - .186*Math.sin(Ms) - .114*Math.sin(2*F))*R;
  const b = (5.128*Math.sin(F) + .281*Math.sin(M+F) + .278*Math.sin(M-F) + .173*Math.sin(2*D-F))*R;
  const dist = 385001 - 20905*Math.cos(M) - 3699*Math.cos(2*D-M) - 2956*Math.cos(2*D);
  const [ra, dec] = equ(l, b);
  const ls = (280.459 + .98564736*d + 1.915*Math.sin(Ms) + .020*Math.sin(2*Ms))*R, [sra, sdec] = equ(ls, 0);
  const H = (280.16 + 360.9856235*d + LON)*R - ra, phi = LAT*R;
  let alt = Math.asin(Math.sin(phi)*Math.sin(dec) + Math.cos(phi)*Math.cos(dec)*Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H)*Math.sin(phi) - Math.tan(dec)*Math.cos(phi)) + Math.PI;    // from north, through east
  alt -= Math.asin(6371/dist)*Math.cos(alt);                            // seen from the ground, not the Earth's centre
  const elong = Math.acos(Math.sin(sdec)*Math.sin(dec) + Math.cos(sdec)*Math.cos(dec)*Math.cos(sra-ra));
  const phase = Math.atan2(149598000*Math.sin(elong), dist - 149598000*Math.cos(elong));                    // 0 = full, pi = new
  const limb = Math.atan2(Math.cos(sdec)*Math.sin(sra-ra), Math.sin(sdec)*Math.cos(dec) - Math.cos(sdec)*Math.sin(dec)*Math.cos(sra-ra));
  const q = Math.atan2(Math.sin(H), Math.tan(phi)*Math.cos(dec) - Math.sin(dec)*Math.cos(H));
  return {alt, az, phase, lit: (1 + Math.cos(phase))/2, waxing: Math.sin(limb) < 0, limb: limb - q, tilt: -q};
}

export function moonWords(m = moonNow()) {
  const name = m.lit > .97 ? 'Full moon' : m.lit < .03 ? 'New moon' : Math.abs(m.lit-.5) < .06 ? (m.waxing ? 'First quarter' : 'Last quarter')
    : (m.waxing ? 'Waxing ' : 'Waning ') + (m.lit > .5 ? 'gibbous' : 'crescent');
  const point = ['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(m.az/(45*R)) % 8];
  return `${name}, ${Math.round(m.lit*100)}% lit, ` + (m.alt > 0 ? `${Math.round(m.alt/R)}° up in the ${point}` : 'below the horizon just now');
}

export function makeMoon(invalidate) {
  const mat = new THREE.ShaderMaterial({depthWrite: false, fog: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {dir: {value: new THREE.Vector3(0, -1, 0)}, sun: {value: new THREE.Vector3(0, 0, 1)}, tilt: {value: 0}, lit: {value: 1}, day: {value: 1}},
    vertexShader: `uniform vec3 dir; varying vec2 q;
      void main(){ q=position.xy*8.;                                    // placed on screen, so it stays round near the edges
        mat3 view=mat3(viewMatrix);
        vec4 c=projectionMatrix*vec4(view*(dir*1000.),1.), t=projectionMatrix*vec4(view*(dir*1000.+vec3(0.,10.,0.)),1.);
        if(c.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float aspect=projectionMatrix[1][1]/projectionMatrix[0][0];
        vec2 u=normalize((t.xy/t.w - c.xy/c.w)*vec2(aspect,1.)), r=vec2(u.y,-u.x);
        vec2 o=(r*position.x + u*position.y)*8.*.04*projectionMatrix[1][1];          // disc radius .04 rad: 2.3 degrees
        gl_Position=c; gl_Position.xy+=o/vec2(aspect,1.)*c.w; gl_Position.z=c.w*.99999; }`,
    fragmentShader: `uniform vec3 sun; uniform float tilt, lit, day; varying vec2 q;
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float no(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x), mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x), f.y); }
      float fbm(vec2 p){ return .5*no(p) + .25*no(p*2.03) + .125*no(p*4.01) + .0625*no(p*8.1); }
      float sea(vec2 p, vec2 c, vec2 r){ return 1.-smoothstep(.35, 1.45, length((p-c)/r) + (fbm(p*9.)-.47)*1.8); }
      float crater(vec2 p, vec2 c, float r){ float d=length(p-c)/r; return smoothstep(1.6,1.,d)*smoothstep(.5,1.,d)*.6 + (1.-smoothstep(.0,.6,d))*.3; }
      void main(){ float r=length(q);
        float halo=(1.-day)*lit*.22*exp(-max(r-1.,0.)*1.1);
        if(r>1.02){ gl_FragColor=vec4(vec3(.55,.66,.9)*halo, 0.); return; }
        vec3 n=vec3(q, sqrt(max(0.,1.-r*r)));
        float c=cos(tilt), s=sin(tilt); vec2 m=vec2(c*q.x+s*q.y, -s*q.x+c*q.y);        // the face, turned as it hangs tonight
        float dark=0.;                                                                  // the maria, placed as on the near side
        dark=max(dark, sea(m, vec2(-.27,.50), vec2(.29,.23)));    // Imbrium
        dark=max(dark, sea(m, vec2(.22,.43), vec2(.17,.17)));     // Serenitatis
        dark=max(dark, sea(m, vec2(.37,.14), vec2(.24,.17)));     // Tranquillitatis
        dark=max(dark, sea(m, vec2(.70,.29), vec2(.12,.10)));     // Crisium
        dark=max(dark, sea(m, vec2(.64,-.08), vec2(.14,.22)));    // Fecunditatis
        dark=max(dark, sea(m, vec2(.45,-.26), vec2(.11,.12)));    // Nectaris
        dark=max(dark, sea(m, vec2(-.62,.14), vec2(.25,.48)));    // Procellarum
        dark=max(dark, sea(m, vec2(-.20,-.34), vec2(.22,.16)));   // Nubium
        dark=max(dark, sea(m, vec2(-.47,-.42), vec2(.12,.12)));   // Humorum
        dark=max(dark, sea(m, vec2(.02,.16), vec2(.14,.10)));     // Vaporum
        dark=max(dark, sea(m, vec2(-.05,.78), vec2(.40,.08))*.6);    // Frigoris
        float a=.84 + (fbm(m*5.)-.47)*.3 + (fbm(m*19.)-.47)*.22 - dark*.40;
        vec2 ty=m-vec2(-.08,-.69); float ang=atan(ty.y,ty.x), far=length(ty);
        a += smoothstep(.62,.9,no(vec2(ang*11.,1.)))*exp(-far*1.8)*.16;                  // Tycho's rays
        a += crater(m,vec2(-.08,-.69),.07)*.45 + crater(m,vec2(-.30,.17),.08)*.35 + crater(m,vec2(-.56,.13),.045)*.4
           + crater(m,vec2(-.68,.40),.035)*.5 + crater(m,vec2(.08,-.55),.05)*.2;
        float l=dot(n,sun), day_side=smoothstep(-.04,.16,l);
        float b=day_side*(.55+.45*pow(max(l,0.),.4))*(.86+.14*n.z);
        vec3 face=vec3(.95,.93,.86)*a*(b + .015*(1.-day_side)*(1.-day));                 // faint earthshine on the rest
        float in_=1.-smoothstep(.985,1.015,r);
        float cover=in_*day_side*mix(1.,.6,day);                                         // the unlit part is just sky
        gl_FragColor=vec4(face*in_*mix(1.,.95,day) + vec3(.55,.66,.9)*halo*(1.-cover), cover); }`});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -9; mesh.userData.noCover = true;
  const u = mat.uniforms;
  function update() {
    const m = moonNow();
    u.dir.value.set(Math.sin(m.az)*Math.cos(m.alt), Math.sin(m.alt), -Math.cos(m.az)*Math.cos(m.alt));
    u.sun.value.set(-Math.sin(m.limb)*Math.sin(m.phase), Math.cos(m.limb)*Math.sin(m.phase), Math.cos(m.phase));
    u.tilt.value = m.tilt; u.lit.value = m.lit;
    mesh.visible = m.alt > -.02;
    invalidate();
  }
  update(); setInterval(update, 30000);
  return {mesh, day: on => { u.day.value = on ? 1 : 0; invalidate(); }};
}
