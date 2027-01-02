import * as THREE from './vendor/three.module.js';
const $=s=>document.querySelector(s), V=(x,y,z)=>new THREE.Vector3(x,y,z);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9fc5dc); scene.fog=new THREE.FogExp2(0xb4c6cc,.00078);
let software=false, renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){software=true;let c=document.createElement('canvas');renderer={domElement:c,capabilities:{getMaxAnisotropy:()=>1},setSize(w,h){c.width=Math.min(w,1080);c.height=Math.round(c.width*h/w)},setPixelRatio(){},render(s,cam){drawSoftware(cam)}};}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));if(!software){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;}renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;$('#stage').appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.15,3500);camera.rotation.order='YXZ';
scene.add(new THREE.HemisphereLight(0xe8f4ff,0x727052,1.6)); const sun=new THREE.DirectionalLight(0xffe6ba,2.5);sun.position.set(-400,750,-500);scene.add(sun);scene.add(sun.target);if(!software){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=-72;c.right=72;c.top=72;c.bottom=-72;c.near=5;c.far=350;sun.shadow.bias=-0.00014;sun.shadow.normalBias=.025;sun.shadow.radius=2.5;c.updateProjectionMatrix()} const fill=new THREE.DirectionalLight(0xc8dfff,.3);fill.position.set(500,200,400);scene.add(fill);
let seed=92626; function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296} const between=(a,b)=>a+rand()*(b-a), pick=a=>a[Math.floor(rand()*a.length)], clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const textureLoader=new THREE.TextureLoader();function photoTex(n,repeat=1){let t=textureLoader.load('assets/'+n+'.jpg');t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
const groundMat=new THREE.MeshStandardMaterial({color:0x758653,roughness:1}), roadMat=new THREE.MeshStandardMaterial({map:photoTex('cobbles'),color:0xd6cfc0,roughness:1}), stoneMat=new THREE.MeshStandardMaterial({map:photoTex('stone'),color:0xb9ae93,roughness:1}), wallMat=new THREE.MeshStandardMaterial({map:photoTex('stone'),color:0xd0c3a6,roughness:1}), woodMat=new THREE.MeshStandardMaterial({map:photoTex('wood'),color:0x66513d,roughness:1});
function normalTex(n){let t=textureLoader.load('assets/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
const plonPave=new THREE.MeshStandardMaterial({map:photoTex('cobbles-plon-hd'),normalMap:normalTex('cobbles-plon-hd-normal'),normalScale:new THREE.Vector2(.68,.68),color:0xc4c7ca,roughness:.95,side:THREE.DoubleSide});
const marketPave=new THREE.MeshStandardMaterial({map:photoTex('cobbles-market-hd'),normalMap:normalTex('cobbles-market-hd-normal'),normalScale:new THREE.Vector2(.75,.75),color:0xd0cab9,roughness:.95,side:THREE.DoubleSide});
const mat=(color,roughness=.95)=>new THREE.MeshStandardMaterial({color,roughness});
const dark=mat(0x3b342e), timber=mat(0x50372b), black=mat(0x262a28), glass=mat(0x526674,.35), trim=mat(0xd8c9ac), brown=mat(0x714b3a), cream=mat(0xd8c7a1), pale=mat(0xe2d2ae), gold=mat(0xc1a367), moss=mat(0x6d774d), gray=mat(0x8f8c7e), iron=mat(0x30322e), roofEdge=mat(0x664332), gutter=mat(0x504e44), white=mat(0xe9e1cd);
const roofMats=[0xe0b6a1,0xb88a74,0xc99782,0xc2a797,0xd2baaa,0xe9bda4,0xa88b82].map(c=>new THREE.MeshStandardMaterial({map:photoTex('tiles'),color:c,roughness:1}));
const greens=[0x48653b,0x5f7843,0x6d894d,0x4b743d,0x7d9551].map(c=>mat(c));const trunk=mat(0x66513b), flowerMats=[0xb33c39,0xd89a31,0xddd6b7,0x9d5f98].map(c=>mat(c));
const staticRoot=new THREE.Group(); scene.add(staticRoot);
const cubeGeo=new THREE.BoxGeometry(1,1,1), sphereGeo=new THREE.IcosahedronGeometry(1,1), cylGeo=new THREE.CylinderGeometry(1,1,1,10), coneGeo=new THREE.ConeGeometry(1,1,12);
function mesh(g,m,p,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
function box(p,x,y,z,w,h,d,m){let geo=cubeGeo;if(m===stoneMat||m===wallMat||m===woodMat){geo=cubeGeo.clone();const uv=geo.attributes.uv,n=geo.attributes.normal;for(let i=0;i<uv.count;i++){let ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));let u=(ax>.5?d:w)/3,v=(ay>.5?d:h)/3;uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v)}}let o=mesh(geo,m,p,x,y,z);o.scale.set(w,h,d);return o}
function cylinder(p,x,y,z,r,h,m){let o=mesh(cylGeo,m,p,x,y,z);o.scale.set(r,h,r);return o}
function cone(p,x,y,z,r,h,m){let o=mesh(coneGeo,m,p,x,y,z);o.scale.set(r,h,r);return o}
function group(p,x,y,z,rot=0){let o=new THREE.Group();p.add(o);o.position.set(x,y,z);o.rotation.y=rot;return o}
function quad(p,a,b,c,d,m,us=1,vs=1){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,us,0,us,vs,0,0,us,vs,0,vs],2));g.computeVertexNormals();m.side=THREE.DoubleSide;return mesh(g,m,p)}
function tri(p,a,b,c,m){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();m.side=THREE.DoubleSide;return mesh(g,m,p)}
function beam(p,a,b,width,depth,m){const v=V(...a),q=V(...b),d=q.clone().sub(v);const o=box(p,(v.x+q.x)/2,(v.y+q.y)/2,(v.z+q.z)/2,width,d.length(),depth,m);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function facTexture(color,style,cols,floors,variant){let c=document.createElement('canvas');c.width=512;c.height=512;let t=c.getContext('2d'),W=512,H=512;t.fillStyle=color;t.fillRect(0,0,W,H);
for(let i=0;i<13000;i++){t.fillStyle=rand()>.5?'rgba(255,248,225,.055)':'rgba(70,48,26,.055)';let x=rand()*W,y=rand()*H;t.fillRect(x,y,between(1,5),between(1,5))}
let base=H*.25, floor=(H-base)/floors, tw=style===2?'#6b4332':style===1?'#483d32':'#a49781';
t.fillStyle='#a29a86';t.fillRect(0,H-base,W,base);for(let y=H-base;y<H;y+=22){t.strokeStyle='#817965';t.lineWidth=1;t.beginPath();t.moveTo(0,y);t.lineTo(W,y);for(let x=(y%44?0:30);x<W;x+=60){t.moveTo(x,y);t.lineTo(x,y+22)}t.stroke()}
for(let j=0;j<floors;j++){let y=j*floor; if(style){t.strokeStyle=tw;t.lineWidth=12;t.beginPath();t.moveTo(0,y+6);t.lineTo(W,y+6);t.moveTo(0,y+floor-6);t.lineTo(W,y+floor-6);t.stroke();for(let k=0;k<=cols;k++){let x=k*W/cols;t.beginPath();t.moveTo(x,y);t.lineTo(x,y+floor);t.stroke();if(k<cols){t.lineWidth=8;t.beginPath();t.moveTo(x+7,y+floor-8);t.lineTo(x+W/cols*.37,y+floor*.70);t.moveTo(x+W/cols-7,y+floor-8);t.lineTo(x+W/cols*.63,y+floor*.70);t.stroke();t.lineWidth=12}}}
else {t.fillStyle='rgba(83,64,46,.25)';t.fillRect(0,y+floor-4,W,3)}
for(let k=0;k<cols;k++){let x=(k+.5)*W/cols,w=Math.min(68, W/cols*.56),h=floor*.63,yy=y+floor*.17;t.fillStyle='#61574c';t.fillRect(x-w/2-6,yy-5,w+12,h+9);t.fillStyle='#e2d8bd';t.fillRect(x-w/2-3,yy-2,w+6,h+4);t.fillStyle='#2e4148';t.fillRect(x-w/2,yy,w,h);
let grad=t.createLinearGradient(0,yy,0,yy+h);grad.addColorStop(0,'#728b97');grad.addColorStop(.5,'#3d5159');grad.addColorStop(1,'#273234');t.fillStyle=grad;t.fillRect(x-w/2+4,yy+4,w-8,h-8);t.strokeStyle='#d7cbb4';t.lineWidth=5;t.beginPath();t.moveTo(x,yy);t.lineTo(x,yy+h);t.moveTo(x-w/2,yy+h*.48);t.lineTo(x+w/2,yy+h*.48);t.stroke();t.fillStyle='#a79a7c';t.fillRect(x-w/2-9,yy+h+5,w+18,5);
if(variant%3===0){t.fillStyle=style?'#79583a':'#526854';t.fillRect(x-w/2-21,yy,15,h);t.fillRect(x+w/2+6,yy,15,h);t.strokeStyle='#353d32';t.lineWidth=1;for(let q=yy+8;q<yy+h;q+=9){t.beginPath();t.moveTo(x-w/2-19,q);t.lineTo(x-w/2-7,q);t.moveTo(x+w/2+8,q);t.lineTo(x+w/2+19,q);t.stroke()}}
if(variant%4===1 && j===floors-1){t.fillStyle='#77513a';t.fillRect(x-w/2-5,yy+h+8,w+10,12);for(let q=0;q<28;q++){t.fillStyle=pick(['#78834c','#a3262c','#e6a567','#ad5d4c']);t.beginPath();t.arc(x-w/2+rand()*w,yy+h+10-rand()*12,3+rand()*4,0,Math.PI*2);t.fill()}}
}}
let doorw=62,doorx=256-doorw/2;t.fillStyle='#6c6254';t.fillRect(doorx-9,H-base+21,doorw+18,base-21);t.beginPath();t.arc(256,H-base+21,doorw/2+9,Math.PI,0);t.fill();t.fillStyle='#3f3028';t.fillRect(doorx,H-base+30,doorw,base-30);t.beginPath();t.arc(256,H-base+30,doorw/2,Math.PI,0);t.fill();t.strokeStyle='#775a40';t.lineWidth=2;for(let x=doorx+6;x<doorx+doorw;x+=10){t.beginPath();t.moveTo(x,H-base+37);t.lineTo(x,H);t.stroke()}t.fillStyle='#c4a25c';t.beginPath();t.arc(286,H-32,3,0,Math.PI*2);t.fill();
for(const x of [104,408]){t.fillStyle='#6f6558';t.fillRect(x-42,H-base+24,84,70);t.fillStyle='#d6cbb4';t.fillRect(x-38,H-base+28,76,62);t.fillStyle='#34454b';t.fillRect(x-32,H-base+34,64,50);t.strokeStyle='#b6ad98';t.lineWidth=4;t.beginPath();t.moveTo(x,H-base+34);t.lineTo(x,H-base+84);t.moveTo(x-32,H-base+59);t.lineTo(x+32,H-base+59);t.stroke()}
let tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return new THREE.MeshStandardMaterial({map:tex,roughness:.93,side:THREE.DoubleSide})}
const shades=['#dbcaad','#dbc5a5','#cbbb9a','#d6bf91','#e5d5b5','#c3bca9','#b7bec0','#d7ae88','#c4a89a','#d1ccbd','#baa78f','#ebddc4'];
let facs=[];for(let i=0;i<36;i++){let s=i%4===0?2:i%3===0?1:0;let clr=shades[i%shades.length];facs.push({m:facTexture(clr,s,2+i%2,2+i%2,i),base:mat(clr),style:s})}
const photoMaterial=(n)=>{const t=photoTex(n);return new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.10,roughness:.95,side:THREE.DoubleSide})};
const yellowFac={m:facTexture('#d0a959',1,2,2,9),base:mat(0xd0a959),style:1,front:photoMaterial('plon-front-hd'),gable:photoMaterial('plon-gable-hd')};
const redFac={m:facTexture('#e0d4b9',2,3,2,13),base:mat(0xd9cbb0),style:2};
function roof(p,w,d,h,r,m,gableMat,style=0,detail=false){const a=w/2+.4,b=d/2+.5;quad(p,[-a,h,-b],[-a,h,b],[0,h+r,b],[0,h+r,-b],m,d/4,r/2);quad(p,[0,h+r,-b],[0,h+r,b],[a,h,b],[a,h,-b],m,d/4,r/2);tri(p,[-w/2,h,-d/2],[w/2,h,-d/2],[0,h+r,-d/2],gableMat);tri(p,[w/2,h,d/2],[-w/2,h,d/2],[0,h+r,d/2],gableMat);
for(const z of [-b,b]){beam(p,[-a,h,z],[0,h+r,z],.2,.18,roofEdge);beam(p,[0,h+r,z],[a,h,z],.2,.18,roofEdge)}beam(p,[0,h+r,-b],[0,h+r,b],.2,.21,roofEdge);
if(style){for(const z of [-d/2-.035,d/2+.035]){beam(p,[-w/2,h,z],[w/2,h,z],.20,.17,timber);beam(p,[0,h,z],[0,h+r-.15,z],.18,.18,timber);beam(p,[-w/2+.4,h+.1,z],[0,h+r*.55,z],.19,.16,timber);beam(p,[w/2-.4,h+.1,z],[0,h+r*.55,z],.19,.16,timber);beam(p,[-w*.28,h+r*.44,z],[w*.28,h+r*.44,z],.17,.15,timber)}}
if(detail||rand()<.58){box(p,w*.18,h+r*.8+.7,d*.17,.9,2.3,.83,stoneMat);box(p,w*.18,h+r*.8+1.9,d*.17,1.14,.23,1.1,dark)}
if(detail){for(const z of [-d*.26,d*.24]){let dorm=group(p,-w*.27,h+r*.43,z,-Math.PI/2);box(dorm,0,.3,0,1.6,1.6,1.0,gableMat);box(dorm,0,.35,-.52,.85,1,.08,glass);tri(dorm,[-1,1,-.7],[1,1,-.7],[0,1.85,-.7],gableMat);quad(dorm,[-1,1,-.7],[-1,1,.7],[0,1.85,.7],[0,1.85,-.7],m);quad(dorm,[0,1.85,-.7],[0,1.85,.7],[1,1,.7],[1,1,-.7],m)}}
}
const cityPoly=[[-301,33],[-300,-88],[-276,-230],[-250,-300],[-190,-350],[-70,-385],[100,-385],[245,-375],[325,-343],[345,-260],[383,-196],[405,-110],[419,75],[379,142],[336,186],[269,246],[170,309],[150,390],[169,470],[177,550],[171,620],[157,687],[140,726],[72,737],[30,707],[24,650],[32,569],[39,485],[29,430],[54,365],[28,294],[6,205],[-66,165],[-153,141],[-245,100],[-301,33]];
const wallPoly=cityPoly;
const roads=[
['Herrngasse',14,[[-301,33],[-237,29],[-165,19],[-90,14],[-37,11],[30,7]]],
['Schmiedgasse',10.5,[[24,18],[32,65],[39,116],[47,172],[55,218],[63,249],[67,268],[72,287],[77,299]]],
['Untere Schmiedgasse',8.5,[[77,299],[91,311],[96,331],[98,350],[96,405],[92,453],[96,505],[105,566],[123,615],[157,687]]],
['Kobolzeller Steige',5.8,[[77,299],[69,310],[61,331],[54,365],[35,402],[20,425],[-30,456]]],
['Hafengasse / Rödergasse',13,[[32,0],[86,-1],[155,0],[219,5],[286,8],[333,11],[383,46],[419,75]]],
['Galgengasse',12,[[31,-25],[52,-88],[90,-140],[156,-180],[233,-213],[295,-240],[345,-260]]],
['Klingengasse',11,[[-53,-27],[-118,-61],[-127,-133],[-148,-201],[-166,-275],[-190,-350]]],
['Kirchplatz',10,[[-118,-61],[-61,-69],[-8,-69],[52,-88]]],
['Georgengasse',9,[[-35,-18],[-26,-96],[-23,-163],[-18,-230],[-3,-312],[-5,-373]]],
['Judengasse',10,[[-277,-230],[-202,-226],[-148,-201],[-90,-180],[-23,-163],[46,-156],[90,-140]]],
['Küblersgasse',8,[[-166,-275],[-88,-268],[-18,-230],[60,-220],[156,-180]]],
['Heugasse',8,[[-150,-200],[-139,-142],[-127,-133],[-64,-134],[-23,-163]]],
['Pfarrgasse',8,[[-240,28],[-238,-44],[-229,-116],[-215,-178],[-202,-226]]],
['Klostergasse',8,[[-297,-63],[-237,-60],[-188,-64],[-118,-61]]],
['Brudergässchen',8,[[-215,-178],[-168,-159],[-127,-133]]],
['Schrannenplatz',10,[[-23,-163],[31,-174],[46,-156],[62,-95],[86,-1]]],
['Alter Stadtgraben',10,[[156,-180],[169,-103],[155,0],[164,77],[169,137],[170,205],[170,309]]],
['Paradeisgasse',9,[[233,-213],[248,-133],[271,-67],[286,8],[275,90],[269,154],[269,246]]],
['Rosengasse',8,[[345,-260],[337,-180],[348,-108],[355,-50],[333,11]]],
['Topplerweg',8,[[345,-180],[282,-173],[248,-133],[169,-103],[90,-140]]],
['Kapellenplatz',10,[[47,110],[108,105],[164,77],[216,78],[275,90],[349,120]]],
['Hofbronnengasse',8,[[-90,14],[-87,72],[-157,92],[-245,100]]],
['Schlossgasse',9,[[-165,19],[-148,56],[-87,72],[-18,78],[32,65]]],
['Bäckergasse',8,[[47,172],[105,166],[169,137],[219,141],[269,154]]],
['Wenggasse',8,[[55,218],[107,220],[170,205],[220,216],[269,246]]],
['Mühlacker',8,[[65,264],[126,265],[170,309]]],
['Spitalgasse',8,[[96,405],[134,413],[150,390]]],
['Taubergasse',7,[[92,453],[62,457],[45,480],[51,540],[105,566]]],
['Spitalhof',8,[[105,566],[68,577],[52,623],[123,615]]],
['Burggarten',7,[[-301,33],[-350,47],[-397,67],[-460,101],[-500,129]]],
['North wall lane',6,[[-190,-350],[-101,-356],[-5,-373],[100,-365],[245,-350],[325,-343]]],
['East wall lane',7,[[325,-343],[345,-260],[377,-160],[393,-82],[419,75],[379,142],[336,186],[269,246]]],
];
const sq=[-32,35,-31,35];
// Elevation profile anchored to original iPhone GPS altitude clusters, relative to 430 m.
// The points are approximate (consumer GPS is not a surveyed digital terrain model).
const gradeProfile=[[-450,2.1],[-105,1.5],[-32,1.9],[0,.5],[35,-1.9],[85,-5.7],[116,-8.4],[142,-11.8],[173,-13.9],[212,-16.0],[250,-18.8],[275,-19.7],[299,-20.4],[325,-20.0],[365,-19.7],[410,-20.4],[500,-20.8],[620,-23.3],[740,-26.3],[1050,-30]];
function profile(z){if(z<=gradeProfile[0][0])return gradeProfile[0][1];for(let i=1;i<gradeProfile.length;i++){let [a,u]=gradeProfile[i-1],[b,v]=gradeProfile[i];if(z<=b){let t=(z-a)/(b-a);return u+(v-u)*t}}return gradeProfile[gradeProfile.length-1][1]}
function smooth(a,b,t){t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)}
function terrain(x,z){
 let west=clamp((-x-305)/200,0,1), south=clamp((z-735)/200,0,1), east=clamp((x-440)/300,0,1), north=clamp((-z-390)/300,0,1), valley=Math.max(west,south*.7);
 let base=profile(z);if(z<290){let w=smooth(115,360,Math.abs(x-40));base=base*(1-w)+w*(z<45?.5:profile(z)*.6)}
 // The fork divides a relatively level route through Siebersturm and a steeply descending western lane.
 let lower= smooth(289,366,z)*smooth(93,51,x)*9.25;
 if(z>366)lower+=smooth(366,440,z)*smooth(80,18,x)*4.8;
 // Narrow slope west of the fork, easing across the ridge supporting the yellow house.
 let bank= smooth(288,315,z)*smooth(87,66,x)*.8;
 return base-lower-bank-60*valley-18*east-12*north+(valley||east||north?Math.sin(x*.018+z*.015)*3:0);
}
function inside(x,z,poly=cityPoly){let k=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])k=!k}return k}
function segDist(x,z,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
const segs=[];for(const [n,w,ps] of roads)for(let i=1;i<ps.length;i++)segs.push({n,w,a:ps[i-1],b:ps[i]});
function nearestRoad(x,z){let best=Infinity,s=null;for(const l of segs){let d=segDist(x,z,l.a,l.b);if(d<best){best=d;s=l}}return {d:best,s}}
let groundGeo=new THREE.PlaneGeometry(2300,2300,110,110);groundGeo.rotateX(-Math.PI/2);let gp=groundGeo.attributes.position;let color=[];for(let i=0;i<gp.count;i++){let x=gp.getX(i),z=gp.getZ(i);gp.setY(i,terrain(x,z)-.55);let c=new THREE.Color(inside(x,z)?0x9e9a7d:0x7c945f);c.multiplyScalar(.90+rand()*.19);color.push(c.r,c.g,c.b)}groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));groundGeo.computeVertexNormals();const worldGround=mesh(groundGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),scene);worldGround.receiveShadow=true;
// A detailed continuous local elevation mesh underneath the cobbled street ribbons.
const cityGround=mat(0xa5a08d), shoulder=mat(0x99978c), curbMat=mat(0x9a9788);
function patchGround(x0,x1,z0,z1,cell,m,offset,uvScale=3){for(let x=x0;x<x1-.001;x+=cell)for(let z=z0;z<z1-.001;z+=cell){let X=Math.min(x+cell,x1),Z=Math.min(z+cell,z1),q=(xx,zz)=>[xx,terrain(xx,zz)+offset,zz];quad(staticRoot,q(x,z),q(X,z),q(X,Z),q(x,Z),m,(X-x)/uvScale,(Z-z)/uvScale)}}
patchGround(-115,140,-63,93,5,cityGround,-.12);
patchGround(25,130,190,413,3.5,cityGround,-.14);
function ribbon(a,b,w,m=roadMat,yOffset=.06){let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;let fine=m===plonPave||m===marketPave||m===shoulder,n=Math.max(1,Math.ceil(l/(fine?1.8:3.3))),across=Math.max(1,Math.ceil(w/(fine?1.6:w)));for(let i=0;i<n;i++){let t=i/n,u=(i+1)/n,ax=a[0]+dx*t,az=a[1]+dz*t,bx=a[0]+dx*u,bz=a[1]+dz*u;for(let j=0;j<across;j++){let L=-w/2+j*w/across,R=L+w/across,q=(x,z)=>[x,terrain(x,z)+yOffset,z];let q0=q(ax+nx*L,az+nz*L),q1=q(bx+nx*L,bz+nz*L),q2=q(bx+nx*R,bz+nz*R),q3=q(ax+nx*R,az+nz*R);quad(staticRoot,q0,q1,q2,q3,m,l/n/(fine?3.8:4),w/across/(fine?3.8:4))}}}
for(let l of segs){let nearMarket=(Math.abs(l.a[0])<75&&Math.abs(l.a[1])<70)||(Math.abs(l.b[0])<75&&Math.abs(l.b[1])<70),nearPlon=l.n==='Schmiedgasse'||l.n==='Untere Schmiedgasse'&&l.a[1]<420||l.n==='Kobolzeller Steige';let m=nearMarket?marketPave:nearPlon?plonPave:roadMat;
 if(!software)ribbon(l.a,l.b,l.w+3.0,shoulder,.022);ribbon(l.a,l.b,l.w,m,.08);
 if(nearPlon||nearMarket||l.w>10){let dx=l.b[0]-l.a[0],dz=l.b[1]-l.a[1],nl=Math.hypot(dx,dz);for(let side of [-1,1]){let o=(l.w/2+.24)*side,ox=-dz/nl*o,oz=dx/nl*o;ribbon([l.a[0]+ox,l.a[1]+oz],[l.b[0]+ox,l.b[1]+oz],.36,curbMat,.14)}}}
patchGround(-34,35,-34,35,2.0,marketPave,.13,3.5);
patchGround(-103,-50,-100,-54,5,roadMat,.13,3);
// Broaden and join both lanes at the real triangular fork. The terrain underneath follows the descent.
patchGround(53,88,268,302,2.0,plonPave,.075,3.8);
let fork=[[[66,286],[80,289],[89,308]],[[66,286],[89,308],[65,314]],[[65,314],[89,308],[75,318]]];
for(let pts of fork){let q=pts.map(([x,z])=>[x,terrain(x,z)+.085,z]);tri(staticRoot,q[0],q[1],q[2],plonPave)}
const wallSegs=[];for(let i=1;i<wallPoly.length;i++)wallSegs.push([wallPoly[i-1],wallPoly[i]]);
let bounds=[];function reserve(x,z,r){bounds.push({x,z,r})}
function house(x,z,w,d,h,r,rot=0,fac=pick(facs),rm=pick(roofMats),detail=false){let p=group(staticRoot,x,terrain(x,z),z,rot);
let minBase=p.position.y;for(let xx of [-w/2,w/2])for(let zz of [-d/2,d/2]){let gx=x+Math.cos(rot)*xx+Math.sin(rot)*zz,gz=z-Math.sin(rot)*xx+Math.cos(rot)*zz;minBase=Math.min(minBase,terrain(gx,gz))}let lift=p.position.y-minBase;if(lift>.17)box(p,0,-lift/2-.03,0,w-.05,lift+.10,d-.05,stoneMat);
for(const zz of [-d/2-.012,d/2+.012])quad(p,zz<0?[w/2,0,zz]:[-w/2,0,zz],zz<0?[-w/2,0,zz]:[w/2,0,zz],zz<0?[-w/2,h,zz]:[w/2,h,zz],zz<0?[w/2,h,zz]:[-w/2,h,zz],fac.front&&zz<0?fac.front:fac.m);
for(const xx of [-w/2-.012,w/2+.012])quad(p,[xx,0,-d/2],[xx,0,d/2],[xx,h,d/2],[xx,h,-d/2],xx<0&&fac.sideWest?fac.sideWest:xx>0&&fac.sideEast?fac.sideEast:fac.m);
roof(p,w,d,h,r,rm,fac.base,fac.style,detail);if(fac.gable)tri(p,[w/2,h,-d/2-.15],[-w/2,h,-d/2-.15],[0,h+r,-d/2-.15],fac.gable);
box(p,0,.20,-d/2-.08,w,.34,.15,gray);for(let s of [-1,1])box(p,s*(w/2+.06),h-.11,0,.14,.17,d+.55,gutter);
if(detail){for(const sx of [-1,1]){let xx=sx*w*.28;box(p,xx,1.05,-d/2-.12,1.8,1.6,.23,brown);box(p,xx,1.08,-d/2-.25,1.48,1.36,.08,glass);box(p,xx,1.8,-d/2-.31,2,.14,.55,trim)}}
return p}
function manualHouse(x,z,w,d,h,r,rot,fac,rm,detail=true){reserve(x,z,Math.hypot(w,d)/2+1);return house(x,z,w,d,h,r,rot,fac,rm,detail)}
// Individually modelled, photo-textured Plönlein.
// Place the house on the crest between the two branches rather than on a flat plane.
function photoFac(base,name,gable=null,side=null){return {m:base.m,base:base.base,style:0,front:photoMaterial(name),gable:gable?photoMaterial(gable):null,sideWest:side?photoMaterial(side):null}}
const facadeBlue=photoFac(facs[6],'plon-blue-shop'),facadeWhite=photoFac(facs[11],'plon-white-arcades'),facadeTan=photoFac(facs[3],'plon-tan-shop','plon-tan-gable'),facadeSmallBlue=photoFac(facs[6],'plon-small-blue'),facadeCream=photoFac(facs[0],'plon-cream-door');
const facOrange=photoFac(facs[7],'kobol-orange'),facYellow=photoFac(facs[3],'kobol-yellow'),facWhiteLower=photoFac(facs[11],'kobol-white'),facIvy=photoFac(facs[3],'kobol-ivy');
const pl=group(staticRoot,79.1,terrain(78,307)+.28,315.0,.045);reserve(79.1,315.0,10.7);
const fw=7.7,bw=8.75,fd=16.4,h=9.7,r=7.2,bz=fd/2,fz=-fd/2,lean=.40;
const plFront=photoMaterial('plon-front-hd'),plGable=photoMaterial('plon-gable-hd'),plSide=photoMaterial('plon-side-hd');
const plWestBottom=terrain(75,322)-pl.position.y-.12,plWestFront=terrain(75.2,307)-pl.position.y-.12,plEastBottom=-.85;
quad(pl,[fw/2,0,fz],[-fw/2,0,fz],[-fw/2-.12,h,fz],[fw/2+.12,h,fz],plFront);
tri(pl,[fw/2+.12,h,fz],[-fw/2-.12,h,fz],[lean,h+r,fz],plGable);
quad(pl,[-fw/2,plWestFront,fz],[-bw/2,plWestBottom,bz],[-bw/2,h,bz],[-fw/2-.12,h,fz],plSide);
quad(pl,[bw/2,plEastBottom,bz],[fw/2,plEastBottom,fz],[fw/2+.12,h,fz],[bw/2,h,bz],yellowFac.m);
quad(pl,[-bw/2,plWestBottom,bz],[bw/2,plEastBottom,bz],[bw/2,h,bz],[-bw/2,h,bz],yellowFac.m);
tri(pl,[-bw/2,h,bz],[bw/2,h,bz],[lean-.22,h+r-.4,bz],yellowFac.base);
quad(pl,[-fw/2-.49,h,fz-.40],[-bw/2-.4,h,bz+.5],[lean-.22,h+r-.4,bz+.5],[lean,h+r,fz-.4],roofMats[0],4.0,2.8);
quad(pl,[lean,h+r,fz-.4],[lean-.22,h+r-.4,bz+.5],[bw/2+.45,h,bz+.5],[fw/2+.49,h,fz-.4],roofMats[0],4.0,2.8);
for(let z of [fz-.42,bz+.5]){let w=z<0?fw:bw;beam(pl,[-w/2-.45,h,z],[lean,h+r-.15,z],.22,.18,timber);beam(pl,[w/2+.45,h,z],[lean,h+r-.15,z],.22,.18,timber)}
box(pl,0,-.48,fz+.1,fw+.1,1.0,.25,stoneMat);
box(pl,-1.35,h+r*.69+1.2,3.0,1.1,2.85,.92,stoneMat);box(pl,-1.35,h+r*.69+2.63,3.0,1.32,.2,1.14,trim);
for(let y of [h,4.3])box(pl,0,y,fz-.15,fw+.3,.21,.25,timber);
for(let x of [-2.48,0,2.48]){box(pl,x,6.35,fz-.39,2.02,.45,.78,brown);for(let j=0;j<15;j++){let o=mesh(sphereGeo,pick(j%3?greens:flowerMats),pl,x+between(-.91,.91),6.6+rand()*.35,fz-.49+between(-.24,.2));o.scale.set(.14,.19,.14)}}
for(let x of [-2.4,2.4]){box(pl,x,2.2,fz-.36,1.65,.35,.60,brown);for(let j=0;j<10;j++){let o=mesh(sphereGeo,pick(j%3?greens:flowerMats),pl,x+between(-.75,.75),2.45+rand()*.36,fz-.38+between(-.2,.2));o.scale.set(.14,.22,.14)}}
// Continuous attached townhouses. Frontages face the road instead of generic free-standing gables.
function streetHouse(cx,cz,side,w,d,h,r,fac,rm,roadW=10.5,slope=.21){
 const nx=1/Math.sqrt(1+slope*slope),nz=-slope*nx,offset=side*(roadW*.5+d*.5+.38),x=cx+nx*offset,z=cz+nz*offset,rot=Math.atan2(side*nx,side*nz);
 return manualHouse(x,z,w,d,h,r,rot,fac,rm,false);
}
let upperRow=[
 [55,220,11.0,13.0,13.3,7.2,facadeTan,facadeWhite],
 [59,232,11.3,14.2,14.1,6.7,facadeCream,facadeBlue],
 [62,244,10.8,13.4,12.8,6.3,facadeBlue,facadeWhite],
 [64,255,10.6,14.4,15.0,7.0,facadeCream,facadeBlue],
 [67,266,10.4,13.0,14.8,6.7,facadeWhite,facadeBlue],
 [70,277,10.5,12.6,13.6,7.8,facadeSmallBlue,facadeTan],
 [73,289,11.7,11.0,12.1,5.8,facadeSmallBlue,facadeCream]
];
for(let [cx,cz,w,d,h,r,east,west] of upperRow){let flare=cz>=266?(cz-263)*.19:0,westFlare=cz>=266?(cz-263)*.34:0;streetHouse(cx+flare,cz,1,w,d,h,r,cz>=277?facadeWhite:east,roofMats[2]);streetHouse(cx-westFlare,cz,-1,w,d,h-.65,r+.6,west,roofMats[3])}
// Houses past the fork, on the elevated street to Siebersturm and the descending west lane.
streetHouse(98,316,1,11.5,12,10.8,5.9,facadeWhite,roofMats[2],8.5,.27);
streetHouse(101,330,1,10.5,13,11.1,6.7,facadeWhite,roofMats[1],8.5,.14);
streetHouse(98,353,1,12,11.5,11.6,5.5,redFac,roofMats[0],8.5,0);
streetHouse(61.5,324,-1,10.6,11.6,11.0,6.9,facWhiteLower,roofMats[0],5.8,-.32);
streetHouse(57.8,336,-1,11.2,10.8,9.9,5.8,facYellow,roofMats[2],5.8,-.24);
streetHouse(55.5,348,-1,10.4,11.5,10.8,6.3,facOrange,roofMats[1],5.8,-.25);
streetHouse(56,353,1,8.5,9.5,7.7,4.8,facIvy,roofMats[3],5.8,-.20);
// Stone retaining wall and railing divide the high street from the falling lane.
const retainPath=[[73.4,299],[70.8,308],[67.8,319],[66.1,330],[63.2,341]];
for(let i=1;i<retainPath.length;i++){let [x,z]=retainPath[i-1],[X,Z]=retainPath[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),n=Math.ceil(len/1.6);for(let j=0;j<n;j++){let t=j/n,u=(j+1)/n,a=[x+dx*t,z+dz*t],b=[x+dx*u,z+dz*u],alo=terrain(...a),blo=terrain(...b),ahi=Math.max(alo+.62,terrain(a[0]+8,a[1])+.30),bhi=Math.max(blo+.62,terrain(b[0]+8,b[1])+.30);quad(staticRoot,[a[0],alo-.08,a[1]],[b[0],blo-.08,b[1]],[b[0],bhi,b[1]],[a[0],ahi,a[1]],wallMat,.75,(ahi-alo)/2);let mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,top=(ahi+bhi)/2,g=group(staticRoot,mx,top,mz,Math.atan2(dx,dz));box(g,0,0,0,.52,.20,len/n+.13,trim);if(j%3===0)box(g,0,.50,0,.12,1.05,.12,iron);beam(staticRoot,[a[0],ahi+.95,a[1]],[b[0],bhi+.95,b[1]],.075,.075,iron);beam(staticRoot,[a[0],ahi+.46,a[1]],[b[0],bhi+.46,b[1]],.065,.065,iron)}}
function arch(p,x,y,z,w,h,d,m){let spring=h-w/2,sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(-w/2,spring);sh.absarc(0,spring,w/2,Math.PI,0,true);sh.lineTo(w/2,0);let g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:12});let o=mesh(g,m,p,x,y,z);return o}
function archFrame(p,w,h,base,z,m=trim){let r=w/2,cy=h-r;for(let i=0;i<13;i++){let t=(i+.5)*Math.PI/13;let b=box(p,Math.cos(t)*(r+.4),cy+Math.sin(t)*(r+.4)+base,z,.73,.85,.35,m);b.rotation.z=t-Math.PI/2}for(let s of [-1,1])box(p,s*(r+.39),base+cy/2,z,.77,cy,.35,m)}
// An actual open arch, extruded through the stonework, not a door image.
function openPortal(p,width,gap,archH,totalH,depth,m,zz=0){const r=gap/2,cy=archH-r,sh=new THREE.Shape();sh.moveTo(-width/2,0);sh.lineTo(-r,0);sh.lineTo(-r,cy);for(let i=0;i<=24;i++){let a=Math.PI-i*Math.PI/24;sh.lineTo(r*Math.cos(a),cy+r*Math.sin(a))}sh.lineTo(r,0);sh.lineTo(width/2,0);sh.lineTo(width/2,totalH);sh.lineTo(-width/2,totalH);sh.closePath();let geo=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:24});let uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3,uv.getY(i)/3);return mesh(geo,m,p,0,0,zz-depth/2)}
function portalSkin(p,width,gap,archH,totalH,zz,m){let r=gap/2,cy=archH-r,sh=new THREE.Shape();sh.moveTo(-width/2,0);sh.lineTo(-r,0);sh.lineTo(-r,cy);for(let i=0;i<=24;i++){let a=Math.PI-i*Math.PI/24;sh.lineTo(r*Math.cos(a),cy+r*Math.sin(a))}sh.lineTo(r,0);sh.lineTo(width/2,0);sh.lineTo(width/2,totalH);sh.lineTo(-width/2,totalH);sh.closePath();let g=new THREE.ShapeGeometry(sh,24),a=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,1-(a.getX(i)+width/2)/width,a.getY(i)/totalH);mesh(g,m,p,0,0,zz)}
function hippedRoof(p,w,d,y,r,m,lower=false){let wx=w/2,dz=d/2;let mid=lower?.70:.30,mh=lower?r*.57:r*.70;let A=[[-wx,y,-dz],[wx,y,-dz],[wx,y,dz],[-wx,y,dz]],B=[[-wx*mid,y+mh,-dz*mid],[wx*mid,y+mh,-dz*mid],[wx*mid,y+mh,dz*mid],[-wx*mid,y+mh,dz*mid]];for(let i=0;i<4;i++){let j=(i+1)%4;quad(p,A[i],A[j],B[j],B[i],m,2,1.5);tri(p,B[i],B[j],[0,y+r,0],m)}}
function focusedGate(x,z,w,d,h,rot,kind,front){let p=group(staticRoot,x,terrain(x,z),z,rot);reserve(x,z,Math.hypot(w,d)/2+1);let ah=6.5,gap=Math.min(5.6,w*.59),band=ah+.75,m=kind==='siebers'?stoneMat:wallMat;
 if(!software)openPortal(p,w,gap,ah,band,d,m);const gateSkin=photoMaterial(kind==='siebers'?'siebers-arch':'kobol-arch');portalSkin(p,w,gap,ah,band,-d/2-.06,gateSkin);archFrame(p,gap,ah,0,d/2+.12,stoneMat);
 // textured north elevation separately from side and rear; preserves physically open passage.
 const frontMat=photoMaterial(front);quad(p,[w/2,band,-d/2-.05],[-w/2,band,-d/2-.05],[-w/2,h,-d/2-.05],[w/2,h,-d/2-.05],frontMat);
 quad(p,[-w/2,band,-d/2],[-w/2,band,d/2],[-w/2,h,d/2],[-w/2,h,-d/2],m,3,5);
 quad(p,[w/2,band,d/2],[w/2,band,-d/2],[w/2,h,-d/2],[w/2,h,d/2],m,3,5);
 quad(p,[-w/2,band,d/2],[w/2,band,d/2],[w/2,h,d/2],[-w/2,h,d/2],m,3,5);
 for(let y of [band,h-.25])box(p,0,y,0,w+.45,.35,d+.48,trim);for(let side of [-1,1])for(let y=11;y<h-2;y+=5){let xx=side*(w/2+.04);box(p,xx,y,0,.11,1.65,.83,dark);box(p,xx+side*.05,y-.9,0,.15,.22,1.2,trim)}
 hippedRoof(p,w+1.0,d+1.1,h,kind==='siebers'?5.0:7.0,roofMats[1],kind!=='siebers');
 if(kind==='siebers'){cylinder(p,0,h+5.3,0,.55,.7,gold);for(let j=0;j<8;j++){let a=j*Math.PI/4;cylinder(p,Math.sin(a)*.68,h+6.15,Math.cos(a)*.68,.07,1.65,gold)}cylinder(p,0,h+7.02,0,.78,.25,gold);let o=mesh(sphereGeo,mat(0x9a8060),p,0,h+7.55,0);o.scale.set(.62,.87,.62);cone(p,0,h+8.7,0,.17,1.2,gold)}
 else{let dorm=group(p,0,h+3,-d*.30);box(dorm,0,.42,0,1.7,2.7,.7,pale);box(dorm,0,.50,-.41,1.03,1.7,.1,glass);roof(dorm,1.95,1.0,1.8,1.35,roofMats[2],cream);cylinder(p,0,h+7.35,0,.17,1.1,dark);cone(p,0,h+8.2,0,.28,.8,gold);beam(p,[0,h+8.2,0],[0,h+9.6,0],.06,.06,iron);beam(p,[0,h+9.0,0],[.95,h+9,0],.10,.10,iron)}
 return p;
}
function tower(x,z,w,d,h,rot,kind='gate',color=stoneMat){let p=group(staticRoot,x,terrain(x,z),z,rot);reserve(x,z,Math.hypot(w,d)/2+1);const gap=kind==='wall'?3.2:Math.min(6.2,w*.58), ah=kind==='wall'?5:7.2, pier=(w-gap)/2;
box(p,-(gap+pier)/2,ah/2,0,pier,ah,d,color);box(p,(gap+pier)/2,ah/2,0,pier,ah,d,color);box(p,0,(h+ah)/2,0,w,h-ah,d,color);
for(let zf of [-d/2-.12,d/2+.12]){archFrame(p,gap,ah,0,zf,trim);for(let y=ah+3;y<h-2;y+=5){box(p,0,y,zf,1.12,1.65,.25,dark);box(p,0,y-1,zf,1.45,.16,.42,trim)}box(p,0,h-1.6,zf,w+.22,.28,.25,trim)}
for(let y of [ah+.25,h-.2])box(p,0,y,0,w+.42,.35,d+.48,trim);
if(kind==='siebers'){let wx=(w+1)/2,dz=(d+1)/2,top=[0,h+5.5,0];tri(p,[-wx,h,-dz],[wx,h,-dz],top,roofMats[2]);tri(p,[wx,h,-dz],[wx,h,dz],top,roofMats[2]);tri(p,[wx,h,dz],[-wx,h,dz],top,roofMats[2]);tri(p,[-wx,h,dz],[-wx,h,-dz],top,roofMats[2]);let front=photoMaterial('sieber-front');quad(p,[w/2,ah+.25,-d/2-.48],[-w/2,ah+.25,-d/2-.48],[-w/2,h-.3,-d/2-.48],[w/2,h-.3,-d/2-.48],front);let s=mesh(sphereGeo,gold,p,0,h+5.5,0);s.scale.setScalar(.5);beam(p,[0,h+5.5,0],[0,h+7.4,0],.11,.11,iron);}
else if(kind==='markus'||kind==='weiss'){box(p,0,h-2.5,0,w+1.3,4,d+1.2,pale);for(let x of [-w*.25,w*.25])box(p,x,h-2.4,-d/2-.70,.85,1.65,.1,dark);roof(p,w+1.5,d+1.5,h,5.5,roofMats[3],cream,0);cone(p,0,h+7.5,0,.65,3.5,dark)}
else if(kind==='burg'){box(p,0,h-.5,0,w+1,1.5,d+1,trim);roof(p,w+.8,d+.8,h+.2,3,roofMats[3],gold);let s=mesh(sphereGeo,black,p,0,h+3.6,0);s.scale.set(.75,1,.75)}
else if(kind==='galgen'){for(let s of [-1,1]){box(p,s*(w/2-.45),h+.40,0,.8,1.4,d+.4,color);box(p,0,h+.4,s*(d/2-.45),w+.4,1.4,.8,color)}roof(p,w-1.1,d-1.1,h+.5,4.4,roofMats[1],color)}
else roof(p,w+1.2,d+1.2,h,6,roofMats[1],cream,0);
return p}
focusedGate(96.8,332.8,10.0,10.8,25.4,-.12,'siebers','siebers-north-hd');focusedGate(54,365,9.0,10.2,22.0,.22,'kobol','kobol-tower');
tower(155,0,14,14,27,Math.PI/2,'markus',wallMat);tower(90,-140,11,12,24,-.65,'weiss',wallMat);tower(-301,33,12.4,12.8,35,Math.PI/2,'burg',gold);tower(345,-260,14,14,26,-.95,'galgen',wallMat);tower(-190,-350,14,15,32,.23,'gate',wallMat);tower(419,75,14,15,30,-1.05,'gate',wallMat);tower(157,687,15,15,24,.2,'gate',wallMat);

// Plönlein fountain, stone basin, carved column and small flower trough.
function fountain(x,z,r=2){let p=group(staticRoot,x,terrain(x,z),z);cylinder(p,0,.25,0,r+.2,.5,stoneMat);cylinder(p,0,.60,0,r,.45,trim);cylinder(p,0,.84,0,r-.40,.08,mat(0x5c8b88,.20));for(let i=0;i<12;i++){let a=i*Math.PI/6;let b=box(p,Math.sin(a)*r,.83,Math.cos(a)*r,.98,.32,.31,stoneMat);b.rotation.y=a}cylinder(p,0,1.5,0,.28,2.1,stoneMat);cylinder(p,0,2.55,0,.48,.3,trim);cylinder(p,0,2.9,0,.17,.65,trim);cone(p,0,3.4,0,.34,.65,stoneMat);return p}
fountain(76.7,300.7,1.55);const marktFountain=group(staticRoot,-24.0,terrain(-24,27),27.0);reserve(-24,27,5.5);const basin=5.5;let water=mat(0x697b68,.28);let basePool=mesh(new THREE.CylinderGeometry(basin-.35,basin-.35,.10,8),water,marktFountain,0,.88,0);for(let i=0;i<8;i++){let a=i*Math.PI/4,rr=basin*Math.cos(Math.PI/8);let panel=group(marktFountain,Math.sin(a)*rr,.65,Math.cos(a)*rr,a);box(panel,0,0,0,basin*.77,1.30,.48,stoneMat);box(panel,0,.67,0,basin*.80,.20,.75,trim);box(panel,0,-.64,0,basin*.81,.19,.70,trim);for(let j=-1;j<=1;j++)box(panel,j*1.11,.02,.26,.9,.89,.1,trim)}box(marktFountain,0,.8,0,1.8,1.6,1.8,stoneMat);box(marktFountain,0,1.8,0,1.6,.35,1.6,trim);cylinder(marktFountain,0,4.5,0,.42,5.1,stoneMat);for(let y of [2.0,3.8,6.7])cylinder(marktFountain,0,y,0,.65,.35,trim);let statue=mesh(sphereGeo,gold,marktFountain,0,7.38,0);statue.scale.set(.42,.72,.34);let head=mesh(sphereGeo,trim,marktFountain,0,8.23,0);head.scale.setScalar(.22);beam(marktFountain,[.2,7.15,.1],[.8,9.3,.1],.08,.08,iron);
// Individually reconstructed Marktplatz ensemble.
const copper=mat(0x52625b,.76),sandstone=mat(0xb9a58a),rathStone=new THREE.MeshStandardMaterial({map:photoTex('stone'),color:0xbca989,roughness:.94}),carved=mat(0xc5ad86);
function dome(p,x,y,z,r,h,m=copper){let pts=[[1,0],[.98,.14],[1.03,.34],[.91,.54],[.70,.70],[.45,.87],[.16,1],[0,1.04]].map(([a,b])=>new THREE.Vector2(a*r,b*h));let g=new THREE.LatheGeometry(pts,20);return mesh(g,m,p,x,y,z)}
function clockFace(p,x,y,z,r,body=dark){let cl=cylinder(p,x,y,z,r,.13,body);cl.rotation.x=Math.PI/2;let ring=mesh(new THREE.TorusGeometry(r*.97,.065,8,48),gold,p,x,y,z-.08);for(let j=0;j<12;j++){let a=j*Math.PI/6,b=box(p,x+Math.sin(a)*r*.81,y+Math.cos(a)*r*.81,z-.14,.075,.18,.065,gold);b.rotation.z=-a}beam(p,[x,y,z-.16],[x+r*.42,y+r*.42,z-.16],.055,.055,gold);beam(p,[x,y,z-.18],[x-r*.11,y+r*.72,z-.18],.05,.05,gold)}
function fullFacade(p,m,w,h,z,y0=0,y1=null){quad(p,[w/2,y0,z],[-w/2,y0,z],[-w/2,y1===null?h:y1,z],[w/2,y1===null?h:y1,z],m)}
const townhall=group(staticRoot,-48.8,terrain(-48.8,0)+.50,0,-Math.PI/2);reserve(-48.8,0,30);
const facadeZ=-11.0, hallW=48,arcadeH=6.25,baseY=1.0,upperBottom=baseY+arcadeH,upperTop=17.9;
const hallLeft=photoMaterial('rathaus-left-hd'),hallRight=photoMaterial('rathaus-right-hd'),hallBay=photoMaterial('rathaus-oriel-hd'),hallRoof=photoMaterial('rathaus-roof-hd'),hallSide=photoMaterial('rathaus-side-hd');
// Stone platform, real recessed arcades and broad steps rising from the square.
box(townhall,0,.40,-8.0,hallW+1.8,1.20,9.5,rathStone);
for(let k=0;k<3;k++){let z=facadeZ-1.20-k*.56;for(let i=0;i<16;i++){let x=-22.5+i*3.0;let wp=V(x,0,z).applyMatrix4(townhall.updateMatrixWorld(true)||townhall.matrixWorld);let ground=terrain(wp.x,wp.z)-townhall.position.y,top=1.0-(k+1)*.35,thick=Math.max(.25,top-ground+.15);box(townhall,x,top-thick/2,z,3.04,thick,.65,rathStone)}}
const arcade=group(townhall,0,baseY,facadeZ+.25),archPhoto=photoMaterial('rathaus-arcade-bay');
for(let i=0;i<9;i++){let x=-21.2+i*5.3,arc=group(arcade,x,0,0);if(!software)openPortal(arc,5.32,3.62,5.45,arcadeH,1.40,rathStone);if(software){fullFacade(arc,archPhoto,5.32,arcadeH,-.78)}else portalSkin(arc,5.32,3.62,5.45,arcadeH,-.78,archPhoto);if(!software){box(arc,0,2.98,3.5,3.15,4.8,.20,dark);let a=group(arc,0,.10,3.38);arch(a,0,0,0,2.70,4.55,.08,glass);box(arc,0,1.00,3.25,2.5,.18,.2,timber)}}
if(!software)box(townhall,0,4.0,-5.9,48,6.0,.8,rathStone);
box(townhall,0,(upperTop+upperBottom)/2,10.8,hallW,upperTop-upperBottom,.6,rathStone);
box(townhall,-23.7,(upperTop+baseY)/2,0,.60,upperTop-baseY,22,sandstone);
box(townhall,23.7,(upperTop+baseY)/2,0,.60,upperTop-baseY,22,sandstone);
quad(townhall,[24.02,upperBottom,-10.7],[24.02,upperBottom,10.7],[24.02,upperTop,10.7],[24.02,upperTop,-10.7],hallSide);
quad(townhall,[24.0,upperBottom,facadeZ-.10],[2.6,upperBottom,facadeZ-.10],[2.6,upperTop,facadeZ-.10],[24.0,upperTop,facadeZ-.10],hallLeft);
quad(townhall,[-2.6,upperBottom,facadeZ-.10],[-24.0,upperBottom,facadeZ-.10],[-24.0,upperTop,facadeZ-.10],[-2.6,upperTop,facadeZ-.10],hallRight);
// Real balcony rail, stone balusters and cornices.
for(let yy of [baseY+arcadeH+.23,upperTop+.1]){box(townhall,0,yy,0,hallW+.72,.44,22.8,carved);box(townhall,0,yy+.18,facadeZ-.4,hallW+.95,.19,1.3,carved)}
box(townhall,0,upperBottom-.02,facadeZ-.84,hallW+1.15,.44,2.0,carved);box(townhall,0,upperBottom+1.0,facadeZ-1.70,hallW+.9,.22,.33,carved);
for(let x=-23.9;x<24;x+=.69){let bal=mesh(new THREE.CylinderGeometry(.09,.15,.85,8),carved,townhall,x,upperBottom+.52,facadeZ-1.70);if(Math.abs(x%5.3)<.45)box(townhall,x,upperBottom+.54,facadeZ-1.70,.36,1.09,.37,carved)}
for(let x=-21;x<=21;x+=4.8){box(townhall,x,upperBottom+1.15,facadeZ-1.24,2.4,.30,.65,brown);for(let j=0;j<13;j++){let o=mesh(sphereGeo,pick(j%3?greens:flowerMats),townhall,x+between(-1.05,1.05),upperBottom+1.42+rand()*.25,facadeZ-1.21+between(-.18,.18));o.scale.set(.18,.20,.18)}}
// Tall steep clay-tile roof, photo-derived dormer bands visible from the square.
let roofY=upperTop+.44,ridgeY=roofY+8.9;
quad(townhall,[24.6,roofY,-11.55],[0,roofY,-11.55],[0,ridgeY,0],[24.6,ridgeY,0],hallRoof);
quad(townhall,[0,roofY,-11.55],[-24.6,roofY,-11.55],[-24.6,ridgeY,0],[0,ridgeY,0],hallRoof);
quad(townhall,[-24.6,roofY,11.55],[24.6,roofY,11.55],[24.6,ridgeY,0],[-24.6,ridgeY,0],roofMats[2],12,3);
for(let x of [-24.2,24.2]){tri(townhall,[x,roofY,-11.5],[x,roofY,11.5],[x,ridgeY,0],sandstone);for(let i=0;i<6;i++){let yy=roofY+i*1.42,ww=21.7-i*3.4;box(townhall,x,yy+.30,0,.74,.66,ww,carved);for(let sign of [-1,1])cone(townhall,x,yy+1.3,sign*ww*.47,.35,1.7,carved)}}
beam(townhall,[-24.8,ridgeY,0],[24.8,ridgeY,0],.30,.34,roofEdge);
// Central polygonal Renaissance staircase pavilion and its copper lantern.
const oriel=group(townhall,0,0,facadeZ-.9);let oct=mesh(new THREE.CylinderGeometry(2.75,2.55,14.8,6,1,true),rathStone,oriel,0,15.2,0);oct.rotation.y=Math.PI/6;
quad(oriel,[2.37,upperBottom,-2.42],[-2.37,upperBottom,-2.42],[-2.37,22.55,-2.42],[2.37,22.55,-2.42],hallBay);
for(let y of [upperBottom,11.3,16.4,21.9]){let c=mesh(new THREE.CylinderGeometry(2.95,2.95,.35,6),carved,oriel,0,y,0);c.rotation.y=Math.PI/6}
dome(oriel,0,22.2,0,3.0,3.4);cylinder(oriel,0,26.2,0,.86,1.25,copper);for(let j=0;j<8;j++){let a=j*Math.PI/4;cylinder(oriel,Math.sin(a)*.83,27.1,Math.cos(a)*.83,.09,1.6,carved)}dome(oriel,0,28.0,0,1.0,1.55);cone(oriel,0,29.95,0,.18,.85,gold);
for(let xx of [-24.0,24.0]){let q=group(townhall,xx,0,facadeZ+.5);let c=mesh(new THREE.CylinderGeometry(2.15,2.02,13.0,8),rathStone,q,0,baseY+6.5,0);c.rotation.y=Math.PI/8;let upper=mesh(new THREE.CylinderGeometry(2.25,2.0,6.3,8),rathStone,q,0,16.95,0);upper.rotation.y=Math.PI/8;for(let yy of [7.1,12.8,17.1,20.2]){let m=mesh(new THREE.CylinderGeometry(2.38,2.38,.32,8),carved,q,0,yy,0);m.rotation.y=Math.PI/8}for(let y of [10,15.4,18.2]){box(q,0,y,-2.04,1.15,2.4,.11,glass);box(q,0,y,-2.18,.11,2.5,.14,trim)}dome(q,0,20.2,0,2.35,2.52);cone(q,0,23.2,0,.18,.95,gold)}
// Rear Gothic town hall visible above the roof.
let old=manualHouse(-74,9,22,29,20.5,12,Math.PI/2,facs[11],roofMats[4]);tower(-76,-22,9.5,10,49,Math.PI/2,'burg',stoneMat);
// Ratstrinkstube: photographed white two-storey front, stepped gable and gilded clock.
let drinkFacade=photoFac(facs[11],'ratstrink-front-hd');
let drink=manualHouse(7,-44,21,16,12.8,9.8,Math.PI,drinkFacade,roofMats[4],false);
for(let i=0;i<6;i++){let w=20.8-i*3.38,yy=12.8+i*1.57;box(drink,0,yy+.72,-8.22,w,1.55,.60,white);box(drink,0,yy+1.47,-8.35,w+.18,.19,.44,trim)}
clockFace(drink,0,16.0,-8.63,1.52,mat(0x8c9a95));
for(let x of [-2.65,2.65]){box(drink,x,18.35,-8.60,1.35,1.95,.20,dark);box(drink,x,18.30,-8.74,.97,1.60,.14,mat(0x665a45))}
box(drink,0,22.9,-.6,2.3,3.0,2.3,pale);for(let i=0;i<8;i++){let a=i*Math.PI/4;cylinder(drink,Math.sin(a)*.85,24.8,Math.cos(a)*.85-.6,.10,2.5,dark)}dome(drink,0,26.0,-.6,1.25,2.0);cone(drink,0,28.6,-.6,.17,1.1,gold);
manualHouse(-15,-44,17,17,13.3,6.4,Math.PI,photoFac(facs[3],'market-grey-front'),roofMats[1],false);
manualHouse(30,-43,18,19,14.8,7.1,Math.PI,photoFac(facs[7],'market-east-red'),roofMats[1],false);
// Fleisch- und Tanzhaus: authentic red half-timbered upper floors, stone lower hall, tall gable.
const fl=group(staticRoot,-20.4,terrain(-20.4,47),47.2,.015);reserve(-20.4,47.2,13.4);
const fw2=14.6,fd2=18.4,flH=12.6,flBase=5.2,flR=10.4;
let flFront=photoMaterial('fleisch-front-upper'),flGable=photoMaterial('fleisch-front-gable'),flSide=photoMaterial('fleisch-side-upper'),flArc=photoMaterial('fleisch-arcades');
fullFacade(fl,flFront,fw2,flH,-fd2/2-.02,flBase);
tri(fl,[fw2/2,flH,-fd2/2-.06],[-fw2/2,flH,-fd2/2-.06],[0,flH+flR,-fd2/2-.06],flGable);
quad(fl,[fw2/2,flBase,-fd2/2],[fw2/2,flBase,fd2/2],[fw2/2,flH,fd2/2],[fw2/2,flH,-fd2/2],flSide);
quad(fl,[fw2/2,0,-fd2/2],[fw2/2,0,fd2/2],[fw2/2,flBase,fd2/2],[fw2/2,flBase,-fd2/2],flArc);
quad(fl,[-fw2/2,flBase,fd2/2],[-fw2/2,flBase,-fd2/2],[-fw2/2,flH,-fd2/2],[-fw2/2,flH,fd2/2],redFac.m);
quad(fl,[-fw2/2,0,fd2/2],[-fw2/2,0,-fd2/2],[-fw2/2,flBase,-fd2/2],[-fw2/2,flBase,fd2/2],wallMat,6,2);
quad(fl,[-fw2/2,0,fd2/2],[fw2/2,0,fd2/2],[fw2/2,flH,fd2/2],[-fw2/2,flH,fd2/2],redFac.m);
for(let x of [-3.7,3.7]){let ap=group(fl,x,0,-fd2/2);openPortal(ap,fw2/2,4.8,4.65,flBase,.65,wallMat);archFrame(ap,4.8,4.65,0,-.39,trim);arch(ap,0,.18,.17,4.40,4.35,.09,glass);for(let k=-2;k<=2;k++)box(ap,k*.72,1.7,.04,.095,2.95,.11,iron)}
roof(fl,fw2,fd2,flH,flR,roofMats[2],redFac.base,0,false);
tri(fl,[fw2/2,flH,-fd2/2-.10],[-fw2/2,flH,-fd2/2-.10],[0,flH+flR,-fd2/2-.10],flGable);box(fl,0,flBase,-fd2/2-.26,fw2+.2,.25,.42,timber);
for(let zz of [-fd2/2-.15,fd2/2+.15])beam(fl,[-fw2/2,flH,zz],[0,flH+flR,zz],.24,.20,timber);
// Marienapotheke immediately adjacent to the Fleischhaus.
const pharmacy=group(staticRoot,-39.8,terrain(-39.8,47.0),47.0,.01);reserve(-39.8,47,11.3);const apW=12.5,apD=16.0,apH=12.9,apR=9.0;
fullFacade(pharmacy,photoMaterial('apotheke-shop'),apW,5.2,-apD/2-.02);
fullFacade(pharmacy,photoMaterial('apotheke-front-upper'),apW,apH,-apD/2-.02,5.2);
for(let side of [-1,1])quad(pharmacy,[side*apW/2,0,-apD/2],[side*apW/2,0,apD/2],[side*apW/2,apH,apD/2],[side*apW/2,apH,-apD/2],facs[9].m);
quad(pharmacy,[-apW/2,0,apD/2],[apW/2,0,apD/2],[apW/2,apH,apD/2],[-apW/2,apH,apD/2],facs[9].m);
roof(pharmacy,apW,apD,apH,apR,roofMats[6],facs[10].base,0,false);
tri(pharmacy,[apW/2,apH,-apD/2-.13],[-apW/2,apH,-apD/2-.13],[0,apH+apR,-apD/2-.13],photoMaterial('apotheke-gable'));
let bay=group(pharmacy,-5.15,7.7,-apD/2-.55);let bayGeo=mesh(new THREE.CylinderGeometry(.95,.80,3.3,6),brown,bay,0,0,0);for(let i=0;i<3;i++){let q=group(bay,0,0,0,i*Math.PI/3-Math.PI/3);box(q,0,.1,-.83,.72,1.7,.09,glass)}dome(bay,0,1.65,0,1.13,1.4,copper);
// Gray house on the south side and the narrow east-side shop rows.
const greyHouse=manualHouse(3.7,47.5,15.3,19,13.0,7.6,0,photoFac(facs[9],'market-grey-front'),roofMats[2],false);
let gd=group(greyHouse,0,13.9,-5.9);box(gd,0,1.05,0,5.3,3.8,1.3,cream);fullFacade(gd,photoMaterial('market-grey-dormer'),5.3,3.0,-.69,-.10);roof(gd,5.8,1.8,2.9,2.0,roofMats[3],cream);
manualHouse(46,-12,14,18,14,7,Math.PI/2,photoFac(facs[3],'plon-cream-door'),roofMats[1],false);
manualHouse(46,5,15,17,14.2,8,Math.PI/2,photoFac(facs[7],'market-east-red'),roofMats[0],false);
manualHouse(46,22,15,17,13,7.2,Math.PI/2,photoFac(facs[6],'plon-blue-shop'),roofMats[3],false);
// Café terraces line the east or south edge; preserve the main unobstructed square.
// St James: buttresses, tall Gothic windows, nave, sanctuary, and twin towers.
const church=group(staticRoot,-77,terrain(-77,-107),-107,Math.PI/2);reserve(-77,-107,40);box(church,0,11,0,23,22,57,stoneMat);roof(church,24,58,22,12,roofMats[4],stoneMat);box(church,0,6,0,34,12,48,wallMat);
for(let z=-23;z<=23;z+=9.1){for(let sx of [-1,1]){let x=sx*12.01;box(church,x+sx*.4,15,z,.8,17,1.1,trim);let butt=box(church,x+sx*4.5,6.9,z,3.5,13.8,1.45,wallMat);box(church,x+sx*5.7,13.8,z,.72,2,.8,trim);box(church,x,14,z+4.2,.2,9.5,3.8,dark);let g=box(church,x+sx*.12,14,z+4.2,.12,8.9,3.05,glass);box(church,x+sx*.25,14,z+4.2,.15,8.9,.18,trim);box(church,x+sx*.25,15,z+4.2,.15,.16,3.1,trim)}}
for(let x of [-10.5,10.5]){box(church,x,23,-24,9.1,46,10,stoneMat);for(let z of [-29.2,-18.8])for(let y of [24,33,40]){box(church,x,y,z,2.5,5.6,.2,dark);box(church,x,y,z+.01,.13,5.6,.32,trim)}for(let y of [14,28,43])box(church,x,y,-24,9.7,.55,10.6,trim);cone(church,x,53,-24,5.5,15,roofMats[4]);cone(church,x,61.5,-24,.65,3,trim)}
let ap=mesh(new THREE.CylinderGeometry(9.4,9.4,22,6),stoneMat,church,0,11,29);cone(church,0,27.5,29,10,11,roofMats[4]);for(let i=-1;i<=1;i++){let ang=i*.75;let w=box(church,Math.sin(ang)*9.2,12,29+Math.cos(ang)*9.2,2.1,11,.2,glass);w.rotation.y=ang}
manualHouse(22,157,18,25,17,10,Math.PI/2,facs[5],roofMats[1]); // Johannis precinct
const joh=group(staticRoot,13,terrain(13,130),130);box(joh,0,9,0,18,18,27,stoneMat);roof(joh,18,27,18,9,roofMats[3],stoneMat);box(joh,0,17,-10,7,34,7,stoneMat);cone(joh,0,39,-10,4.9,13,roofMats[1]);reserve(13,130,22);
// Gerlachschmiede, steep red timbered smithy beside the wall.
manualHouse(337,114,10.5,18,10,10.5,-.25,redFac,roofMats[1]);manualHouse(98,612,24,21,13,9,Math.PI/2,facs[11],roofMats[2]);manualHouse(62,635,23,19,12,8,0,redFac,roofMats[1]);
// Building fabric follows the actual main roads and the approximate lane network.
const forbidden=[{x:0,z:0,r:39},{x:79,z:305,r:14},{x:-77,z:-107,r:39}];
function acceptable(x,z,w,d,l){let radius=Math.min(w,d)*.43; if(!inside(x,z))return false;if(x>-46&&x<44&&z>-45&&z<52)return false;if(x>38&&x<122&&z>208&&z<371)return false;for(const b of [...bounds,...forbidden])if(Math.hypot(x-b.x,z-b.z)<b.r+radius)return false;for(const s of segs){if(s===l)continue;if(segDist(x,z,s.a,s.b)<s.w/2+radius+.5)return false}for(const [a,b] of wallSegs)if(segDist(x,z,a,b)<radius+5)return false;return true}
for(let l of segs){if(l.n==='Burggarten'||l.n.includes('wall lane'))continue;let dx=l.b[0]-l.a[0],dz=l.b[1]-l.a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,nx=-uz,nz=ux;for(let s of [-1,1]){let t=between(4,8);while(t<length-4){let w=between(7,12.6),d=between(10,17.5);let x=l.a[0]+ux*t+nx*s*(l.w/2+d/2+.42),z=l.a[1]+uz*t+nz*s*(l.w/2+d/2+.42);let r=between(4.2,7.4),h=between(8.8,13.7);if(acceptable(x,z,w,d,l)){reserve(x,z,Math.min(w,d)*.49);house(x,z,w,d,h,r,Math.atan2(nx*s,nz*s),pick(facs),pick(roofMats),rand()<.25)}t+=w+between(.2,2.3)}}}
// Fill courtyards and blocks with smaller rear houses, sheds and gardens.
for(let i=0;i<1100;i++){let x=between(-282,405),z=between(-370,711),w=between(7,12),d=between(9,14);if(!inside(x,z)||nearestRoad(x,z).d<13||!acceptable(x,z,w,d,null))continue;reserve(x,z,Math.min(w,d)*.70);house(x,z,w,d,between(6.2,10.8),between(3.5,6.7),Math.round(rand()*3)*Math.PI/2,pick(facs),pick(roofMats))}
// A continuous defensive circuit with a roofed, walkable timber gallery.
const gatePts=[[-301,33],[345,-260],[-190,-350],[419,75],[157,687],[54,365]];
let wallPaths=[];const wallRoof=roofMats[3];
for(let [a,b] of wallSegs){let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,nx=-uz,nz=ux,rot=Math.atan2(-dx,-dz);
let count=Math.ceil(l/5.7),len=l/count;for(let i=0;i<count;i++){let t=(i+.5)*len,x=a[0]+ux*t,z=a[1]+uz*t;if(gatePts.some(g=>Math.hypot(x-g[0],z-g[1])<(g[0]===54?15:8)))continue;if(z>293&&z<400&&x<74&&nearestRoad(x,z).d<7.4)continue;
let y=terrain(x,z),p=group(staticRoot,x,y,z,rot);
box(p,0,3.1,0,2.2,6.2,len+.13,wallMat);box(p,0,6.23,0,2.65,.35,len+.15,trim);
box(p,0,7.50,0,1.25,2.05,len+.12,wallMat);
if(i%3!==1){box(p,-.56,8.6,0,.86,.82,len*.70,wallMat)}
box(p,1.87,5.92,0,3.6,.36,len+.15,stoneMat);box(p,3.43,6.85,0,.13,1.55,.19,woodMat);box(p,3.43,7.47,0,.20,.17,len+.10,timber);box(p,3.43,8.94,0,.22,.24,len+.13,timber);box(p,3.43,7.88,-len*.46,.25,4.1,.25,woodMat);
beam(p,[3.43,7.4,-len*.46],[3.43,8.9,-len*.15],.17,.17,timber);
quad(p,[-.95,9.1,-len/2-.1],[-.95,9.1,len/2+.1],[1.2,10.6,len/2+.1],[1.2,10.6,-len/2-.1],wallRoof,len/4,1.5);
quad(p,[1.2,10.6,-len/2-.1],[1.2,10.6,len/2+.1],[3.9,9.1,len/2+.1],[3.9,9.1,-len/2-.1],wallRoof,len/4,1.5);
quad(p,[-.95,9.01,-len/2-.1],[-.95,9.01,len/2+.1],[1.2,10.51,len/2+.1],[1.2,10.51,-len/2-.1],woodMat,len/4,1.5);quad(p,[1.2,10.51,-len/2-.1],[1.2,10.51,len/2+.1],[3.9,9.01,len/2+.1],[3.9,9.01,-len/2-.1],woodMat,len/4,1.5);beam(p,[-.95,9.1,-len/2],[1.2,10.6,-len/2],.23,.20,timber);beam(p,[1.2,10.6,-len/2],[3.9,9.1,-len/2],.23,.20,timber);
wallPaths.push([x+nx*2.0,z+nz*2.0]);
}}
for(let i=0;i<wallPoly.length-1;i++){let [x,z]=wallPoly[i];if(gatePts.some(g=>Math.hypot(x-g[0],z-g[1])<10)||i%2===1||z>289&&z<402&&x<74)continue;let n=wallPoly[i+1],a=wallPoly[i-1]||wallPoly[0],dx=n[0]-a[0],dz=n[1]-a[1],len=Math.hypot(dx,dz)||1;let p=group(staticRoot,x+dz/len*3.6,terrain(x,z),z-dx/len*3.6);box(p,0,7.7,0,7.2,15.4,7.2,wallMat);box(p,0,15.5,0,7.7,.5,7.7,trim);roof(p,8.1,8.1,15.7,5.2,roofMats[3],wallMat,0);box(p,0,11.6,-3.65,.8,1.7,.12,dark)}
// Covered gallery entrance stairs at the south end and several defensive towers.
function stairs(x,z,rot,h=6){let p=group(staticRoot,x,terrain(x,z),z,rot);for(let j=0;j<24;j++)box(p,0,(j+1)*h/48,-j*.37,2.6,(j+1)*h/24,.40,stoneMat);for(let side of [-1,1])beam(p,[side*1.4,.85,0],[side*1.4,h+.85,-8.7],.12,.12,timber)}
stairs(143,648,.8);stairs(326,157,-.7);stairs(-263,-175,1.4);
// Burggarten's overlooks, lawns, walks and western garden wall.
for(let i=0;i<3;i++){let x=-390-i*37,z=46+i*20;box(staticRoot,x,terrain(x,z)+.08,z,40,.22,34,groundMat)}
const gardenPath=[[-301,33],[-350,47],[-397,67],[-460,101],[-500,129]];
for(let i=1;i<gardenPath.length;i++)ribbon(gardenPath[i-1],gardenPath[i],6.5,roadMat,.11);
for(let [a,b] of [[[-310,70],[-365,95]],[[-365,95],[-412,132]],[[-412,132],[-489,159]],[[-489,159],[-514,135]],[[-514,135],[-484,89]],[[-484,89],[-420,38]],[[-420,38],[-345,19]]]){let d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/4);for(let i=0;i<n;i++){let t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,p=group(staticRoot,x,terrain(x,z),z,Math.atan2(b[0]-a[0],b[1]-a[1]));box(p,0,1.5,0,1.4,3,d/n+.10,wallMat);box(p,0,3.1,0,1.65,.27,d/n+.13,trim)}}
function tree(x,z,s=1){let p=group(staticRoot,x,terrain(x,z),z);cylinder(p,0,2.3*s,0,.38*s,4.6*s,trunk);for(let i=0;i<5;i++){let o=mesh(sphereGeo,pick(greens),p,between(-1.7,1.7)*s,between(4.0,6.8)*s,between(-1.8,1.8)*s);o.scale.set(between(1.8,2.9)*s,between(2,3.3)*s,between(1.8,3)*s)}}
for(let i=0;i<520;i++){let x=between(-1050,1000),z=between(-900,1150);if(inside(x,z)||nearestRoad(x,z).d<8||Math.abs(x+635)<23)continue;let dist=Math.min(...wallSegs.map(([a,b])=>segDist(x,z,a,b)));if(dist<12)continue;tree(x,z,between(.65,1.8))}
for(let i=0;i<58;i++){let x=between(-282,405),z=between(-370,700);if(!inside(x,z)||(x>-48&&x<49&&z>-44&&z<54)||(x>43&&x<113&&z>211&&z<377)||nearestRoad(x,z).d<10||bounds.some(b=>Math.hypot(x-b.x,z-b.z)<b.r+3))continue;tree(x,z,between(.55,1.08))}
for(let i=0;i<29;i++){let x=between(-505,-327),z=between(30,150);if(nearestRoad(x,z).d>5)tree(x,z,between(.65,1.15))}
let riverMat=new THREE.MeshStandardMaterial({color:0x577b7d,roughness:.37,metalness:.22,side:THREE.DoubleSide});for(let z=-1100;z<1200;z+=15){let a=[-650+Math.sin(z*.004)*72,z],b=[-650+Math.sin((z+15)*.004)*72,z+15];ribbon(a,b,24,riverMat,.18)}
// Street furnishings, lanterns, planters, café tables and bollards.
function lamp(x,z,angle=0){let p=group(staticRoot,x,terrain(x,z),z,angle);cylinder(p,0,1.9,0,.085,3.8,iron);cylinder(p,0,.15,0,.2,.3,iron);box(p,0,3.85,0,.46,.20,.46,dark);box(p,0,4.10,0,.34,.46,.34,mat(0xe8c993));cone(p,0,4.49,0,.39,.34,iron)}
function planter(x,z,w=1.1){let p=group(staticRoot,x,terrain(x,z),z);box(p,0,.30,0,w,.60,.72,brown);for(let q=0;q<9;q++){let o=mesh(sphereGeo,pick(greens),p,between(-w*.43,w*.43),between(.69,.95),between(-.25,.25));o.scale.set(.24,.3,.22);if(q%2){let f=mesh(sphereGeo,pick(flowerMats),p,o.position.x,.98,o.position.z);f.scale.setScalar(.12)}}}
for(let l of segs){if(l.w<8)continue;let dx=l.b[0]-l.a[0],dz=l.b[1]-l.a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;for(let t=14;t<len-10;t+=34){let x=l.a[0]+dx*t/len+nx*(l.w/2-.7),z=l.a[1]+dz*t/len+nz*(l.w/2-.7);if(rand()<.8)lamp(x,z);if(rand()<.32)planter(x-nx*.9,z-nz*.9)}}
for(let x=-25;x<=26;x+=12){lamp(x,-29);if(x%2)planter(x,31)}
for(let [x,z] of [[68,294],[85,298],[88,309],[26,21],[-28,-28]]){let p=group(staticRoot,x,terrain(x,z),z);cylinder(p,0,.57,0,.14,1.14,iron);let o=mesh(sphereGeo,iron,p,0,1.16,0);o.scale.setScalar(.19)}
for(let i=0;i<8;i++){let x=26+(i%2)*3,z=-25+Math.floor(i/2)*5;let p=group(staticRoot,x,terrain(x,z),z);cylinder(p,0,.65,0,.10,1.3,iron);cylinder(p,0,1.33,0,.91,.12,brown);cylinder(p,0,2.4,0,.045,2.4,iron);let umbrella=mesh(new THREE.ConeGeometry(2.0,.65,8),i%2?white:cream,p,0,2.85,0);for(let side of [-1,1]){box(p,side*1.32,.50,0,.68,.12,.68,brown);box(p,side*1.57,.9,0,.11,.76,.70,brown);for(let j of [-1,1])box(p,side*1.43,.25,j*.25,.07,.5,.07,iron)}}
for(let [x,z] of [[61,270],[78,271],[61,287],[92,310],[46,177],[33,32],[332,110]])planter(x,z,1.35);
// Batch static meshes by material for efficient rendering, retaining individual geometry UVs.
function optimize(){staticRoot.updateMatrixWorld(true);let batches=new Map(),nm=new THREE.Matrix3();staticRoot.traverse(o=>{if(!o.isMesh)return;let m=o.material;if(Array.isArray(m))return;let b=batches.get(m);if(!b){b={p:[],n:[],u:[]};batches.set(m,b)}let g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,idx=g.index,ct=idx?idx.count:pa.count;nm.getNormalMatrix(o.matrixWorld);let p=V(0,0,0),n=V(0,0,0);for(let j=0;j<ct;j++){let i=idx?idx.getX(j):j;p.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);b.u.push(ua?ua.getX(i):0,ua?ua.getY(i):0)}});scene.remove(staticRoot);for(let [m,b] of batches){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.computeBoundingSphere();let o=mesh(g,m,scene);o.castShadow=m!==roadMat&&m!==marketPave&&m!==plonPave&&m!==cityGround&&m!==shoulder;o.receiveShadow=true}staticRoot.clear()}
let softObjects=[],softCtx=software?renderer.domElement.getContext('2d',{alpha:false}):null, lastSoft=0,lastSoftPose='',softStart=performance.now(),softPattern=new Map(),softColor=new Map();
function prepareSoftware(){
 staticRoot.updateMatrixWorld(true);
 staticRoot.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,m=o.material;if(Array.isArray(m))return;let pa=g.attributes.position,ua=g.attributes.uv,idx=g.index,ct=idx?idx.count:pa.count;
 let points=[];for(let i=0;i<pa.count;i++){let p=V(0,0,0).fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);points.push([p.x,p.y,p.z,ua?ua.getX(i):0,ua?ua.getY(i):0]);}
 let center=V(0,0,0);for(let p of points)center.add(V(p[0],p[1],p[2]));center.multiplyScalar(1/points.length);let radius=0;for(let p of points)radius=Math.max(radius,Math.hypot(p[0]-center.x,p[1]-center.y,p[2]-center.z));
 let faces=[];for(let j=0;j<ct;j+=3){let a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2;let v=points[a],w=points[b],q=points[c];let ab=V(w[0]-v[0],w[1]-v[1],w[2]-v[2]),ac=V(q[0]-v[0],q[1]-v[1],q[2]-v[2]);let n=ab.cross(ac).normalize();faces.push([a,b,c,.57+.43*Math.max(0,n.dot(V(-.42,.82,-.37))),n.y]);}
 softObjects.push({points,center,radius,faces,m});
 });scene.remove(staticRoot);
}
function colorFor(m){if(softColor.has(m))return softColor.get(m);let rgb=m.color?m.color.clone().convertLinearToSRGB():new THREE.Color(1,1,1);let color=[rgb.r*255,rgb.g*255,rgb.b*255];const im=m.map?.image;if(im&&im instanceof HTMLCanvasElement){try{let d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=1024){r+=d[i];g+=d[i+1];b+=d[i+2];n++}color=[r/n,g/n,b/n]}catch(e){}}softColor.set(m,color);return color}
function clipNear(poly,zmin=.35){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ai=a[2]>=zmin,bi=b[2]>=zmin;if(ai)out.push(a);if(ai!==bi){let t=(zmin-a[2])/(b[2]-a[2]);out.push(a.map((v,k)=>v+(b[k]-v)*t))}}return out}
function textureTriangle(cx,poly,m){let im=m.map?.image;if(!im||!im.width||!im.height)return false;let pat=softPattern.get(m);if(!pat){try{pat=cx.createPattern(im,'repeat');softPattern.set(m,pat)}catch(e){return false}}if(!pat)return false;let a=poly[0],b=poly[1],c=poly[2],u0=a[3]*im.width,v0=(1-a[4])*im.height,u1=b[3]*im.width,v1=(1-b[4])*im.height,u2=c[3]*im.width,v2=(1-c[4])*im.height;
 let den=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(den)<.01)return false;let A=((b[0]-a[0])*(v2-v0)-(c[0]-a[0])*(v1-v0))/den,B=((b[1]-a[1])*(v2-v0)-(c[1]-a[1])*(v1-v0))/den,C=((c[0]-a[0])*(u1-u0)-(b[0]-a[0])*(u2-u0))/den,D=((c[1]-a[1])*(u1-u0)-(b[1]-a[1])*(u2-u0))/den;
 cx.save();cx.clip();cx.transform(A,B,C,D,a[0]-A*u0-C*v0,a[1]-B*u0-D*v0);cx.fillStyle=pat;cx.fillRect(Math.min(u0,u1,u2)-2,Math.min(v0,v1,v2)-2,Math.max(u0,u1,u2)-Math.min(u0,u1,u2)+4,Math.max(v0,v1,v2)-Math.min(v0,v1,v2)+4);cx.restore();return true;
}
function drawSoftware(cam){let now=performance.now();if(now-lastSoft<45)return;let pose=[cam.position.x,cam.position.y,cam.position.z,cam.rotation.x,cam.rotation.y,cam.fov,renderer.domElement.width,renderer.domElement.height].map(v=>v.toFixed(3)).join(',');if(pose===lastSoftPose&&now-softStart>5000)return;lastSoftPose=pose;lastSoft=now;let c=renderer.domElement,cx=softCtx,w=c.width,h=c.height;cam.updateMatrixWorld();let M=cam.matrixWorldInverse.elements,f=h/(2*Math.tan(cam.fov*Math.PI/360));let horizon=clamp(h/2+Math.tan(cam.rotation.x)*f,-h*2,h*3);let skygrad=cx.createLinearGradient(0,0,0,h);skygrad.addColorStop(0,'#7aa8c9');skygrad.addColorStop(1,'#d6d8cd');cx.fillStyle=skygrad;cx.fillRect(0,0,w,h);cx.fillStyle='#878b63';cx.fillRect(0,clamp(horizon,0,h),w,h);
 let view=(p)=>[M[0]*p[0]+M[4]*p[1]+M[8]*p[2]+M[12],M[1]*p[0]+M[5]*p[1]+M[9]*p[2]+M[13],-(M[2]*p[0]+M[6]*p[1]+M[10]*p[2]+M[14]),p[3],p[4]];let proj=p=>[w/2+p[0]*f/p[2],h/2-p[1]*f/p[2],p[2],p[3],p[4]], polys=[];
 for(let ob of softObjects){let p=view([ob.center.x,ob.center.y,ob.center.z]);let d=p[2],r=ob.radius;if(d+r<.35||d-r>1100||Math.abs(p[0])>(d+r)*w/(2*f)+r||Math.abs(p[1])>(d+r)*h/(2*f)+r)continue;if(d>180&&r*f/d<1.25)continue;
 let ps=ob.points.map(view);for(let F of ob.faces){let q=[ps[F[0]],ps[F[1]],ps[F[2]]];if(q.every(v=>v[2]<.35))continue;let clipped=q.some(v=>v[2]<.35)?clipNear(q):q;if(clipped.length<3)continue;const add=(tri,level=0)=>{let pr=tri.map(proj);if(pr.every(v=>v[0]<0)||pr.every(v=>v[0]>w)||pr.every(v=>v[1]<0)||pr.every(v=>v[1]>h))return;let area=(pr[1][0]-pr[0][0])*(pr[2][1]-pr[0][1])-(pr[1][1]-pr[0][1])*(pr[2][0]-pr[0][0]);if(Math.abs(area)<.8||(area>0&&ob.m.side!==THREE.DoubleSide))return;let dep=(tri[0][2]+tri[1][2]+tri[2][2])/3,min=Math.min(...tri.map(q=>q[2])),max=Math.max(...tri.map(q=>q[2]));if(ob.m.map&&level<3&&max/min>1.75&&Math.abs(area)>8000){let [a,b,c]=tri,mid=(a,b)=>a.map((v,j)=>(v+b[j])*.5),ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);add([a,ab,ca],level+1);add([ab,b,bc],level+1);add([ca,bc,c],level+1);add([ab,bc,ca],level+1);return}polys.push({pr,dep,m:ob.m,light:F[3],size:Math.abs(area)})};for(let k=1;k<clipped.length-1;k++)add([clipped[0],clipped[k],clipped[k+1]])}}
 const layer=m=>m===cityGround?0:m===roadMat||m===plonPave||m===marketPave||m===shoulder||m===curbMat?1:2;polys.sort((a,b)=>layer(a.m)-layer(b.m)||b.dep-a.dep);
 for(let q of polys){let {pr,dep,m,light,size}=q;cx.beginPath();cx.moveTo(pr[0][0],pr[0][1]);for(let i=1;i<pr.length;i++)cx.lineTo(pr[i][0],pr[i][1]);cx.closePath();let col=colorFor(m),fog=clamp((dep-120)/1000,0,.52);let rgb=col.map((v,j)=>Math.round(v*light*(1-fog)+[180,192,190][j]*fog));cx.fillStyle='rgb('+rgb.join(',')+')';cx.fill();if(pr.length===3&&dep<140&&size>80&&m.map&&textureTriangle(cx,pr,m)){cx.fillStyle='rgba(41,31,23,'+((1-light)*.37+fog*.22)+')';cx.fill()}
 }
}
if(software)prepareSoftware();else optimize();
// Subtle daylight sky with high cloud bands.
const sky=new THREE.Mesh(new THREE.SphereGeometry(2500,36,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec3 dir;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec3 d=normalize(dir);float h=max(d.y,0.);vec3 col=mix(vec3(.72,.82,.86),vec3(.28,.55,.76),pow(h,.48));vec2 p=d.xz/(h+.26)*4.5;float n=noise(p)*.53+noise(p*2.1)*.28+noise(p*4.2)*.14+noise(p*8.7)*.07;float cloud=smoothstep(.57,.73,n)*smoothstep(.035,.23,h);col=mix(col,vec3(.94,.95,.94),cloud*.92);gl_FragColor=vec4(col,1.);}` }));scene.add(sky);
const landmarks=[
{name:'Plönlein',sub:'Iconic fork & Siebersturm',desc:'The yellow half-timbered house between the Siebersturm and the road down to Kobolzeller Tor.',p:[65,254],look:[80,323],pitch:.025,fov:53,photos:[1985,1984,1982,1835,1847,1840]},
{name:'Marktplatz',sub:'Rathaus & market square',desc:'The Renaissance Rathaus, its arcades and banners, and the historic buildings surrounding the open square.',p:[17,-9],look:[-49,0],pitch:.095,fov:55,photos:[1930,1978,1959,1960,1931]},
{name:'Markusturm',sub:'Hafengasse & Rödergasse',desc:'The former inner town gate along the main east–west street.',p:[117,0],look:[155,0],photos:[1974,1971]},
{name:'Rödertor',sub:'Eastern town entrance',desc:'The eastern gate and the defensive walls above the rooftops.',p:[375,40],look:[419,75],photos:[1890,1952]},
{name:'Galgentor',sub:'Northeastern gate',desc:'The stone tower at the end of Galgengasse.',p:[307,-240],look:[345,-260],photos:[1894]},
{name:'Weißer Turm',sub:'Historic inner gate',desc:'The White Tower rises above narrow streets in the northern part of the historic centre.',p:[69,-118],look:[90,-140],photos:[1896]},
{name:'St. Jakob',sub:'Gothic church & lanes',desc:'St. James’s Church, twin towers, Gothic stonework and adjacent lanes.',p:[-35,-77],look:[-77,-107],photos:[1900]},
{name:'Klingentor',sub:'Northern gate and lanes',desc:'The northern approach to the old town, linked to the church by Klingengasse.',p:[-168,-290],look:[-190,-350],photos:[1914]},
{name:'Burgtor',sub:'Castle gate & Herrngasse',desc:'The tall Castle Gate at the western end of Herrngasse.',p:[-253,31],look:[-301,33],photos:[1920,1855]},
{name:'Burggarten',sub:'Tauber valley overlook',desc:'The castle gardens beyond the gate, with views across the slopes and rooftops.',p:[-390,64],look:[-310,55],photos:[1862,1855]},
{name:'Kobolzeller Tor',sub:'Lower gate & descending street',desc:'The western branch of Plönlein descends to the gate above the Tauber valley.',p:[67,310],look:[54,365],pitch:-.085,fov:55,photos:[1847,1835,1840]},
{name:'Covered town wall',sub:'Walk above the rooftops',desc:'Explore the wooden roof, stone parapet and narrow gallery enclosing the medieval town.',p:[163,641],look:[168,580],wall:true,photos:[1946,1941,1947]},
{name:'Spitaltor',sub:'Southern gate & hospital',desc:'The southern end of the old town, with its hospital precinct and fortified gateway.',p:[128,638],look:[157,687],photos:[1943,1946]},
{name:'Gerlachschmiede',sub:'Red half-timbered smithy',desc:'The distinctive pointed gable and red timbers of the old smithy near the eastern wall.',p:[325,84],look:[337,114],photos:[1952,1947]},
{name:'Fleischhaus & Apotheke',sub:'South side of the market square',desc:'The historic red half-timbered hall, Marienapotheke and the stone George Fountain.',p:[0,-12],look:[-22,47],pitch:.025,fov:51,photos:[1931,1960,1959,1881]},
{name:'Ratstrinkstube',sub:'North side of Marktplatz',desc:'The white stepped gable, clock and clock turret facing the market square.',p:[8,21],look:[7,-44],pitch:.035,fov:51,photos:[1978,1977]},
];
let walkRoute=null;let mode='walk',active=0,yaw=0,pitch=0,wallWalk=false,photoIndex=0,keys=new Set(),drag=false,lastX=0,lastY=0,tour=false,paused=false,tourIndex=0,tourRoute=[],tourSegment=0,tourT=0,stopTime=0,selectedTime=0;
const position=V(0,1.72,0),destination=V(0,0,0);let transition=null;
const tourOrder=[0,10,12,11,13,3,2,1,6,7,5,4,8,9];
function face(x,z,tx,tz){return Math.atan2(-(tx-x),-(tz-z))}
function wallNear(x,z){let best=Infinity,p=null;for(let q of wallPaths){let d=Math.hypot(x-q[0],z-q[1]);if(d<best){best=d;p=q}}return {d:best,p}}
function isWalkable(x,z){if(wallWalk){return wallNear(x,z).d<4.6}if(x>-32&&x<34&&z>-32&&z<34)return true;if(x>57&&x<82&&z>270&&z<300)return true;if(x>-103&&x<-50&&z>-100&&z<-54)return true;let nr=nearestRoad(x,z);if(nr.d<nr.s.w/2+1.25)return true;if(x<-300&&x>-515&&z>15&&z<160)return true;return false}
function syncMode(m){mode=m;$('#walk').classList.toggle('active',m==='walk');$('#fly').classList.toggle('active',m==='fly');$('#tour').classList.toggle('active',tour);$('#modeLabel').textContent=m==='fly'?'AERIAL EXPLORATION':wallWalk?'COVERED WALL WALK':'STREET LEVEL';$('#verticalTip').textContent=m==='fly'?'Q / E: descend / ascend':'Wheel: zoom';$('#flypad').style.visibility=m==='fly'?'visible':'hidden'}
function setLocation(i){active=i;let L=landmarks[i];$('#locName').textContent=L.name;$('#locDesc').textContent=L.desc;document.querySelectorAll('.place').forEach((p,j)=>p.classList.toggle('selected',i===j));photoIndex=0;$('#photoBtn').style.display=L.photos.length?'':'none';$('#routeBtn').style.display=[0,1,10,14,15].includes(i)?'':'none';$('#routeBtn').textContent=[0,10].includes(i)?'Walk uphill to Marktplatz':'Walk downhill to Plönlein';selectedTime=performance.now()}
function jump(i,fly=false){let L=landmarks[i];setLocation(i);wallWalk=!!L.wall&&!fly;let p=L.p;if(wallWalk)p=wallNear(...p).p||p;let y=terrain(...p)+(fly?64:wallWalk?7.65:1.75);position.set(p[0],y,p[1]);yaw=face(p[0],p[1],...L.look);pitch=fly?-.37:(L.pitch??.035);syncMode(fly?'fly':'walk');transition=null;camera.fov=L.fov??54;camera.updateProjectionMatrix()}
const places=$('#places');landmarks.forEach((L,i)=>{let b=document.createElement('button');b.className='place';b.innerHTML='<img alt="" loading="lazy" src="assets/photo-'+L.photos[0]+'.jpg"><div><span>'+L.name+'</span><small>'+L.sub+'</small></div>';b.addEventListener('click',()=>{endTour();jump(i,mode==='fly');if(innerWidth<680){$('#sidebar').classList.add('hidden');$('#expand').classList.remove('hidden')}});places.append(b)});
function endTour(){if(walkRoute)$('#routeBtn').textContent=[0,10].includes(active)?'Walk uphill to Marktplatz':'Walk downhill to Plönlein';walkRoute=null;$('#prev').style.display='';$('#next').style.display='';tour=false;paused=false;$('#tourbar').classList.add('hidden');$('#tour').classList.remove('active');$('#pause').textContent='Ⅱ';transition=null}
$('#walk').onclick=()=>{endTour();if(mode==='fly'){let nr=nearestRoad(position.x,position.z);let a=nr.s.a,b=nr.s.b,dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((position.x-a[0])*dx+(position.z-a[1])*dz)/(dx*dx+dz*dz),0,1);position.x=a[0]+dx*t;position.z=a[1]+dz*t;wallWalk=false;position.y=terrain(position.x,position.z)+1.75;pitch=.015}syncMode('walk')};
$('#fly').onclick=()=>{endTour();wallWalk=false;position.y=Math.max(position.y,terrain(position.x,position.z)+55);pitch=-.34;syncMode('fly')};
$('#reset').onclick=()=>{endTour();jump(active,mode==='fly')};
$('#fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};
$('#collapse').onclick=()=>{$('#sidebar').classList.add('hidden');$('#expand').classList.remove('hidden');$('#location').style.left=innerWidth<680?'8px':'18px'};
$('#expand').onclick=()=>{$('#sidebar').classList.remove('hidden');$('#expand').classList.add('hidden');$('#location').style.left=''};
if(innerWidth<680)$('#collapse').click();
$('#info').onclick=()=>$('#infoDialog').showModal();$('#closeInfo').onclick=()=>$('#infoDialog').close();$('#closePhoto').onclick=()=>$('#photoDialog').close();
function displayPhoto(){let L=landmarks[active];photoIndex=(photoIndex+L.photos.length)%L.photos.length;$('#referencePhoto').src='assets/photo-'+L.photos[photoIndex]+'.jpg';$('#photoTitle').textContent=L.name+' · '+(photoIndex+1)+' / '+L.photos.length}
$('#photoBtn').onclick=()=>{displayPhoto();$('#photoDialog').showModal()};$('#photoPrev').onclick=()=>{photoIndex--;displayPhoto()};$('#photoNext').onclick=()=>{photoIndex++;displayPhoto()};
window.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||document.querySelector('dialog[open]'))return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if((tour||walkRoute)&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyQ'].includes(e.code)){endTour();syncMode(mode)}});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();drag=false});
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);if(tour||walkRoute){endTour();syncMode(mode)}});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-lastX)*.0038;pitch=clamp(pitch-(e.clientY-lastY)*.0038,-1.38,1.38);lastX=e.clientX;lastY=e.clientY});
renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointercancel',()=>drag=false);
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camera.fov=clamp(camera.fov+e.deltaY*.022,32,80);camera.updateProjectionMatrix()},{passive:false});
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);keys.add(k);if(tour||walkRoute){endTour();syncMode(mode)}});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(k))});
function shortAngle(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function startTour(i=0){tour=true;paused=false;mode='fly';wallWalk=false;tourIndex=(i+tourOrder.length)%tourOrder.length;$('#tourbar').classList.remove('hidden');$('#pause').textContent='Ⅱ';tourT=0;syncMode('fly');buildTourLeg(true)}
function buildTourLeg(first=false){let idx=tourOrder[tourIndex],L=landmarks[idx],p=L.p;setLocation(idx);let end=V(p[0],terrain(...p)+(L.wall?18:28),p[1]);let start=position.clone();if(first){start.set(p[0]-35,75,p[1]-70);position.copy(start)}let dist=Math.hypot(end.x-start.x,end.z-start.z);let cruise=Math.max(48,Math.min(100,28+dist*.18));transition={start,end,cruise,syaw:yaw,eyaw:face(...p,...L.look),duration:clamp(dist/45+3.0,4,16),elapsed:0};tourT=0;stopTime=0;$('#tourTitle').textContent=L.name;$('#tourStatus').textContent=(tourIndex+1)+' of '+tourOrder.length+' · Flying to viewpoint'}
$('#tour').onclick=()=>{if(tour){endTour();syncMode('fly')}else startTour(0)};
$('#pause').onclick=()=>{paused=!paused;$('#pause').textContent=paused?'▶':'Ⅱ'};
$('#prev').onclick=()=>{tourIndex=(tourIndex-1+tourOrder.length)%tourOrder.length;buildTourLeg()};$('#next').onclick=()=>{tourIndex=(tourIndex+1)%tourOrder.length;buildTourLeg()};
function updateTour(dt){if(!tour||paused)return;if(transition){let t=transition;t.elapsed+=dt;let u=clamp(t.elapsed/t.duration,0,1),ease=u*u*(3-2*u);position.lerpVectors(t.start,t.end,ease);position.y+=Math.sin(Math.PI*u)*t.cruise;let travel=face(t.start.x,t.start.z,t.end.x,t.end.z);yaw+=shortAngle(yaw,u>.67?t.eyaw:travel)*Math.min(1,dt*2.3);pitch=-.28-(.20*Math.sin(Math.PI*u));$('#tourprogress').style.width=(100*(tourIndex+u*.80)/tourOrder.length)+'%';if(u>=1){position.copy(t.end);yaw=t.eyaw;pitch=-.13;transition=null;$('#tourStatus').textContent=(tourIndex+1)+' of '+tourOrder.length+' · Looking around'}}else{stopTime+=dt;let L=landmarks[tourOrder[tourIndex]];let ty=face(position.x,position.z,...L.look)+Math.sin(stopTime*.6)*.12;yaw+=shortAngle(yaw,ty)*dt*1.3;$('#tourprogress').style.width=(100*(tourIndex+.8+clamp(stopTime/5,0,1)*.2)/tourOrder.length)+'%';if(stopTime>=5){if(tourIndex===tourOrder.length-1){endTour();syncMode('fly')}else{tourIndex++;buildTourLeg()}}}}
// Ground-level walk linking the two focus locations via the measured-grade street.
const focusWalk=[[7,-18],[22,17],[32,65],[39,116],[47,172],[55,218],[63,249],[67,268],[72,287],[76,296]];
function startFocusWalk(){let uphill=[0,10].includes(active);endTour();wallWalk=false;mode='walk';paused=false;let pts=uphill?[...focusWalk].reverse():[...focusWalk];if(uphill&&active===0){pts=pts.slice(3);pts[0]=[65,254]}else if(uphill){pts.unshift([64,320],[69,310],[77,299])}
 let target=uphill?1:0;let lens=[],total=0;for(let i=1;i<pts.length;i++){let d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);lens.push(d);total+=d}walkRoute={pts,lens,total,t:0,target,uphill};position.set(pts[0][0],terrain(...pts[0])+1.75,pts[0][1]);yaw=face(...pts[0],...pts[1]);pitch=-.02;syncMode('walk');$('#tourbar').classList.remove('hidden');$('#prev').style.display='none';$('#next').style.display='none';$('#pause').textContent='Ⅱ';$('#tourTitle').textContent=uphill?'Uphill to Marktplatz':'Downhill to Plönlein';$('#tourStatus').textContent='Street-level walk · '+Math.round(total)+' m';camera.fov=51;camera.updateProjectionMatrix()}
$('#routeBtn').onclick=()=>{if(walkRoute){endTour();syncMode('walk');setLocation(active)}else {startFocusWalk();$('#routeBtn').textContent='Stop automatic walk'}};
function updateFocusWalk(dt){let R=walkRoute;if(!R||paused)return;R.t=Math.min(R.total,R.t+dt*Number($('#speed').value)*1.45);let remaining=R.t,i=0;while(i<R.lens.length-1&&remaining>R.lens[i]){remaining-=R.lens[i];i++}let a=R.pts[i],b=R.pts[i+1],u=remaining/(R.lens[i]||1),x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;position.set(x,terrain(x,z)+1.75,z);let look=face(...a,...b);yaw+=shortAngle(yaw,look)*Math.min(1,dt*3);let rise=(terrain(b[0],b[1])-terrain(a[0],a[1]))/(R.lens[i]||1);pitch+=(Math.atan(rise)*.45-.015-pitch)*Math.min(1,dt*2);$('#tourprogress').style.width=(100*R.t/R.total)+'%';$('#tourStatus').textContent=Math.round(R.t)+' / '+Math.round(R.total)+' m · Approx. '+Math.round(430+terrain(x,z))+' m elevation';if(R.t>=R.total){let target=R.target;endTour();setLocation(target);yaw=face(position.x,position.z,...landmarks[target].look);pitch=landmarks[target].pitch??0;syncMode('walk')}}
const map=$('#map'), ctx=map.getContext('2d'), minX=-548,maxX=466,minZ=-420,maxZ=770;function mx(x){return 12+(x-minX)/(maxX-minX)*236}function mz(z){return 12+(z-minZ)/(maxZ-minZ)*234}function fromMap(x,z){return [minX+(x-12)/236*(maxX-minX),minZ+(z-12)/234*(maxZ-minZ)]}
let mapBase=document.createElement('canvas');mapBase.width=260;mapBase.height=258;let mc=mapBase.getContext('2d');
function drawMapBase(){mc.fillStyle='#1f3229';mc.fillRect(0,0,260,258);mc.strokeStyle='#547369';mc.lineWidth=1;for(let j=0;j<5;j++){mc.beginPath();for(let k=0;k<30;k++){let z=-420+k*43,x=-491-j*11+Math.sin(z*.014)*8;mc[k?'lineTo':'moveTo'](mx(x),mz(z))}mc.stroke()}mc.fillStyle='#41463a';mc.strokeStyle='#c7b596';mc.lineWidth=2;mc.beginPath();cityPoly.forEach(([x,z],i)=>mc[i?'lineTo':'moveTo'](mx(x),mz(z)));mc.closePath();mc.fill();mc.stroke();mc.strokeStyle='#c9ab71';mc.lineWidth=1.5;for(let [name,w,ps] of roads){mc.beginPath();ps.forEach(([x,z],i)=>mc[i?'lineTo':'moveTo'](mx(x),mz(z)));mc.stroke()}mc.fillStyle='#d0c7af';mc.fillRect(mx(-32),mz(-31),mx(35)-mx(-32),mz(35)-mz(-31));mc.font='8px Arial';mc.textAlign='center';for(let L of landmarks){mc.fillStyle='#e2c27f';mc.beginPath();mc.arc(mx(L.look[0]),mz(L.look[1]),2.6,0,Math.PI*2);mc.fill()}mc.fillStyle='#b9c7ad';mc.fillText('N',238,12);mc.beginPath();mc.moveTo(238,16);mc.lineTo(235,23);mc.lineTo(241,23);mc.closePath();mc.fill()}
drawMapBase();function drawMap(){ctx.drawImage(mapBase,0,0);let x=clamp(mx(position.x),5,255),z=clamp(mz(position.z),6,252);ctx.save();ctx.translate(x,z);ctx.rotate(-yaw);ctx.fillStyle='#f4dc9c46';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-12,-21);ctx.lineTo(12,-21);ctx.closePath();ctx.fill();ctx.fillStyle='#fff3ce';ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#634c2c';ctx.lineWidth=1.4;ctx.stroke();ctx.restore();let d=(((-yaw*180/Math.PI)%360)+360)%360;let names=['N','NE','E','SE','S','SW','W','NW'];$('#heading').textContent=names[Math.round(d/45)%8]+' · '+Math.round(d)+'°';$('#elevation').textContent='Approx. '+Math.round(430+terrain(position.x,position.z))+' m ground elevation'}
map.addEventListener('pointerdown',e=>{endTour();let r=map.getBoundingClientRect(),a=fromMap((e.clientX-r.left)*260/r.width,(e.clientY-r.top)*258/r.height);let closest=landmarks.map((L,i)=>({i,d:Math.hypot(a[0]-L.look[0],a[1]-L.look[1])})).sort((a,b)=>a.d-b.d)[0];if(closest.d<23){jump(closest.i,mode==='fly');return}wallWalk=false;if(mode==='fly'){position.set(a[0],terrain(...a)+65,a[1]);pitch=-.33}else{let n=nearestRoad(...a),p=n.s.a,b=n.s.b,dx=b[0]-p[0],dz=b[1]-p[1],t=clamp(((a[0]-p[0])*dx+(a[1]-p[1])*dz)/(dx*dx+dz*dz),0,1);position.set(p[0]+dx*t,0,p[1]+dz*t);position.y=terrain(position.x,position.z)+1.75}setLocation(closest.i);syncMode(mode)});
function movement(dt){let forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0),side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);let speed=Number($('#speed').value)*(mode==='fly'?9:1.55);if(keys.has('ShiftLeft'))speed*=2;let mag=Math.hypot(forward,side)||1;let x=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed*dt/mag,z=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed*dt/mag;if(mode==='fly'){position.x=clamp(position.x+x,-1200,1200);position.z=clamp(position.z+z,-1200,1400);let v=(keys.has('KeyE')||keys.has('Space')?1:0)-(keys.has('KeyQ')?1:0);position.y=clamp(position.y+v*speed*dt,terrain(position.x,position.z)+4,400)}else{if(isWalkable(position.x+x,position.z+z)){position.x+=x;position.z+=z}else{if(isWalkable(position.x+x,position.z))position.x+=x;if(isWalkable(position.x,position.z+z))position.z+=z}let ty=terrain(position.x,position.z)+(wallWalk?7.65:1.75);position.y+=(ty-position.y)*Math.min(1,dt*9)}
if((forward||side)&&performance.now()-selectedTime>1800){let near=landmarks.map((L,i)=>({i,d:Math.hypot(position.x-L.p[0],position.z-L.p[1])})).sort((a,b)=>a.d-b.d)[0];if(near.d<45&&near.i!==active)setLocation(near.i)}}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
let shadowReady=false;jump(0);if(software){$('#modeLabel').title='Software 3D rendering (WebGL unavailable; use a WebGL-capable browser for best graphics).';}let last=performance.now(),lastMap=0;
function animate(now){requestAnimationFrame(animate);let dt=Math.min(.15,(now-last)/1000);last=now;if(walkRoute)updateFocusWalk(dt);else if(tour)updateTour(dt);else movement(dt);camera.position.copy(position);camera.rotation.set(pitch,yaw,0,'YXZ');sky.position.copy(camera.position);if(!software){let sx=Math.round(position.x/12)*12,sz=Math.round(position.z/12)*12;if(sun.target.position.x!==sx||sun.target.position.z!==sz||!shadowReady){shadowReady=true;let sy=terrain(sx,sz);sun.target.position.set(sx,sy,sz);sun.position.set(sx-92,sy+150,sz-105);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}}renderer.render(scene,camera);if(now-lastMap>100){drawMap();lastMap=now}}
requestAnimationFrame(animate);
setTimeout(()=>{$('#loading').style.opacity='0';setTimeout(()=>$('#loading').remove(),550)},350);
