import * as SC from './scenes.js?v=51b29d15';
const passageGrid={"149,409": [-0.4724999964237213, -0.5768677210216182], "149,410": [-0.38499999046325684, -0.7065148722986305], "149,411": [-0.30000001192092896, -0.8361620235756423], "149,412": [-0.2224999964237213, -0.965809174852654], "149,413": [-0.41749998927116394, -1.0954563261296657], "149,414": [-0.9574999809265137, -1.2166855186722076], "150,408": [-0.0925000011920929, -0.4241500000000087], "150,409": [0.5774999856948853, -0.5518677210216183], "150,410": [1.1050000190734863, -0.6815148722986305], "150,411": [1.3975000381469727, -0.8111620235756423], "150,412": [1.690000057220459, -0.9408091748526541], "150,413": [1.034999966621399, -1.0704563261296656], "150,414": [-0.45750001072883606, -1.1916855186722077], "151,407": [-0.22499999403953552, -0.27569464285715306], "151,408": [0.4950000047683716, -0.39915000000000866], "151,409": [2.122499942779541, -0.5268677210216183]};
import * as THREE from './vendor/three.module.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), V=(x,y,z)=>new THREE.Vector3(x,y,z);
const root='geodata/', stage=$('#scene'), camera=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.14,3400);camera.rotation.order='YXZ';
const scene=new THREE.Scene();scene.background=new THREE.Color(0xaacde0);scene.fog=new THREE.FogExp2(0xb6ccd0,.00075);
let renderer,canvas,ctx,software=false;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0xaacde0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;canvas=renderer.domElement}catch(e){software=true;canvas=document.createElement('canvas');ctx=canvas.getContext('2d',{alpha:false});}
canvas.setAttribute('aria-label','Real-coordinate 3D town model');stage.append(canvas);
scene.add(new THREE.HemisphereLight(0xe6f2ff,0x837763,2.0));const sun=new THREE.DirectionalLight(0xffe6bf,2.1);sun.position.set(-138,300,177);scene.add(sun);
let data,DEM,occ,maskPixels=null,aerialImage=null,ready=false,dirty=true,mode='fly',position=V(0,0,0),yaw=0,pitch=-.45,roll=0,active=-1,routeState=null,mapZoomed=false,drag=null,keys=new Set(),lastMap=0,lastDraw=0,markers=[],routeIndex=0,routeReversed=false;
let surfaceLayer='photos',registration=null,photoData=null,photoPromise=null,scanPromise=null,scan15Promise=null,scan18Promise=null,photoMeshes=[],registeredMeshes=[],registered15Meshes=[],registered18Meshes=[],surveyOnlyMeshes=[],guideManifest=null,guideKey=null,guideMeshes=new Map(),guideLoading=new Map(),guideReady=new Set(),guideWeights=new Map(),guideTarget=null,guideStrength=0,roderCameras={},lastGuide=0,corridorData=null,reliefData=null,streetShadow=null,plonShadow=null;
let marketMaskPixels=null;
const marketRect=new THREE.Vector4(860/1600,1016/1800,46/1600,70/1800);
const shadowRect=new THREE.Vector4(895/1600,995/1800,335/1600,80/1800);
const plonShadowRect=new THREE.Vector4(925/1600,662/1800,80/1600,133/1800);
const roadAtlasMaterials=[],roadPhotoEnabled={value:0},roadAtlasTextures=[{value:null},{value:null},{value:null}],roadAtlasRects=[{value:new THREE.Vector4(0,0,1,1)},{value:new THREE.Vector4(0,0,1,1)},{value:new THREE.Vector4(0,0,1,1)}];
const softObjects=[],materialMap=new Map(),tl=new THREE.TextureLoader();
const map=$('#map'),mc=map.getContext('2d'),profile=$('#profile'),pc=profile.getContext('2d');
let bounds=[-800,800,-700,1100],width=1600,height=1800;
const softPattern=new Map(),softColor=new Map();
const asset=n=>'assets/'+n+'.jpg';
const get=async f=>{let r=await fetch(root+f+new URL(import.meta.url).search);if(!r.ok)throw Error(f+': '+r.status);return r};
function resize(){let w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();if(renderer)renderer.setSize(w,h);else {canvas.width=Math.min(w,1080);canvas.height=Math.round(canvas.width*h/w)}dirty=true}
window.addEventListener('resize',resize);resize();
function elevation(x,z){if(!DEM)return 420;let u=clamp(x-bounds[0]-.5,0,width-1.001),v=clamp(z-bounds[2]-.5,0,height-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=j*width+i;return 300+((1-b)*((1-a)*DEM[p]+a*DEM[p+1])+b*((1-a)*DEM[p+width]+a*DEM[p+width+1]))/100}
// Local passage floor from the validated Blender grid, in survey coordinates.
function terrain(x,z){
 if(x<148||x>152||z<406||z>415||!DEM)return elevation(x,z)-data.origin[2];
 const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
 const point=(a,b)=>passageGrid[a+','+b]?.[1]??(elevation(a,b)-data.origin[2]);
 if(![[i,j],[i+1,j],[i+1,j+1],[i,j+1]].some(([a,b])=>passageGrid[a+','+b]))return elevation(x,z)-data.origin[2];
 return point(i,j)*(1-Math.max(u,v))+point(i+1,j+1)*Math.min(u,v)+point(i+1,j)*Math.max(0,u-v)+point(i,j+1)*Math.max(0,v-u);
}

let wallTiles=new Map(),wallStamp='';
// which wall triangles of a mesh reach into which 16 m square (with a metre's margin): sorted once per mesh
const wallIndex=new WeakMap();
function nearTriangles(g,tx,tz){let m=wallIndex.get(g);if(!m){m=new Map();const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
  for(let i=0;i+2<n;i+=3){const j=ix?ix.getX(i):i,k=ix?ix.getX(i+1):i+1,l=ix?ix.getX(i+2):i+2;
   const ax=p.getX(j),ay=p.getY(j),az=p.getZ(j),bx=p.getX(k),by=p.getY(k),bz=p.getZ(k),cx=p.getX(l),cy=p.getY(l),cz=p.getZ(l);
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz);if(L<1e-6||Math.abs(ny)>.6*L)continue;
   const x1=Math.floor((Math.max(ax,bx,cx)+1)/16),z1=Math.floor((Math.max(az,bz,cz)+1)/16);
   for(let X=Math.ceil((Math.min(ax,bx,cx)-17)/16);X<=x1;X++)for(let Z=Math.ceil((Math.min(az,bz,cz)-17)/16);Z<=z1;Z++){const key=X+','+Z;let a=m.get(key);if(!a)m.set(key,a=[]);a.push(i)}}
  wallIndex.set(g,m)}
 return m.get(tx+','+tz)||[]}
// sorted ahead of need, a few milliseconds at a time
function sortWalls(){const t=performance.now();if(ready){for(const o of scene.children){if(!o.isMesh||o.userData.ground||o.userData.soft||o.material.transparent||!o.geometry.attributes.position||wallIndex.has(o.geometry))continue;
   nearTriangles(o.geometry,0,0);if(performance.now()-t>6)return setTimeout(sortWalls,40)}return setTimeout(sortWalls,5000)}
 setTimeout(sortWalls,1000)}
setTimeout(sortWalls,3000);
function wallTile(tx,tz){const key=tx+','+tz;let cells=wallTiles.get(key);if(cells)return cells;cells=new Map();const x0=tx*16-1,x1=tx*16+17,z0=tz*16-1,z1=tz*16+17,seen=new Set();
 const floor=(x,z,nx,nz)=>Math.min(terrain(x,z),terrain(x+nx,z+nz),terrain(x-nx,z-nz));
 for(const o of scene.children){if(!o.isMesh||!o.visible||o.userData.ground||o.userData.soft||o.material.transparent||/patch\/step-|garden\/(tree|step|grass|gravel)/.test(o.material.map?.image?.src||''))continue;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox;if(bb.max.x<x0||bb.min.x>x1||bb.max.z<z0||bb.min.z>z1)continue;
  const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
  for(const i of nearTriangles(g,tx,tz)){const t=[0,1,2].map(k=>{const j=ix?ix.getX(i+k):i+k;return[p.getX(j),p.getY(j),p.getZ(j)]});const[a,b,c]=t;
   if(Math.max(a[0],b[0],c[0])<x0||Math.min(a[0],b[0],c[0])>x1||Math.max(a[2],b[2],c[2])<z0||Math.min(a[2],b[2],c[2])>z1)continue;
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz);if(L<1e-6||Math.abs(ny)>.6*L)continue;
   const h=Math.hypot(nx,nz),sx=nx/h*1.2,sz=nz/h*1.2,base=t.map(q=>floor(q[0],q[2],sx,sz));
   for(const lift of [.7,1.1,1.5]){const cut=[];for(let k=0;k<3;k++){const q=t[k],r=t[(k+1)%3],d=q[1]-base[k]-lift,e=r[1]-base[(k+1)%3]-lift;if((d>0)!==(e>0)){const w=d/(d-e);cut.push(q[0]+(r[0]-q[0])*w,q[2]+(r[2]-q[2])*w)}}
    if(cut.length!==4)continue;const [ax,az,bx,bz]=cut,id=cut.map(v=>Math.round(v*5)).join();if(seen.has(id))continue;seen.add(id);
    for(let i2=Math.floor((Math.min(ax,bx)-.3)/2);i2<=Math.floor((Math.max(ax,bx)+.3)/2);i2++)for(let j2=Math.floor((Math.min(az,bz)-.3)/2);j2<=Math.floor((Math.max(az,bz)+.3)/2);j2++){const c2=i2+','+j2;let l=cells.get(c2);if(!l)cells.set(c2,l=[]);l.push(cut)}}}}
 wallTiles.set(key,cells);return cells}
let stampAt=0,stampLayer='';
function wallDistance(x,z){const now=performance.now();if(now-stampAt>250||surfaceLayer!==stampLayer){stampAt=now;stampLayer=surfaceLayer;let count=0;for(const o of scene.children)if(o.isMesh&&!o.userData.ground)count++;const stamp=count+surfaceLayer;if(stamp!==wallStamp){wallStamp=stamp;wallTiles.clear()}}
 let best=1;for(const [a,b,c,d] of wallTile(Math.floor(x/16),Math.floor(z/16)).get(Math.floor(x/2)+','+Math.floor(z/2))||[]){const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));best=Math.min(best,Math.hypot(x-a-u*t,z-b-v*t))}return best}
function solidHit(x,z){return wallDistance(x,z)<.25}
function occupied(x,z){if(SC.blocked(x,z))return true;if(solidHit(x,z))return true;/*spitalwall*/{const ax=189.75,az=603.75,dx=10.60,dz=46.70,k=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));if(Math.hypot(x-ax-k*dx,z-az-k*dz)<.6)return true}/*end spitalwall*//*wells*/if([[-48.8,78.7,2.6999999999999997],[293.5,49.1,2.3],[181.4,-31.7,2.3],[129.75,210.2,2.3],[-53.54,-147.19,1.9],[-55.5,-146.8,0.7],[-134.9,102.4,1.2],[-103.62,-285.2,1.2],[69.6,106.8,1.8],[86.6,-92.9,1.4000000000000001],[134.9,-6.0,1.4500000000000002]].some(w=>Math.hypot(x-w[0],z-w[1])<w[2]))return true;/*end wells*//*eich*/if((x>126.75&&x<130.1&&z>205.5&&z<213.79999999999998)||(x>123.9&&x<127.0&&z>212.6&&z<213.79999999999998)||(x>121&&x<127&&z>213.75&&z<214.45))return true;/*end eich*/if(Math.hypot(x-70.1,z-80.2)<3.6)return true;for(const poly of (data?.portalPassages||[])){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}if(inside)return false;}let i=Math.floor(x-bounds[0]),j=Math.floor(z-bounds[2]);if(i<0||j<0||i>=width||j>=height)return true;let k=j*width+i;return !!(occ[k>>3]&(1<<(k&7)))}
function gatePaving(x,z){if(!['photos','guide'].includes(surfaceLayer)||x<140||x>160||z<388||z>424)return false;return (photoData?.roadAtlases?.[0]?.materialExtensionPolygons||[]).some(p=>{let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside});}
function roadMask(x,z){if(!maskPixels)return 0;let i=clamp(Math.floor(x-bounds[0]),0,width-1),j=clamp(Math.floor(z-bounds[2]),0,height-1);return maskPixels[4*(j*width+i)]/255}
function marketPavingWeight(x,z){if(!marketMaskPixels||x<60||x>=106||z<14||z>=84)return 0;let {width:w,height:h,pixels:p}=marketMaskPixels;let i=clamp(Math.floor((x-60)/46*w),0,w-1),j=clamp(Math.floor((z-14)/70*h),0,h-1);return p[4*(j*w+i)]/255}
// WebP copies of the large JPGs, made by pack.py
const webpList=new Set(await fetch(root+'webp.json'+new URL(import.meta.url).search).then(r=>r.ok?r.json():[]).catch(()=>[]));
const smaller=url=>{const [path,query]=url.split('?');return webpList.has(path)?path.replace(/\.jpg$/,'.webp')+(query?'?'+query:''):url};
function loadTexture(url,repeat=false){url=/*retex*/({"scans/marktplatz-0/IMG_1931.jpg":"geodata/retexture/marktplatz-red-gable.jpg"})[url]||url;url=smaller(url);let t=tl.load(url,()=>{dirty=true;softPattern.clear();softColor.clear()});t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1;return t}
function material(name){if(materialMap.has(name))return materialMap.get(name);let tex,mat;
 if(name==='aerial'){tex=loadTexture(root+'aerial.jpg');mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});}
 else if(name==='ground'){let aerial=material('aerial').map;mat=new THREE.MeshBasicMaterial({map:aerial,side:THREE.DoubleSide,userData:{snowGround:true}});
  if(renderer){const shadow=tl.load(root+'corridor/street-shadow.png',()=>{dirty=true});shadow.colorSpace=THREE.NoColorSpace;const pshadow=tl.load(root+'plonlein-v18/street-shadow.png',()=>{dirty=true});pshadow.colorSpace=THREE.NoColorSpace;const m=tl.load(root+'roadmask.png');m.wrapS=m.wrapT=THREE.ClampToEdgeWrapping;const cob=loadTexture(asset('cobbles-plon-hd'),true),haf=loadTexture(root+'corridor/hafengasse-paving.jpg',true),roed=loadTexture(root+'corridor/roedergasse-paving.jpg',true),market=loadTexture(root+'corridor/market-paving.jpg',true),marketMask=loadTexture(root+'corridor/market-paving-mask.png');marketMask.colorSpace=THREE.NoColorSpace;const gateMask=loadTexture(root+'plonlein-v20/gate-paving-mask.png');const bankMask=loadTexture(root+'bank/mask.png');bankMask.colorSpace=THREE.NoColorSpace;const bankGrass=loadTexture(root+'bank/grass.jpg',true);const hgMask=loadTexture(root+'herrngasse/paving-mask.png');hgMask.colorSpace=THREE.NoColorSpace;gateMask.colorSpace=THREE.NoColorSpace;mat.onBeforeCompile=s=>{s.uniforms.roadMask={value:m};s.uniforms.gateMask={value:gateMask};s.uniforms.streetShadow={value:shadow};s.uniforms.shadowRect={value:shadowRect};s.uniforms.plonShadow={value:pshadow};s.uniforms.plonShadowRect={value:plonShadowRect};s.uniforms.cobbleTex={value:cob};s.uniforms.marketPaving={value:market};s.uniforms.marketMask={value:marketMask};s.uniforms.marketRect={value:marketRect};
    s.uniforms.photoRoadEnabled=roadPhotoEnabled;s.uniforms.photoRoad0=roadAtlasTextures[0];s.uniforms.photoRoad1=roadAtlasTextures[1];s.uniforms.corridorMask=roadAtlasTextures[2];s.uniforms.corridorRect=roadAtlasRects[2];s.uniforms.hafPaving={value:haf};s.uniforms.bankMask={value:bankMask};s.uniforms.bankGrass={value:bankGrass};s.uniforms.bankRect={value:new THREE.Vector4(0.58125,0.35555555555555557,0.028125,0.04)};s.uniforms.hgMask={value:hgMask};s.uniforms.hgRect={value:new THREE.Vector4(0.35625,0.5416666666666666,0.26875,0.2538888888888889)};s.uniforms.roedPaving={value:roed};s.uniforms.photoRect0=roadAtlasRects[0];s.uniforms.photoRect1=roadAtlasRects[1];
    s.fragmentShader='uniform sampler2D gateMask; uniform sampler2D streetShadow; uniform vec4 shadowRect; uniform sampler2D plonShadow; uniform vec4 plonShadowRect; uniform sampler2D roadMask; uniform sampler2D cobbleTex; uniform sampler2D photoRoad0; uniform sampler2D photoRoad1; uniform vec4 photoRect0; uniform vec4 photoRect1; uniform float photoRoadEnabled; uniform sampler2D corridorMask; uniform vec4 corridorRect; uniform sampler2D hafPaving; uniform sampler2D roedPaving; uniform sampler2D marketPaving; uniform sampler2D marketMask; uniform vec4 marketRect; uniform sampler2D bankMask; uniform sampler2D bankGrass; uniform vec4 bankRect; uniform sampler2D hgMask; uniform vec4 hgRect;\n'+s.fragmentShader;
    // ground grain (ground_detail.py)
    s.fragmentShader=s.fragmentShader.replace('void main() {','float grainHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(grainHash(i),grainHash(i+vec2(1.,0.)),f.x),mix(grainHash(i+vec2(0.,1.)),grainHash(i+1.),f.x),f.y);}\nvoid main() {');
    s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','{vec2 gp=mod(vMapUv*vec2(1600.,1800.),256.);float gn=(grain(gp*9.)-.5)*(1.-smoothstep(.03,.12,length(fwidth(gp))))+(grain(gp*2.3)-.5)*.6*(1.-smoothstep(.12,.45,length(fwidth(gp))));gl_FragColor.rgb*=1.+gn*.55*(1.-clamp(street,0.,1.));}\n#include <tonemapping_fragment>');
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float street=texture2D(roadMask,vMapUv).r;
      vec3 stones=texture2D(cobbleTex,vMapUv*vec2(400.0,450.0)).rgb*vec3(1.03,1.0,.93);
      float marketWeight=0.;
      vec2 muv=(vMapUv-marketRect.xy)/marketRect.zw;
      if(photoRoadEnabled>0.5 && all(greaterThanEqual(muv,vec2(0.))) && all(lessThanEqual(muv,vec2(1.)))) {
        marketWeight=texture2D(marketMask,muv).r;
        vec2 marketWorld=vMapUv*vec2(1600.0,1800.0)/1.8;
        stones=mix(stones,texture2D(marketPaving,marketWorld.yx).rgb,marketWeight);
        street=max(street,marketWeight);
      }
      float gateWeight=0.;vec2 puv0=(vMapUv-photoRect0.xy)/photoRect0.zw;
      vec2 puv1=(vMapUv-photoRect1.xy)/photoRect1.zw;
      if(photoRoadEnabled>0.5 && all(greaterThanEqual(puv0,vec2(0.))) && all(lessThanEqual(puv0,vec2(1.)))) {vec4 ph=texture2D(photoRoad0,puv0);stones=mix(stones,ph.rgb,ph.a);gateWeight=texture2D(gateMask,puv0).r;street=max(street,gateWeight);}
      if(photoRoadEnabled>0.5 && all(greaterThanEqual(puv1,vec2(0.))) && all(lessThanEqual(puv1,vec2(1.)))) {vec4 ph=texture2D(photoRoad1,puv1);stones=mix(stones,ph.rgb,ph.a);}
      float photoWeight=max(marketWeight,gateWeight);
      vec2 cuv=(vMapUv-corridorRect.xy)/corridorRect.zw;
      if(photoRoadEnabled>0.5 && all(greaterThanEqual(cuv,vec2(0.))) && all(lessThanEqual(cuv,vec2(1.)))) {
        vec4 mask=texture2D(corridorMask,cuv);
        vec2 world=vMapUv*vec2(1600.0,1800.0)/5.3;
        vec3 paving=mix(texture2D(hafPaving,world).rgb,texture2D(roedPaving,world).rgb,mask.g);
        vec3 shoulder=texture2D(hafPaving,world*1.56).rgb*.86+vec3(.11,.10,.09);
        paving=mix(paving,shoulder,mask.r)*mask.b*1.15;
        stones=mix(stones,paving,mask.a);street=max(street,mask.a);photoWeight=max(photoWeight,mask.a);
      }
      vec2 huv=(vMapUv-hgRect.xy)/hgRect.zw;if(all(greaterThanEqual(huv,vec2(0.)))&&all(lessThanEqual(huv,vec2(1.)))){float ha=texture2D(hgMask,huv).r;stones=mix(stones,texture2D(hafPaving,vMapUv*vec2(1600.0,1800.0)/5.3).rgb*.9,ha);street=max(street,ha);photoWeight=max(photoWeight,ha);}
      float bankW=0.;vec2 buv=(vMapUv-bankRect.xy)/bankRect.zw;if(all(greaterThanEqual(buv,vec2(0.)))&&all(lessThanEqual(buv,vec2(1.)))){bankW=texture2D(bankMask,buv).r;stones=mix(stones,texture2D(bankGrass,vMapUv*vec2(1600.0,1800.0)/3.0).rgb,bankW);street=max(street,bankW);photoWeight=max(photoWeight,bankW);}
      vec3 roadColor=mix(stones*(0.95+0.10*dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),stones,photoWeight);
      diffuseColor.rgb=mix(diffuseColor.rgb,roadColor,max(street*.97,photoWeight*.98));
      { // grass banks: bankgrass.py
        float g_=texture2D(roadMask,vMapUv).b*(1.0-marketWeight)*(1.0-gateWeight);
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(bankGrass,vMapUv*vec2(1600.0,1800.0)/3.0).rgb,g_);
      }
      { // pavements: pavements.py
        float sd=(texture2D(roadMask,vMapUv).g-.5)*1.6, aa=max(fwidth(sd),.01);
        float open_=(1.0-marketWeight)*(1.0-gateWeight)*(1.0-bankW);
        vec2 wp=vMapUv*vec2(1600.0,1800.0);
        vec2 cell=vec2(wp.x/.62+mod(floor(wp.y/.46),2.0)*.5,wp.y/.46), fc=fract(cell);
        float near_=clamp(1.0-fwidth(wp.x)*14.0,0.0,1.0);
        float tone=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453), grain=fract(sin(dot(floor(wp*45.0),vec2(39.34,11.13)))*24634.63);
        float joint=1.0-step(.035,fc.x)*step(.05,fc.y);
        vec3 flag=vec3(.262,.226,.190)*(1.0+near_*((tone-.5)*.26+(grain-.5)*.2))*(1.0-.34*joint*near_);
        vec2 kx=vec2(.5/1600.0,0.0), ky=vec2(0.0,.5/1800.0); // kerb of true width: pavements.py
        float slope=1.6*length(vec2(texture2D(roadMask,vMapUv+kx).g-texture2D(roadMask,vMapUv-kx).g,texture2D(roadMask,vMapUv+ky).g-texture2D(roadMask,vMapUv-ky).g));
        float md=sd/clamp(slope,.2,1.0), ma=max(fwidth(md),.01);
        float pave=smoothstep(-aa,aa,sd)*open_, kerb=(1.0-smoothstep(.08,.08+ma,abs(md)))*open_;
        diffuseColor.rgb=mix(diffuseColor.rgb,flag,pave);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.34,.30)*(1.0+near_*(grain-.5)*.14),kerb);
        street=max(street,pave);
      }
      vec2 suv=(vMapUv-shadowRect.xy)/shadowRect.zw;
      if(photoRoadEnabled>0.5 && all(greaterThanEqual(suv,vec2(0.))) && all(lessThanEqual(suv,vec2(1.)))) {
        float shade=texture2D(streetShadow,suv).r*street;
        diffuseColor.rgb*=vec3(1.-shade*.96,1.-shade*.90,1.-shade*.80);
      }
      vec2 psuv=(vMapUv-plonShadowRect.xy)/plonShadowRect.zw;
      if(photoRoadEnabled>0.5 && all(greaterThanEqual(psuv,vec2(0.))) && all(lessThanEqual(psuv,vec2(1.)))) {
        float shade=texture2D(plonShadow,psuv).r*max(street,.55);
        diffuseColor.rgb*=vec3(1.-shade*.95,1.-shade*.91,1.-shade*.82);
      }
    `);};mat.customProgramCacheKey=()=> 'survey terrain road mask v20 gate paving'}
 }
 else if(name.startsWith('detail-')){let color=({'detail-copper':0x555c55,'detail-dark':0x3f403d,'detail-bronze':0x77664c,'detail-roof':0x8b5845})[name]||0x696763;mat=new THREE.MeshStandardMaterial({color,roughness:.85,side:THREE.DoubleSide});}
 else if(name==='plaster'){mat=new THREE.MeshStandardMaterial({color:0xe1dfd3,roughness:1,side:THREE.DoubleSide});}
 else if(name.startsWith('town-roof')){tex=loadTexture(root+'roofs/'+name+'.webp',true);mat=new THREE.MeshStandardMaterial({map:tex,roughness:.98,side:THREE.DoubleSide});}
 else if(name.startsWith('plon-roof-')){tex=loadTexture(root+(name==='plon-roof-green'?'plonlein-v19/':'plonlein-v18/')+name.slice(5)+'.webp',true);mat=new THREE.MeshStandardMaterial({map:tex,roughness:.98,side:THREE.DoubleSide});}
 else if(name.startsWith('corridor-wall')||name.startsWith('corridor-roof')||name.startsWith('corridor-pave')){
  let file=name.startsWith('corridor-wall')?'approx-wall'+name.slice(13):name.startsWith('corridor-roof')?'roof-tile'+name.slice(13):name.endsWith('market')?'market-paving':name.endsWith('east')?'roedergasse-paving':'hafengasse-paving';
  tex=loadTexture(root+'corridor/'+file+'.jpg',true);mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false});
 }
 else if(name.startsWith('wall')){let t=genericTexture(+name.slice(4));mat=new THREE.MeshStandardMaterial({map:t,roughness:1,side:THREE.DoubleSide});}
 else {tex=loadTexture(asset(name),['stone','tiles','cobbles-plon-hd','rathaus-arcade-bay'].includes(name));mat=new THREE.MeshStandardMaterial({map:tex,roughness:.94,side:THREE.DoubleSide,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.06});}
 mat.userData.label=name;materialMap.set(name,mat);return mat}
function genericTexture(i){
 let c=document.createElement('canvas');c.width=512;c.height=400;let x=c.getContext('2d');let colors=['#d6cbb6','#d0b99d','#e4d7bf','#cfb9a0','#c7c8b9','#e2c9ab','#c9b7a8','#c0bfba','#d5bf9c'];let seed=(i+3)*31247;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 x.fillStyle=colors[i%9];x.fillRect(0,0,512,400);
 for(let j=0;j<38000;j++){x.fillStyle=rand()>.5?'rgba(255,255,244,.027)':'rgba(64,46,25,.04)';x.fillRect(rand()*512,rand()*400,1+rand()*4,1+rand()*4)}
 x.fillStyle='rgba(90,68,48,.14)';x.fillRect(0,391,512,9);x.fillStyle='rgba(255,255,240,.13)';x.fillRect(0,0,512,3);
 // Traditional plaster and half-timbered patterns are illustrative, not individual surveyed façades.
 if(i===2||i===5){x.fillStyle=i===2?'#5b4b40':'#69503d';x.fillRect(0,0,512,16);x.fillRect(0,385,512,15);for(let a of [0,250,500])x.fillRect(a,0,13,400);x.strokeStyle=x.fillStyle;x.lineWidth=12;for(let a of [5,250]){x.beginPath();x.moveTo(a,387);x.lineTo(a+116,312);x.lineTo(a+246,387);x.stroke()}}
 for(let j of [128,384]){let a=j-43,y=53,w=86,h=222;
  x.fillStyle='rgba(76,57,41,.3)';x.fillRect(a-13,y-10,w+28,h+25);
  x.fillStyle=i===4?'#b4aca0':'#dcd3bd';x.fillRect(a-7,y-7,w+14,h+14);
  x.fillStyle='#332e28';x.fillRect(a,y,w,h);
  let g=x.createLinearGradient(a,y,a+w,y+h);g.addColorStop(0,'#526c7a');g.addColorStop(.37,'#2c3c47');g.addColorStop(1,'#435258');x.fillStyle=g;x.fillRect(a+5,y+5,w-10,h-10);
  x.fillStyle='#c5bea9';x.fillRect(a+w/2-3,y+5,6,h-10);x.fillRect(a+4,y+h*.48,w-8,5);x.fillRect(a+4,y+h*.77,w-8,4);
  x.fillStyle='#9f9580';x.fillRect(a-12,y+h+5,w+24,8);x.fillStyle='#e7dfc9';x.fillRect(a-12,y+h+4,w+24,3);
  if(i%3===1){x.fillStyle=i===1?'#526351':'#795c44';x.fillRect(a-36,y+3,24,h);x.fillRect(a+w+12,y+3,24,h);x.strokeStyle='#3f4034';x.lineWidth=2;for(let yy=y+10;yy<y+h;yy+=14){x.beginPath();x.moveTo(a-34,yy);x.lineTo(a-14,yy);x.moveTo(a+w+14,yy);x.lineTo(a+w+34,yy);x.stroke()}}
 }
 let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer?Math.min(renderer.capabilities.getMaxAnisotropy(),8):1;return t;
}
function newBatch(){return {positions:[],uv:[]}}
function addTri(b,a,bb,c,ua,ub,uc){b.positions.push(...a,...bb,...c);b.uv.push(...ua,...ub,...uc)}
function addPolygon(batch,flat,uv){
 let n=flat.length/3;if(n<3)return;let p=[];for(let i=0;i<n;i++)p.push(V(flat[3*i],flat[3*i+1],flat[3*i+2]));
 let normal=V(0,0,0);for(let i=0;i<n;i++)normal.add(p[i].clone().cross(p[(i+1)%n]));let a=[Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)],drop=a.indexOf(Math.max(...a));
 let pts=p.map(v=>drop===0?new THREE.Vector2(v.y,v.z):drop===1?new THREE.Vector2(v.x,v.z):new THREE.Vector2(v.x,v.y)),indices=THREE.ShapeUtils.triangulateShape(pts,[]);
 for(let tri of indices){let [i,j,k]=tri;if(k>=n||j>=n||i>=n)continue;let pa=p[i],pb=p[j],pc=p[k];if(pb.clone().sub(pa).cross(pc.clone().sub(pa)).lengthSq()<1e-9)continue;addTri(batch,pa.toArray(),pb.toArray(),pc.toArray(),uv.slice(i*2,i*2+2),uv.slice(j*2,j*2+2),uv.slice(k*2,k*2+2))}
}
function finalize(b,m,ground=false,layer='survey',key=null){if(!b.positions.length)return;
 let p=new Float32Array(b.positions),u=new Float32Array(b.uv);
 if(!software){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.computeVertexNormals();g.computeBoundingSphere();let mesh=new THREE.Mesh(g,m);mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);mesh.userData.ground=ground;if(layer==='photo-replacement'||layer==='photos'||layer==='fixed'){photoMeshes.push(mesh);if(layer==='fixed')mesh.renderOrder=1;mesh.visible=surfaceLayer==='photos'||surfaceLayer==='guide'}else if(layer==='survey-only'){surveyOnlyMeshes.push(mesh);mesh.visible=!['photos','guide'].includes(surfaceLayer)}else if(layer==='scan'){registeredMeshes.push(mesh);mesh.visible=surfaceLayer==='scan'}else if(layer==='scan15'){registered15Meshes.push(mesh);mesh.visible=surfaceLayer==='scan15'}else if(layer==='scan18'){registered18Meshes.push(mesh);mesh.visible=surfaceLayer==='scan18'}else if(layer==='guide'){guideMeshes.set(key,mesh);mesh.visible=false}}
 else if(!ground||layer!=='survey'){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<p.length;j+=3)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[j+k]);max[k]=Math.max(max[k],p[j+k])}let c=min.map((v,i)=>(v+max[i])/2),radius=Math.hypot(...max.map((v,i)=>(v-min[i])/2));m.userData.label??='';softObjects.push({p,u,m,c,radius,layer,key})}
}

const sharedMaterials=new Map();
function imageMaterial(url,label,repeat=false){
 const key=url+'|'+label+'|'+repeat;if(sharedMaterials.has(key))return sharedMaterials.get(key);
 let t=loadTexture(url),m=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 m.userData.label=label;sharedMaterials.set(key,m);return m
}
// ---- packed wall pictures (made by V24/edits/pack.py) ----
// One sheet per 64 m area replaces thousands of single pictures. Quarter-size sheets for the whole town load
// first; full-size ones are fetched near the viewer and dropped again when far, so close-up views are unchanged.
const sheets=[],merged=new WeakSet();let streamBusy=0,lastStream=0;
const NEAR=70,FAR=120;
async function loadPacked(){
  const m=await get('packed.json').then(r=>r.json()).catch(()=>null);if(!m)return new Set();
  const base=root+'packed/',jobs=m.areas.map(a=>async()=>{
    const tag='?v='+a.v,r=await fetch(base+a.bin+tag);if(!r.ok)throw Error(a.bin);const buf=await r.arrayBuffer();
    const made=a.sheets.map(([full,low])=>{
      const mat=new THREE.MeshBasicMaterial({map:loadTexture(base+(software?full:low)+tag),side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,alphaTest:.015});
      mat.userData.label='photomap';const sheet={mat,low:mat.map,full:null,url:base+full+tag,box:a.box,busy:false,mats:[mat],shades:new Map()};sheets.push(sheet);return sheet});
    for(const [n,shade,offset,count] of a.draws){
      const q=new Uint16Array(buf,offset,count*5),p=new Float32Array(count*3),uv=new Float32Array(count*2),sheet=made[n];
      for(let i=0;i<count;i++){for(let k=0;k<3;k++)p[i*3+k]=a.origin[k]+q[i*5+k]*a.step;uv[i*2]=q[i*5+3]/65535;uv[i*2+1]=q[i*5+4]/65535}
      let mat=sheet.mat;
      if(shade!==1){mat=sheet.mat.clone();mat.userData={label:shade<.8?'photo-reveal':'photo-sill'};mat.color.setScalar(shade);mat.polygonOffset=false;sheet.mats.push(mat)}
      finalize({positions:p,uv},mat,false,'photo-replacement');if(a.soft&&!software)scene.children.at(-1).userData.soft=true;
    }
    dirty=true;
  });
  let next=0;await Promise.all(Array.from({length:12},async()=>{while(next<jobs.length)await jobs[next++]()}));
  return new Set(m.covers);
}
function setSheet(o,t){for(const mat of o.mats)mat.map=t;dirty=true}
function streamSheets(){
  if(software||!['photos','guide'].includes(surfaceLayer))return;
  const zoom=Math.tan(camera.fov*Math.PI/360)/Math.tan(28*Math.PI/180),dy=Math.max(0,position.y-terrain(position.x,position.z)-25);
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),wanted=[];
  for(const o of sheets){
    const [x0,z0,x1,z1]=o.box,dx=Math.max(x0-position.x,0,position.x-x1),dz=Math.max(z0-position.z,0,position.z-z1),d=Math.hypot(dx,dz,dy)*zoom;
    if(d>FAR){if(o.full){setSheet(o,o.low);o.full.dispose();o.full.image.close();o.full=null}continue}
    if(d<NEAR&&!o.full&&!o.busy){const behind=((x0+x1)/2-position.x)*fx+((z0+z1)/2-position.z)*fz<-30;wanted.push([d+(behind?60:0),o])}
  }
  wanted.sort((a,b)=>a[0]-b[0]);
  for(const [,o] of wanted){
    if(streamBusy>=4)break;streamBusy++;o.busy=true;
    bitmapLoad(o.url).then(im=>{const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=o.low.anisotropy;t.needsUpdate=true;return sheetTurn=sheetTurn.then(nextFrame).then(()=>{renderer.initTexture(t);o.full=t;setSheet(o,t)}).catch(e=>console.warn(e))})
      .catch(e=>console.warn('Sheet unavailable',o.url,e)).finally(()=>{o.busy=false;streamBusy--;lastStream=0});
  }
}
// ---- fewer draw calls: join static meshes that share a material within one block of the town ----
function mergeStatic(){
  if(software)return;
  const lists=[photoMeshes,surveyOnlyMeshes],skip=new Set([...registeredMeshes,...registered15Meshes,...registered18Meshes,...guideMeshes.values()]),groups=new Map();
  for(const o of scene.children){
    if(!o.isMesh||o.isInstancedMesh||o.material.transparent||merged.has(o)||skip.has(o))continue;
    const g=o.geometry;g.computeBoundingBox();const c=g.boundingBox.getCenter(new THREE.Vector3()),cell=o.userData.ground?200:128,list=lists.findIndex(l=>l.includes(o));
    const key=[o.material.uuid,!!o.userData.ground,o.renderOrder,list,!!o.userData.soft,Math.floor(c.x/cell),Math.floor(c.z/cell)].join();
    let k=groups.get(key);if(!k)groups.set(key,k={list,items:[]});k.items.push(o);
  }
  for(const {list,items} of groups.values()){
    if(items.length<2){merged.add(items[0]);continue}
    const g=new THREE.BufferGeometry();
    for(const [name,size] of [['position',3],['uv',2],['normal',3]]){
      const a=new Float32Array(items.reduce((s,o)=>s+o.geometry.attributes[name].array.length,0));let at=0;
      for(const o of items){a.set(o.geometry.attributes[name].array,at);at+=o.geometry.attributes[name].array.length}
      g.setAttribute(name,new THREE.BufferAttribute(a,size));
    }
    g.computeBoundingSphere();const first=items[0],mesh=new THREE.Mesh(g,first.material);mesh.renderOrder=first.renderOrder;mesh.visible=first.visible;Object.assign(mesh.userData,first.userData);
    const gone=new Set(items);
    for(const o of items){scene.remove(o);o.geometry.dispose()}
    if(list>=0){const l=lists[list];for(let i=l.length-1;i>=0;i--)if(gone.has(l[i]))l.splice(i,1);l.push(mesh)}
    scene.add(mesh);merged.add(mesh);
  }
  dirty=true;
}
function fromDifferences(tiles){
  const run=(a,n,scale)=>{for(let i=n;i<a.length;i++)a[i]+=a[i-n];for(let i=0;i<a.length;i++)a[i]/=scale};
  for(const tile of tiles)for(const s of tile.surfaces){run(s[1],3,100);run(s[2],2,1000)}
  return tiles;
}
async function surfaceData(file){ // the valley trees come as one upright rectangle each
  if(file!=='garden/tree-valley.bin')return (await get(file)).arrayBuffer();
  const m=await (await get('trees.json')).json(),q=new Uint16Array(await (await get(m.file)).arrayBuffer()),a=new Float32Array(q.length/8*30);
  for(let t=0,k=0;t<q.length;t+=8){
    const [x0,z0,x1,z1,y0,y1,u0,u1]=m.origin.map((o,i)=>o+q[t+i]*m.step[i]);
    const flat=Math.abs(y1-y0)<.02,c=[[x0,y0,z0,u0,0],[x1,y0,flat?z0:z1,u1,0],[x1,y1,z1,u1,1],[x0,y1,flat?z1:z0,u0,1]];
    for(const i of [0,1,2,0,2,3]){a.set(c[i],k);k+=5}
  }
  return a.buffer;
}
async function loadPhotoSurfaces(){
 if(photoPromise)return photoPromise;
 photoPromise=(async()=>{
  [registration,photoData,roderCameras]=await Promise.all([(await get('scan-registration-v19.json')).json(),(await get('photo-surfaces-v20.json')).json(),(await get('roder-cameras.json')).json()]);
  // Fixed photograph patches are stored on the surveyed building surfaces.
  const covered=await loadPacked();
  const fixed=[...await (await get('roder-surfaces.json')).json(),...(corridorData?.batches||[])].filter(b=>!covered.has(b.file));
  reliefData=await get('facade-relief.json').then(r=>r.json()).catch(()=>null);
  const reliefMap=new Map((reliefData?.batches||[]).map(r=>[r.oldFile,r]));
  const addFixed=async b=>{
   let direct=!!(b.replacement||b.sourceId),m=imageMaterial(root+b.texture,direct?'photomap':'guide',!!b.repeat),layer=b.replacement?'photo-replacement':'fixed';if(b.repeat){m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;}
   m.transparent=!direct;m.depthWrite=direct;m.alphaTest=.015;if(b.cutout){m.alphaTest=.45;}
   let relief=reliefMap.get(b.file);
   if(relief){
    const entries=[['surface','photomap',1],['reveal','photo-reveal',.72],['sill','photo-sill',.85]];
    const parts=await Promise.all(entries.map(async ([k,label,shade])=>{
     const f=relief[k],a=new Float32Array(await (await get(f.file)).arrayBuffer());return [unpackProjection(a,f.faces),label,shade];
    }));
    let p=parts[0][0].p,x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let j=0;j<p.length;j+=3){x0=Math.min(x0,p[j]);x1=Math.max(x1,p[j]);z0=Math.min(z0,p[j+2]);z1=Math.max(z1,p[j+2]);}
    const center=[(x0+x1)/2,(z0+z1)/2];
    if(software){let a=new Float32Array(await (await get(b.file)).arrayBuffer()),{p,uv}=unpackProjection(a,b.faces);finalize({positions:p,uv},m,false,layer,{kind:'relief-far',center});}
    for(const [{p,uv},label,shade] of parts){let sm=m.clone();sm.userData.label=label;sm.color.setScalar(shade);sm.polygonOffset=false;finalize({positions:p,uv},sm,false,layer,{kind:'relief-near',center});}
   }else{let a=new Float32Array(await surfaceData(b.file)),{p,uv}=unpackProjection(a,b.faces);finalize({positions:p,uv},m,false,layer);}
  };
  for(let i=0;i<fixed.length;i+=6){await Promise.all(fixed.slice(i,i+6).map(addFixed));dirty=true;}

  for(const b of (corridorData?.fallbacks||[])){let a=new Float32Array(await (await get(b.file)).arrayBuffer()),{p,uv}=unpackProjection(a,b.faces);finalize({positions:p,uv},material(b.material),false,'photo-replacement');}
  for(let [i,a] of (photoData.roadAtlases||[]).entries()){
   let [x0,x1,z0,z1]=a.bounds;
   roadAtlasRects[i].value.set((x0-bounds[0])/width,(bounds[3]-z1)/height,(x1-x0)/width,(z1-z0)/height);
   if(i>=roadAtlasTextures.length)continue;roadAtlasTextures[i].value=loadTexture(root+a.rgba);if(a.materialApproximation)roadAtlasTextures[i].value.colorSpace=THREE.NoColorSpace;
   let m=imageMaterial(root+a.rgb,'road-atlas');roadAtlasMaterials.push({bounds:a.bounds,mat:m});
  }
  for(let b of photoData.batches){
   if(b.ground)continue;
   if(b.cluster==='plonlein-0'&&b.view==='IMG_1985')continue;
   const m=imageMaterial('scans/'+b.cluster+'/'+b.view+'.jpg','photomap');
   finalize({positions:b.positions,uv:b.uv},m,false,'photos');
  }
  try{await loadRelief24()}catch(err){console.error('V24 relief',err)}
  mergeStatic();dirty=true;
 })();return photoPromise
}
async function loadGuide(){
 if(!guideManifest)guideManifest=await (await get('guided-v17.json')).json();return guideManifest
}
function unpackProjection(a,faces){
 if(a.length%15||a.length!==faces*15)throw Error('Invalid photo projection geometry');
 let p=new Float32Array(a.length/5*3),uv=new Float32Array(a.length/5*2);
 for(let j=0,k=0;j<a.length;j+=5,k++){p.set(a.subarray(j,j+3),k*3);uv.set(a.subarray(j+3,j+5),k*2)}
 return {p,uv}
}
async function loadGuideView(key){
 if(!key||guideLoading.has(key))return guideLoading.get(key);
 let m=guideManifest[key];if(!m)return;
 const promise=(async()=>{
  let [res,im]=await Promise.all([get(m.file),imageLoad(m.texture?root+m.texture:'scans/'+m.cluster+'/'+m.view+'.jpg')]);
  let {p,uv}=unpackProjection(new Float32Array(await res.arrayBuffer()),m.faces);
  let t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1;t.needsUpdate=true;
  const mat=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3,transparent:true,depthWrite:false,alphaTest:.008,opacity:0});
  mat.userData.label='guide';finalize({positions:p,uv},mat,false,'guide',key);
  guideReady.add(key);dirty=true
 })().catch(e=>{console.error(e);guideLoading.delete(key);if(surfaceLayer==='guide')$('#surfaceStatus').textContent='Photo viewpoint unavailable; mapped surfaces retained'});
 guideLoading.set(key,promise);return promise
}
function updateGuide(force=false){
 if(surfaceLayer!=='guide'||mode!=='walk'||!guideManifest){
  guideTarget=null;guideStrength=0;
  if(surfaceLayer==='guide'&&mode==='fly'&&guideManifest)$('#surfaceStatus').textContent='Select a place for photo-guided close-ups';return
 }
 let forward=[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],options=[];
 for(let [key,v] of Object.entries(guideManifest)){
  let d=Math.hypot(position.x-v.position[0],position.y-v.position[1],position.z-v.position[2]);
  let angle=Math.acos(clamp(forward.reduce((s,a,i)=>s+a*v.forward[i],0),-1,1));
  if(d<23&&angle<1.18)options.push({key,score:d+angle*6,d,angle})
 }
 options.sort((a,b)=>a.score-b.score);
 let best=options[0],current=options.find(o=>o.key===guideTarget);
 if(!force&&current&&best&&current.score<best.score+1.3)best=current;
 guideTarget=best?.key||null;
 guideStrength=best?clamp((17-best.d)/7,0,1)*clamp((1.0-best.angle)/.30,0,1):0;
 if(best){loadGuideView(best.key);let next=options.find(o=>o.key!==best.key);if(next&&next.score<20)loadGuideView(next.key)}
 $('#surfaceStatus').textContent=best&&guideStrength>.05?guideManifest[best.key].label+' · photo-guided surface':'Outside photo viewpoints · mapped surfaces retained';
}
function animateGuide(dt){
 if(surfaceLayer!=='guide'||mode!=='walk'){if(guideWeights.size){guideWeights.clear();guideKey=null;updateSurfaceVisibility()}return}
 let target=guideTarget&&guideReady.has(guideTarget)?guideTarget:null;
 if(target&&!guideWeights.has(target))guideWeights.set(target,0);
 if(!target&&guideTarget&&guideReady.has(guideKey))target=guideKey; // keep the known image until the incoming one is decoded
 let changed=false;
 for(let [k,w] of [...guideWeights]){
  let goal=k===target?guideStrength:0,n=w+(goal-w)*Math.min(1,dt*4.5);
  if(Math.abs(n-goal)<.015)n=goal;
  if(n<.008&&goal===0){guideWeights.delete(k);changed=true}else if(n!==w){guideWeights.set(k,n);changed=true}
 }
 if(target)guideKey=target;
 if(changed)updateSurfaceVisibility();
}
async function addRegisteredScan(cl){
 let r=registration[cl];if(!r)return;
 const [res,filtered]=await Promise.all([fetch('scans/'+cl+'/fusion.bin'),get(cl+'-measured-indices.bin')]);if(!res.ok)throw Error('scan mesh could not be opened');let buf=await res.arrayBuffer(),h=new Uint32Array(buf,0,3),n=h[0],ni=h[1],nm=h[2];
 if(!n||!nm||nm>ni||nm%3||12+n*32+ni*4!==buf.byteLength)throw Error('Invalid measured scan mesh');
 const raw=new Float32Array(buf,12,n*8),idx=new Uint32Array(await filtered.arrayBuffer()),pts=new Float32Array(n*3),R=r.rotation,a=r.anchorScan,w=r.anchorWorld;
 for(let i=0;i<n;i++){let x=raw[i*8]-a[0],y=raw[i*8+1]-a[1],z=raw[i*8+2]-a[2];for(let k=0;k<3;k++)pts[i*3+k]=w[k]+(R[k][0]*x+R[k][1]*y+R[k][2]*z)*r.scale}
 const p=i=>[pts[i*3],pts[i*3+1],pts[i*3+2]],uv=i=>[raw[i*8+3],raw[i*8+4]];
 let b=newBatch(),zone=cl.startsWith('plonlein')?[115,215,260,438]:[10,155,-5,140];
 for(let j=0;j<idx.length;j+=3){
  let ix=idx[j],iy=idx[j+1],iz=idx[j+2],v=[p(ix),p(iy),p(iz)];
  if(v.some(q=>!q.every(Number.isFinite)||q[0]<zone[0]||q[0]>zone[1]||q[2]<zone[2]||q[2]>zone[3]||q[1]<terrain(q[0],q[2])-.65||q[1]>terrain(q[0],q[2])+44))continue;
  // Keep only coherent measured triangles. Exclude overlong triangles from depth discontinuities.
  let e=v.map((q,k)=>Math.hypot(...q.map((x,i)=>x-v[(k+1)%3][i])));
  if(Math.max(...e)>3.4||Math.min(...e)<.002)continue;
  addTri(b,...v,uv(ix),uv(iy),uv(iz))
 }
 finalize(b,imageMaterial('scans/'+cl+'/fusion.jpg','registered'),false,'scan');
 return b.positions.length/9
}
async function loadRegisteredScans(){
 if(!scanPromise)scanPromise=(async()=>{
  await loadPhotoSurfaces();let n=0;for(let cl of Object.keys(registration)){n+=await addRegisteredScan(cl);await new Promise(requestAnimationFrame)}
  const m=await (await get('roder-measured.json')).json();const a=new Float32Array(await (await get(m.file)).arrayBuffer());let {p,uv}=unpackProjection(a,m.faces);finalize({positions:p,uv},imageMaterial(root+m.texture,'registered'),false,'scan');n+=m.faces;
  return n
 })();
 return scanPromise
}
async function loadPlonlein15(){
 if(scan15Promise)return scan15Promise;
 scan15Promise=(async()=>{await loadPhotoSurfaces();const m=await (await get('plonlein-v15/measured.json')).json();
 for(const b of m.batches){const a=new Float32Array(await (await get(b.file)).arrayBuffer()),{p,uv}=unpackProjection(a,b.faces);finalize({positions:p,uv},imageMaterial(root+b.texture,'registered'),false,'scan15');}
 return m.crossViewFaces;})();return scan15Promise;
}
async function loadPlonlein18(){
 if(scan18Promise)return scan18Promise;
 scan18Promise=(async()=>{await loadPhotoSurfaces();const m=await (await get('plonlein-v18/measured.json')).json();
 for(const b of m.batches){const a=new Float32Array(await (await get(b.file)).arrayBuffer()),{p,uv}=unpackProjection(a,b.faces);finalize({positions:p,uv},imageMaterial(root+b.texture,'registered'),false,'scan18');}
 return m.crossViewFaces;})();return scan18Promise;
}
function updateSurfaceVisibility(){
 roadPhotoEnabled.value=['photos','guide'].includes(surfaceLayer)&&photoData?1:0; for(let m of photoMeshes)m.visible=['photos','guide'].includes(surfaceLayer);for(let [k,m] of guideMeshes){let w=guideWeights.get(k)||0;m.visible=surfaceLayer==='guide'&&w>.008;m.material.opacity=w;m.renderOrder=k===guideKey?3:2;}
 for(let m of surveyOnlyMeshes)m.visible=!['photos','guide'].includes(surfaceLayer);for(let m of registeredMeshes)m.visible=surfaceLayer==='scan';for(let m of registered15Meshes)m.visible=surfaceLayer==='scan15';for(let m of registered18Meshes)m.visible=surfaceLayer==='scan18';
 dirty=true
}
async function selectSurface(value){
 surfaceLayer=value;updateSurfaceVisibility();const status=$('#surfaceStatus');
 if(value==='survey'){status.textContent='Original surveyed buildings and materials';return}
 status.textContent='Loading '+(value.startsWith('scan')?'registered measurements…':value==='guide'?'photo-guided viewpoints…':'photo textures…');
 try{
  if(value==='photos'){
   await loadPhotoSurfaces();if(surfaceLayer!==value)return;
   let st=Object.values(photoData.stats),a=Math.round(st.reduce((s,v)=>s+v.area,0));status.textContent=(a+Math.round(corridorData?.area||0)).toLocaleString()+' m² mapped photos · '+(corridorData?.addresses||0)+' corridor façades'+(reliefData?.openingCount?' · '+reliefData.openingCount+' modeled openings':'')
  }else if(value==='guide'){
   await loadPhotoSurfaces();await loadGuide();if(surfaceLayer!==value)return;
   if(active>=0){let station=defaultStation(active);if(station)jumpStation(station)}
   updateGuide(true);
  }else if(value==='scan18'){
   let n=await loadPlonlein18();if(surfaceLayer!==value)return;status.textContent=n.toLocaleString()+' cross-view-consistent triangles · experimental, not a survey';
  }else if(value==='scan15'){
   let n=await loadPlonlein15();if(surfaceLayer!==value)return;status.textContent=n.toLocaleString()+' cross-view-consistent triangles · experimental, not a survey';
  }else{
   let n=await loadRegisteredScans();if(surfaceLayer!==value)return;
   status.textContent=n.toLocaleString()+' filtered measured triangles · approximate alignment'
  }
  updateSurfaceVisibility()
 }catch(e){console.error(e);surfaceLayer='survey';$('#surfaceLayer').value='survey';status.textContent='Photo layer unavailable; survey model retained';updateSurfaceVisibility()}
}
function stationCamera(s){return s.cluster==='roder-reference'?roderCameras[s.view]:registration?.[s.cluster]?.cameras?.[s.view]}
function defaultStation(i){let id=({0:'IMG_1978',1:'IMG_1984',2:'IMG_1850',3:'144499670',4:'IMG_1886',10:'IMG_1885',11:'IMG_1974',12:'IMG_1973'})[i];return data.photoStations.find(s=>s.view===id)}
function stationPosition(s){let c=surfaceLayer!=='survey'&&stationCamera(s);return c?[c.position[0],c.position[2]]:s.p}
function jumpStation(s){
 let c=(surfaceLayer==='guide'&&registration?.[s.cluster]?.textureCameras?.[s.view])||stationCamera(s);
 if(s.cluster==='roder-reference'&&surfaceLayer==='survey'){selectSurface('guide').then(()=>jumpStation(s));$('#surfaceLayer').value='guide';return}
 if(!c||surfaceLayer==='survey'){location.href='photogrammetry.html?area='+s.cluster.split('-')[0]+'&view='+encodeURIComponent(s.view);return}
 stopRoute(true);updateSelection(s.cluster==='roder-reference'?({'IMG_1885':10,'IMG_1886':4,'IMG_1974':11}[s.view]||12):s.cluster.startsWith('plonlein')?1:0);
 position.set(...c.position);yaw=Math.atan2(-c.forward[0],-c.forward[2]);pitch=Math.asin(clamp(c.forward[1],-1,1));roll=c.up?Math.asin(clamp(-(Math.cos(yaw)*c.up[0]-Math.sin(yaw)*c.up[2]),-1,1)):0;
 let tanV=c.size[1]/(2*c.focal[1]),tanH=c.size[0]/(2*c.focal[0]);camera.fov=2*Math.atan(surfaceLayer==='guide'?Math.max(.24,Math.min(tanV,tanH/camera.aspect)*.93):tanV)*180/Math.PI;if(s.cluster==='roder-reference'){if(s.view==='IMG_1885'){position.set(416.7,terrain(416.7,55.6)+1.72,55.6);yaw=angle([416.7,55.6],[400.3,61.9]);pitch=.26;roll=0;camera.fov=65;}else if(s.view==='IMG_1886'){camera.fov=72;}}
 if(s.view==='IMG_1984'){camera.fov=Math.min(65,camera.fov*1.12);pitch+=.035;}camera.updateProjectionMatrix();setMode('walk');
 $('#locTitle').textContent=s.label;$('#localDesc').textContent=s.cluster==='roder-reference'?'Original photo aligned using surveyed building corners. Walk freely from here.':'Approximate registered position of the original photograph. Walk freely from here.';if(surfaceLayer==='guide')updateGuide(true);dirty=true
}

function groundUV(x,z){return[(x-bounds[0])/width,(bounds[3]-z)/height]}
function addGroundQuad(b,x,z,X,Z,h=terrain){let a=[x,h(x,z),z],bb=[X,h(X,z),z],c=[X,h(X,Z),Z],d=[x,h(x,Z),Z];let u=groundUV(x,z),v=groundUV(X,z),w=groundUV(X,Z),q=groundUV(x,Z);addTri(b,a,c,bb,u,w,v);addTri(b,a,d,c,u,q,w)}
function makeTerrain(){if(software)return;let m=material('ground');
 for(let x=bounds[0];x<bounds[1];x+=100)for(let z=bounds[2];z<bounds[3];z+=100){
  const fine=(x,z)=>((x>=0&&x<=200&&z>=0&&z<=450)||(x>=200&&x<=500&&z>=0&&z<=100))?1:(x>=-300&&x<=400&&z>=-350&&z<=700)?2:5;let step=fine(x,z),b=newBatch();const seam=(X,Z)=>{for(const [on,n,along] of [[X===x,fine(x-100,z),'z'],[X===x+100,fine(x+100,z),'z'],[Z===z,fine(x,z-100),'x'],[Z===z+100,fine(x,z+100),'x']]){if(!on||n<=step)continue;const v=along==='z'?Z:X,from=along==='z'?z:x,lo=from+Math.floor((v-from)/n)*n,t=(v-lo)/n;if(!t)continue;return along==='z'?terrain(X,lo)*(1-t)+terrain(X,lo+n)*t:terrain(lo,Z)*(1-t)+terrain(lo+n,Z)*t}return terrain(X,Z)};
  for(let xx=x;xx<x+100;xx+=step)for(let zz=z;zz<z+100;zz+=step)addGroundQuad(b,xx,zz,xx+step,zz+step,seam);finalize(b,m,true)
 }
}
function streetShade(x,z){
 if(plonShadow&&x>=125&&x<205&&z>=305&&z<438&&['photos','guide'].includes(surfaceLayer)){let {width:w,height:h,pixels}=plonShadow,ix=clamp(Math.floor((x-125)/80*w),0,w-1),iz=clamp(Math.floor((z-305)/133*h),0,h-1);return 1-pixels[4*(iz*w+ix)]/255*.95;}
 if(!streetShadow||x<95||x>=430||z<25||z>=105||!['photos','guide'].includes(surfaceLayer))return 1;
 let {width:w,height:h,pixels}=streetShadow,ix=clamp(Math.floor((x-95)/335*w),0,w-1),iz=clamp(Math.floor((z-25)/80*h),0,h-1);
 return 1-pixels[4*(iz*w+ix)]/255*.95;
}
function corridorDistance(x,z){if(x<95||x>425||z<22||z>105||!data?.routes?.[10])return Infinity;let r=data.routes[10].p,best=1e8;for(let i=1;i<r.length;i++){let a=r[i-1],b=r[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}return best}
function roofProjection(p,u,steep){let n=new THREE.Vector3();for(let i=0;i<p.length;i+=3){let j=(i+3)%p.length;n.add(V(p[i],p[i+1],p[i+2]).cross(V(p[j],p[j+1],p[j+2])))}n.normalize();if(Math.abs(n.y)>.98||Math.abs(n.y)<(steep?.04:.33))return null;
 let axis=V(n.z,0,-n.x).normalize(),rise=n.clone().cross(axis).normalize();if(rise.y<0)rise.negate();let uv=[];for(let i=0;i<p.length;i+=3){let v=V(p[i],p[i+1],p[i+2]);uv.push(v.dot(axis)/2.5,v.dot(rise)/2.35)}
 let U=u.filter((_,i)=>i%2===0).reduce((a,b)=>a+b,0)/(u.length/2),Z=u.filter((_,i)=>i%2===1).reduce((a,b)=>a+b,0)/(u.length/2),ix=4*(clamp(Math.floor((1-Z)*576),0,575)*512+clamp(Math.floor(U*512),0,511)),r=aerialSample[ix],g=aerialSample[ix+1],b=aerialSample[ix+2],v=(r+g+b)/3;
 return {uv,style:v<83?2:v<110?1:v>155?3:b>g*.94?4:0}
}
// town roofs: red tiles on every pitched roof inside the wall (roofs_town.py)
const TOWN=[[-230,92],[-200,50],[-183,0],[-188,-100],[-172,-160],[-205,-232],[-110,-290],[60,-278],[240,-292],[390,-308],[415,-260],[440,-200],[462,-90],[460,0],[450,80],[425,170],[380,250],[320,300],[225,390],[232,420],[233,520],[150,520],[140,400],[130,345],[95,235],[40,240],[-100,180],[-180,162],[-205,165],[-215,112]];
const WALLS=[[-468,253],[-207,-236],[-144,-336],[-117,-345],[391,-309],[440,-220],[442,-216],[460,-148],[465,-122],[489,88],[489,103],[271,750],[269,754],[266,758],[261,761],[255,764],[242,768],[121,773],[100,773],[-460,271]];
function inWalls(x,z){let hit=false;for(let i=0,j=WALLS.length-1;i<WALLS.length;j=i++){let [ax,az]=WALLS[i],[bx,bz]=WALLS[j];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit}return hit}
function inTown(x,z){let hit=false;for(let i=0,j=TOWN.length-1;i<TOWN.length;j=i++){let [ax,az]=TOWN[i],[bx,bz]=TOWN[j];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit}return hit}
function makeBuildings(tiles){let n=0;let replacements=new Set((corridorData?.replacements||[]).map(x=>x.join(':')));for(let [ti,tile] of tiles.entries()){let batches=new Map(),old=new Map(),enhanced=new Map();let add=(map,name,p,u)=>{if(!map.has(name))map.set(name,newBatch());addPolygon(map.get(name),p,u)};for(let [si,[name,p,u]] of tile.surfaces.entries()){
 let hotel=name==='wall5'&&((p.length===15&&Math.abs(p[0]-400.29)<.015&&Math.abs(p[1]-38.97)<.015&&Math.abs(p[2]-61.9)<.015)||(p.length===12&&Math.abs(p[0]-406.13)<.015&&Math.abs(p[1]-25.39)<.015&&Math.abs(p[2]-62.64)<.015));
 if(hotel||replacements.has(ti+':'+si)){let b=newBatch();addPolygon(b,p,u);finalize(b,material(name),false,'survey-only');n++;continue;}
 let cx=0,cz=0,cy=0;for(let i=0;i<p.length;i+=3){cx+=p[i];cy+=p[i+1];cz+=p[i+2]}let nn=p.length/3;cx/=nn;cz/=nn;cy/=nn;
 let near=cx>=106&&cx<=419&&corridorDistance(cx,cz)<21;
 if(near&&name.startsWith('wall')&&cy>terrain(cx,cz)+1.5){add(old,name,p,u);add(enhanced,'corridor-wall'+name.slice(4),p,u);n++;continue}
 if(name==='aerial'&&cy>terrain(cx,cz)+2.5&&!(ti===101&&[5,6,7].includes(si))&&(inTown(cx,cz)||inWalls(cx,cz)&&terrain(cx,cz)>5||cx>-290&&cx<=-225&&cz>60&&cz<140)){let roof=roofProjection(p,u,true);if(roof){let shade=Math.abs(Math.floor(cx/14)*31+Math.floor(cz/14)*17)%3;add(old,name,p,u);add(enhanced,'town-roof'+shade,p,roof.uv.map((x,i)=>x*(i%2?1.5:1.4)));n++;continue}}
 if(cx>125&&cx<201&&cz>305&&cz<435&&name==='aerial'&&cy>terrain(cx,cz)+4){let roof=roofProjection(p,u);if(roof){let style=(ti===101&&[5,6,7].includes(si))?'green':(ti===100&&[107,109].includes(si))?'dark':ti===101?'red':roof.style===2?'dark':roof.style===4?'rust':'red';add(old,name,p,u);add(enhanced,'plon-roof-'+style,p,roof.uv.map((x,i)=>x*(style==='rust'?(i%2?3.2:2.8):(i%2?1.5:1.4))));n++;continue}}
 if((cx>30&&cx<215&&cz>-40&&cz<=600||cx>-230&&cx<=30&&cz>20&&cz<175||cx>-112&&cx<32&&cz>-112&&cz<=20||cx>200&&cx<460&&cz>-260&&cz<-80||cx>360&&cx<540&&cz>=-80&&cz<170||cx>5&&cx<185&&cz>-90&&cz<25)&&name==='aerial'&&cy>terrain(cx,cz)+4){let roof=roofProjection(p,u);if(roof){let style=roof.style===2?'dark':roof.style===4?'rust':'red';add(old,name,p,u);add(enhanced,'plon-roof-'+style,p,roof.uv.map((x,i)=>x*(style==='rust'?(i%2?3.2:2.8):(i%2?1.5:1.4))));n++;continue}}
 if(near&&name==='aerial'&&cy>terrain(cx,cz)+4){let roof=roofProjection(p,u);if(roof){add(old,name,p,u);add(enhanced,'corridor-roof'+roof.style,p,roof.uv);n++;continue}}
 add(batches,name,p,u);n++}for(let [name,b] of batches)finalize(b,material(name));for(let [name,b] of old)finalize(b,material(name),false,'survey-only');for(let [name,b] of enhanced)finalize(b,material(name),false,'photo-replacement');}return n}
function makeWalls(){let m=new THREE.MeshBasicMaterial({map:loadTexture(root+'south/stone-wall.jpg',true),side:THREE.DoubleSide});m.map.repeat.set(.33,.31);for(let q of data.walls){let b=newBatch();for(let i=1;i<q.p.length;i++){let a=q.p[i-1],c=q.p[i],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<.1)continue;let S=Math.ceil(len/3);for(let j=0;j<S;j++){let t=j/S,u=(j+1)/S,x=a[0]+dx*t,z=a[1]+dz*t,X=a[0]+dx*u,Z=a[1]+dz*u;
  let n=[-dz/len*.63,dx/len*.63];const wallFoot=(px,pz)=>{const g=[-2.2,-1.1,0,1.1,2.2].map(k=>terrain(px+n[0]*k,pz+n[1]*k));return[Math.min(...g)-.3,Math.max(terrain(px,pz)+q.height,Math.max(...g)+1.1)]},fa=wallFoot(x,z),fb=wallFoot(X,Z);let pa=[x+n[0],fa[0],z+n[1]],pb=[X+n[0],fb[0],Z+n[1]],pc=[X-n[0],fb[0],Z-n[1]],pd=[x-n[0],fa[0],z-n[1]],pts=[pa,pb,pc,pd],top=pts.map((p,i)=>[p[0],i===1||i===2?fb[1]:fa[1],p[2]]);
  for(let k=0;k<4;k++){let l=(k+1)%4;addTri(b,pts[k],pts[l],top[l],[t*len/2,0],[u*len/2,0],[u*len/2,q.height/2]);addTri(b,pts[k],top[l],top[k],[t*len/2,0],[u*len/2,q.height/2],[t*len/2,q.height/2])}addTri(b,top[0],top[2],top[1],[0,0],[1,1],[1,0]);addTri(b,top[0],top[3],top[2],[0,0],[0,1],[1,1])
 }}finalize(b,m)}}
function pathMetrics(points){let len=[0];for(let i=1;i<points.length;i++)len.push(len.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));return{points,len,total:len.at(-1)}}
function pointAt(r,d){d=clamp(d,0,r.total);let i=1;while(i<r.len.length-1&&r.len[i]<d)i++;let a=r.points[i-1],b=r.points[i],t=(d-r.len[i-1])/(r.len[i]-r.len[i-1]||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
const angle=(a,b)=>Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));
const short=(a,b)=>(b-a+Math.PI*3)%(Math.PI*2)-Math.PI;
function setMode(next){mode=next;$('#fly').classList.toggle('active',next==='fly');$('#walk').classList.toggle('active',next==='walk');$('#modeLabel').textContent=next==='fly'?'AERIAL VIEW':'STREET LEVEL';$('#heightHelp').style.display=next==='fly'?'':'none';dirty=true}
function updateSelection(i){active=i;$$('.place').forEach(b=>b.classList.toggle('selected',i===+b.dataset.loc));if(i>=0){let l=data.locs[i];$('#locTitle').textContent=l.name;$('#localDesc').textContent=l.desc;$('#scanLink').innerHTML='';
 if(i===0||i===1||i===2||i===3){let a=document.createElement('a');a.href='photogrammetry.html?area='+(i===0?'marktplatz':'plonlein');a.textContent='Explore photographic reconstruction';$('#scanLink').append(a);}
 if((i<=4||i>=10)&&registration&&surfaceLayer!=='survey'){let select=document.createElement('select');select.setAttribute('aria-label','Jump to registered photo viewpoint');let hint=document.createElement('option');hint.value='';hint.textContent='Jump to photo viewpoint…';select.append(hint);
 for(let [j,p] of data.photoStations.entries()){if(p.cluster.startsWith(i===0?'marktplatz':i===4||i>=10?'roder-reference':'plonlein')){let option=document.createElement('option');option.value=j;option.textContent=p.label;select.append(option)}}
 select.onchange=()=>{if(select.value!=='')jumpStation(data.photoStations[+select.value])};$('#scanLink').append(select)}
 }else{$('#locTitle').textContent='Old town';$('#localDesc').textContent='Explore the streets and roofs at their mapped positions.';$('#scanLink').replaceChildren()}}
function jump(i,fly=false){if(!ready)return;if(!fly&&registration&&!data.locs[i].atDoor&&((surfaceLayer==='guide'&&guideManifest)||(['photos','guide'].includes(surfaceLayer)&&(i===4||i>=10)))){let s=defaultStation(i);if(s){jumpStation(s);return}}stopRoute(true);roll=0;let l=data.locs[i],p=(!fly&&i===1)?[159.5,320.1]:(!fly&&i===0)?[94.73,66.82]:l.p;updateSelection(i);position.set(p[0],terrain(...p)+(fly?75:1.72),p[1]);yaw=angle(p,i===1&&!fly?[165,375]:i===0&&!fly?[65,24]:l.look);pitch=fly?-.54:i===0?.12:.012;camera.fov=i===0&&!fly?62:55;camera.updateProjectionMatrix();setMode(fly?'fly':'walk');dirty=true}
function overview(){stopRoute(true);roll=0;updateSelection(-1);position.set(-225,230,545);yaw=angle([position.x,position.z],[90,130]);pitch=-.47;camera.fov=52;camera.updateProjectionMatrix();setMode('fly');dirty=true}
function nearestRoad(x,z){let best=1e30,out=[x,z];for(let r of data.roads){for(let i=1;i<r.p.length;i++){let a=r.p[i-1],b=r.p[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),xx=a[0]+dx*t,zz=a[1]+dz*t,d=(xx-x)**2+(zz-z)**2;if(d<best){best=d;out=[xx,zz]}}}return out}
function toWalk(){stopRoute(false);let p=nearestRoad(position.x,position.z);if(mode==='fly'||occupied(position.x,position.z)){position.x=p[0];position.z=p[1];position.y=terrain(...p)+1.72;pitch=.01}setMode('walk')}
function toFly(){if(SC.inside())return;stopRoute(false);position.y=Math.max(position.y,terrain(position.x,position.z)+48);pitch=-.4;setMode('fly')}
const stepFloor=new Map();fetch('geodata/patch/floor.bin').then(r=>r.ok?r.arrayBuffer():null).then(b=>{if(!b)return;const a=new Float32Array(b);for(let i=0;i<a.length;i+=15){const [ax,ay,az,bx,by,bz,cx,cy,cz]=[0,1,2,5,6,7,10,11,12].map(k=>a[i+k]),d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-6)continue;for(let ix=Math.floor(Math.min(ax,bx,cx)*5);ix<=Math.max(ax,bx,cx)*5;ix++)for(let iz=Math.floor(Math.min(az,bz,cz)*5);iz<=Math.max(az,bz,cz)*5;iz++){const x=(ix+.5)/5,z=(iz+.5)/5,u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d;if(u<-.02||v<-.02||u+v>1.02)continue;const k=ix+','+iz,y=u*ay+v*by+(1-u-v)*cy;if(!(stepFloor.get(k)>=y))stepFloor.set(k,y)}}});
function walkFloor(x,z){return Math.max(terrain(x,z),stepFloor.get(Math.floor(x*5)+','+Math.floor(z*5))??-1e9)}
function movement(dt){if(!keys.size||!ready)return;roll*=Math.exp(-dt*7);let a=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0),s=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);let speed=+$('#speed').value*(mode==='fly'?7.5:.65);if(keys.has('ShiftLeft'))speed*=2;let h=Math.hypot(a,s)||1,dx=(-Math.sin(yaw)*a+Math.cos(yaw)*s)*speed*dt/h,dz=(-Math.cos(yaw)*a-Math.sin(yaw)*s)*speed*dt/h;
 if(mode==='walk'&&SC.walkChurch(dx,dz)){dirty=true;return}let x=clamp(position.x+dx,bounds[0]+2,bounds[1]-2),z=clamp(position.z+dz,bounds[2]+2,bounds[3]-2);
 if(mode==='fly'){position.x=x;position.z=z;let d=(keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0);position.y=clamp(position.y+d*speed*dt,terrain(x,z)+4,450)}
 else{const n=Math.ceil(Math.hypot(x-position.x,z-position.z)/.15)||1,sx=(x-position.x)/n,sz=(z-position.z)/n,near=wallDistance(position.x,position.z),stuck=near<.25;for(let k=0;k<n;k++){const X=position.x+sx,Z=position.z+sz;if(stuck?wallDistance(X,Z)>near:!occupied(X,Z)){position.x=X;position.z=Z}else{if(!occupied(X,position.z))position.x=X;if(!occupied(position.x,Z))position.z=Z}}position.y=walkFloor(position.x,position.z)+1.72}
 dirty=true
}
function setRoute(i,rev=false){$('#routePanel').classList.remove('playing');routeIndex=i;routeReversed=rev;let q=data.routes[i],pts=rev?[...q.p].reverse():q.p;let r=pathMetrics(pts);routeState={...r,from:rev?q.to:q.from,to:rev?q.from:q.to,d:0,playing:false,selected:false};
 $('#routeTitle').textContent=data.locs[routeState.from].name+' to '+data.locs[routeState.to].name;let opt=$('#routePick').options[i];if(opt)opt.textContent=data.locs[routeState.from].name+' → '+data.locs[routeState.to].name;$('#routeInfo').textContent='Mapped street route · DGM1 elevation profile';$('#routeProgress').value=0;$('#play').textContent='Start walk';drawProfile();refreshRouteStats();dirty=true
}
function openHotelRoute(){if(!ready)return;$('#surfaceLayer').value='photos';selectSurface('photos');$('#routePanel').hidden=false;let index=data.routes.findIndex(r=>r.from===0&&r.to===10);if(index<0)return;$('#routePick').value=index;setRoute(index,true);routeState.selected=true;updateSelection(10);routePose(0);camera.fov=58;camera.updateProjectionMatrix();refreshRouteStats();dirty=true;}
function showRoutes(){if(!ready)return;$('#routePanel').hidden=false;let index=(active===1||active===2)?data.routes.findIndex(r=>r.from===1&&r.to===2):active===10?data.routes.findIndex(r=>r.from===0&&r.to===10):active===4?data.routes.findIndex(r=>r.from===0&&r.to===4):active===11||active===12?data.routes.findIndex(r=>r.from===0&&r.to===11):0;if(index<0)index=0;$('#routePick').value=index;setRoute(index,[2,4,10,11].includes(active))}
function routePose(d,dt=1){if(!routeState)return;roll=0;let r=routeState,p=pointAt(r,d),look=pointAt(r,Math.min(r.total,d+5));if(d>=r.total-.1)look=p.map((v,i)=>2*v-pointAt(r,Math.max(0,d-5))[i]);position.set(p[0],terrain(...p)+1.72,p[1]);let y=angle(p,look);if(r.to===0&&routeIndex===10&&r.total-d<9){let w=clamp(1-(r.total-d)/9,0,1);y+=short(y,angle(p,[65,43]))*w}yaw+=short(yaw,y)*Math.min(1,dt*5);let slope=(elevation(...look)-elevation(...p))/Math.max(2,Math.hypot(look[0]-p[0],look[1]-p[1]));pitch+=(-.015+Math.atan(slope)*.37-pitch)*Math.min(1,dt*4);setMode('walk');dirty=true}
function startRoute(){if(!routeState)return;$('#routePanel').classList.add('playing');let r=routeState;if(!r.selected||r.d>=r.total){r.d=0;r.selected=true;updateSelection(r.from);routePose(0);camera.fov=53;camera.updateProjectionMatrix()}r.playing=true;$('#play').textContent='Pause'}
function stopRoute(close=true){$('#routePanel').classList.remove('playing');if(routeState){routeState.playing=false;$('#play').textContent='Start walk'}if(close){$('#routePanel').hidden=true;routeState=null}dirty=true}
function refreshRouteStats(){let r=routeState;if(!r)return;let p=pointAt(r,r.d),a=pointAt(r,Math.max(0,r.d-3)),b=pointAt(r,Math.min(r.total,r.d+3)),grade=100*(elevation(...b)-elevation(...a))/Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));$('#walkStats').textContent=Math.round(r.d)+' / '+Math.round(r.total)+' m · '+elevation(...p).toFixed(1)+' m · '+(grade>0?'+':'')+grade.toFixed(1)+'%';$('#routeProgress').value=Math.round(1000*r.d/r.total)}
function drawProfile(){let r=routeState;if(!r)return;let w=profile.width,h=profile.height,vals=[];for(let i=0;i<=140;i++){let d=r.total*i/140;vals.push(elevation(...pointAt(r,d)))}let mn=Math.min(...vals),mx=Math.max(...vals),span=Math.max(4,mx-mn+2),base=mn-1;let F=y=>h-13-(y-base)/span*(h-25),X=i=>35+(w-52)*i/140;pc.clearRect(0,0,w,h);
 pc.strokeStyle='#ffffff26';pc.fillStyle='#ccbfa4';pc.font='11px system-ui';for(let j=0;j<3;j++){let y=base+span*j/2;pc.beginPath();pc.moveTo(35,F(y));pc.lineTo(w-17,F(y));pc.stroke();pc.fillText(Math.round(y)+'m',1,F(y)+3)}
 pc.beginPath();pc.moveTo(X(0),h-13);vals.forEach((y,i)=>pc.lineTo(X(i),F(y)));pc.lineTo(X(140),h-13);pc.closePath();pc.fillStyle='#d4b56c36';pc.fill();pc.beginPath();vals.forEach((v,i)=>i?pc.lineTo(X(i),F(v)):pc.moveTo(X(i),F(v)));pc.strokeStyle='#e4c481';pc.lineWidth=2.1;pc.stroke();
 let fraction=r.d/r.total,ix=Math.round(fraction*140),x=X(ix),y=F(vals[ix]);pc.fillStyle='#fff7d9';pc.beginPath();pc.arc(x,y,4,0,Math.PI*2);pc.fill();pc.font='11px system-ui';pc.fillText('0 m',35,h-1);pc.fillText(Math.round(r.total)+' m',w-62,h-1);
 let a=vals[0],b=vals.at(-1);$('#profileStats').innerHTML='<span>'+a.toFixed(1)+' m start</span><span>'+((b-a)>0?'+':'')+(b-a).toFixed(1)+' m net elevation</span><span>'+b.toFixed(1)+' m end</span>'
}
function updateRoute(dt){let r=routeState;if(!r||!r.playing)return;r.d=Math.min(r.total,r.d+dt*(.8+.28*+$('#speed').value));routePose(r.d,dt);refreshRouteStats();drawProfile();if(r.d>=r.total){r.playing=false;$('#routePanel').classList.remove('playing');$('#play').textContent='Walk again';updateSelection(r.to)}}
let mapRect=null;
function drawMap(){if(!ready)return;let W=map.width,H=map.height,cx=mapZoomed?position.x:0,cz=mapZoomed?position.z:165;let zoom=mapZoomed?1.2:.26,ww=W/zoom,hh=H/zoom;let x0=clamp(cx-ww/2,bounds[0],bounds[1]-ww),z0=clamp(cz-hh/2,bounds[2],bounds[3]-hh);mapRect={x0,z0,ww,hh};let mx=x=>(x-x0)/ww*W,mz=z=>(z-z0)/hh*H;
 mc.fillStyle='#34463a';mc.fillRect(0,0,W,H);if(aerialImage)mc.drawImage(aerialImage,(x0-bounds[0])/width*aerialImage.width,(z0-bounds[2])/height*aerialImage.height,ww/width*aerialImage.width,hh/height*aerialImage.height,0,0,W,H);
 // Mark current mapped route; roads already visible in true aerial photograph.
 if(routeState){mc.strokeStyle='#f4d282';mc.lineWidth=3;mc.beginPath();routeState.points.forEach((p,i)=>i?mc.lineTo(mx(p[0]),mz(p[1])):mc.moveTo(mx(p[0]),mz(p[1])));mc.stroke()}
 markers=[];for(let i=0;i<data.locs.length;i++){let p=data.locs[i].p,x=mx(p[0]),z=mz(p[1]);if(x<0||z<0||x>W||z>H)continue;mc.fillStyle=i===active?'#ffdf80':'#e7bd6e';mc.strokeStyle='#282b25';mc.lineWidth=1.5;mc.beginPath();mc.arc(x,z,4.2,0,Math.PI*2);mc.fill();mc.stroke();markers.push({type:'loc',index:i,x,z});if(i===0||i===1||i===active){mc.font='bold 11px system-ui';mc.strokeStyle='#161d17';mc.lineWidth=3;mc.strokeText(data.locs[i].name,x+7,z+3);mc.fillStyle='#ffe8ae';mc.fillText(data.locs[i].name,x+7,z+3)}}
 if(mapZoomed){for(let i=0;i<data.photoStations.length;i++){let p=stationPosition(data.photoStations[i]),x=mx(p[0]),z=mz(p[1]);if(x<0||z<0||x>W||z>H)continue;mc.fillStyle='#8be5eb';mc.strokeStyle='#173a3d';mc.lineWidth=1;mc.beginPath();mc.moveTo(x,z-4);mc.lineTo(x+4,z);mc.lineTo(x,z+4);mc.lineTo(x-4,z);mc.closePath();mc.fill();mc.stroke();markers.push({type:'photo',index:i,x,z})}}
 let x=clamp(mx(position.x),5,W-5),z=clamp(mz(position.z),5,H-5);mc.save();mc.translate(x,z);mc.rotate(-yaw);mc.fillStyle='#fef8ceaa';mc.beginPath();mc.moveTo(0,0);mc.lineTo(-10,-20);mc.lineTo(10,-20);mc.closePath();mc.fill();mc.fillStyle='#fff5c8';mc.strokeStyle='#504426';mc.lineWidth=1.5;mc.beginPath();mc.arc(0,0,4.4,0,Math.PI*2);mc.fill();mc.stroke();mc.restore();
 const deg=((-yaw*180/Math.PI)%360+360)%360,dirs=['N','NE','E','SE','S','SW','W','NW'];$('#compass').textContent=dirs[Math.round(deg/45)%8]+' · '+Math.round(deg)+'°';$('#heightValue').textContent=elevation(position.x,position.z).toFixed(1)+' m'
}
function clickMap(e){if(!mapRect)return;let r=map.getBoundingClientRect(),x=(e.clientX-r.left)*map.width/r.width,z=(e.clientY-r.top)*map.height/r.height;
 let candidates=markers.map(v=>({...v,d:Math.hypot(v.x-x,v.z-z)})).filter(v=>v.d<8).sort((a,b)=>a.d-b.d);
 if(candidates.length){let m=candidates[0];if(m.type==='loc'){jump(m.index,false);return}else{jumpStation(data.photoStations[m.index]);return}}
 let p=[mapRect.x0+x/map.width*mapRect.ww,mapRect.z0+z/map.height*mapRect.hh];stopRoute(false);updateSelection(-1);if(mode==='walk')p=nearestRoad(...p);position.x=p[0];position.z=p[1];position.y=terrain(...p)+(mode==='fly'?75:1.72);dirty=true
}
function clipNear(poly,zmin=.24){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ai=a[2]>=zmin,bi=b[2]>=zmin;if(ai)out.push(a);if(ai!==bi){let t=(zmin-a[2])/(b[2]-a[2]);out.push(a.map((v,k)=>v+(b[k]-v)*t))}}return out}
function textured(pr,m){let im=m.map?.image;if(!im||!im.width||!im.height)return false;let pat=softPattern.get(m);if(!pat){try{pat=ctx.createPattern(im,'repeat');softPattern.set(m,pat)}catch(e){return false}}if(!pat)return false;
 let a=pr[0],b=pr[1],c=pr[2],u0=a[3]*im.width,v0=(1-a[4])*im.height,u1=b[3]*im.width,v1=(1-b[4])*im.height,u2=c[3]*im.width,v2=(1-c[4])*im.height;
 let den=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(den)<.003)return false;
 let A=((b[0]-a[0])*(v2-v0)-(c[0]-a[0])*(v1-v0))/den,B=((b[1]-a[1])*(v2-v0)-(c[1]-a[1])*(v1-v0))/den,C=((c[0]-a[0])*(u1-u0)-(b[0]-a[0])*(u2-u0))/den,D=((c[1]-a[1])*(u1-u0)-(b[1]-a[1])*(u2-u0))/den;
 if(!Number.isFinite(A+B+C+D))return false;ctx.save();ctx.clip();ctx.transform(A,B,C,D,a[0]-A*u0-C*v0,a[1]-B*u0-D*v0);ctx.fillStyle=pat;ctx.fillRect(Math.min(u0,u1,u2)-5,Math.min(v0,v1,v2)-5,Math.max(u0,u1,u2)-Math.min(u0,u1,u2)+10,Math.max(v0,v1,v2)-Math.min(v0,v1,v2)+10);ctx.restore();return true;
}
let aerialSample=null;
function sampled(m,pr){if((m.userData.label==='aerial'||m.userData.label==='ground')&&aerialSample){let a=pr.reduce((s,p)=>s+p[3],0)/3,b=pr.reduce((s,p)=>s+p[4],0)/3,x=clamp(Math.floor(a*512),0,511),y=clamp(Math.floor((1-b)*576),0,575),i=4*(y*512+x);return[aerialSample[i],aerialSample[i+1],aerialSample[i+2]]}if(softColor.has(m))return softColor.get(m);
 let col=m.userData.label.startsWith('detail-')?({'detail-copper':[85,92,85],'detail-dark':[63,64,61],'detail-bronze':[119,102,76],'detail-roof':[139,88,69]}[m.userData.label]||[110,110,100]):m.userData.label==='plaster'?[218,216,205]:[191,177,151],im=m.map?.image;if(im&&im.width&&im.height){try{let c=document.createElement('canvas');c.width=c.height=1;let g=c.getContext('2d');g.drawImage(im,0,0,1,1);let p=g.getImageData(0,0,1,1).data;col=[p[0],p[1],p[2]]}catch(e){}}softColor.set(m,col);return col}
function drawSoftware(){let motion=!!(routeState?.playing||keys.size||drag);let desired=Math.min(innerWidth,motion?680:1080);if(canvas.width!==desired){canvas.width=desired;canvas.height=Math.round(desired*innerHeight/innerWidth);softPattern.clear()}let w=canvas.width,h=canvas.height;camera.updateMatrixWorld();let M=camera.matrixWorldInverse.elements,f=h/(2*Math.tan(camera.fov*Math.PI/360)),horizon=clamp(h/2+Math.tan(pitch)*f,-h,h*2);let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#7facd0');sky.addColorStop(1,'#d5dccf');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);ctx.fillStyle='#8a9177';ctx.fillRect(0,clamp(horizon,0,h),w,h);
 function view(a,u,v){return[M[0]*a[0]+M[4]*a[1]+M[8]*a[2]+M[12],M[1]*a[0]+M[5]*a[1]+M[9]*a[2]+M[13],-(M[2]*a[0]+M[6]*a[1]+M[10]*a[2]+M[14]),u,v]}
 function proj(p){return[w/2+p[0]*f/p[2],h/2-p[1]*f/p[2],p[2],p[3],p[4]]}
 let ground=[],build=[],fixed=[],guided=new Map();
 function visible(c,r,max=1200){let p=view(c,0,0),d=p[2];return d+r>.2&&d-r<max&&Math.abs(p[0])<(d+r)*w/(2*f)+r&&Math.abs(p[1])<(d+r)*h/(2*f)+r}
 function submit(tri,m,l,group,level=0){if(tri.every(p=>p[2]<.23))return;let clipped=tri.some(p=>p[2]<.24)?clipNear(tri):tri;if(clipped.length<3)return;
 for(let k=1;k<clipped.length-1;k++){let t=[clipped[0],clipped[k],clipped[k+1]],pr=t.map(proj);if(pr.every(p=>p[0]<0)||pr.every(p=>p[0]>w)||pr.every(p=>p[1]<0)||pr.every(p=>p[1]>h))continue;let area=Math.abs((pr[1][0]-pr[0][0])*(pr[2][1]-pr[0][1])-(pr[1][1]-pr[0][1])*(pr[2][0]-pr[0][0]));if(area<(motion?2.4:.6))continue;
  let min=Math.min(...t.map(p=>p[2])),max=Math.max(...t.map(p=>p[2]));
  if(level<(motion?1:2)&&area>12000&&max/min>2.4){let [a,b,c]=t,mid=(a,b)=>a.map((v,i)=>(v+b[i])*.5),ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);submit([a,ab,ca],m,l,group,level+1);submit([ab,b,bc],m,l,group,level+1);submit([ca,bc,c],m,l,group,level+1);submit([ab,bc,ca],m,l,group,level+1);continue}
  group.push({pr,m,l,area,dep:(t[0][2]+t[1][2]+t[2][2])/3})
 }}
 let am=material('aerial'),stone=material('cobbles-plon-hd');
 // Adaptive projected terrain in the software fallback. The camera still samples the 1 m raster.
 for(let x=bounds[0];x<bounds[1];x+=20)for(let z=bounds[2];z<bounds[3];z+=20){let d=Math.hypot(x+10-position.x,z+10-position.z),center=[x+10,terrain(x+10,z+10),z+10];if(!visible(center,28,1800))continue;let gateClose=mode==='walk'&&['photos','guide'].includes(surfaceLayer)&&d<110&&x>=100&&x<=180&&z>=360&&z<=460;let step=gateClose?1:mode==='walk'&&d<90?(motion?4:2):mode==='walk'&&d<180?(motion?10:5):20;
  for(let xx=x;xx<x+20;xx+=step)for(let zz=z;zz<z+20;zz+=step){let X=xx+step,Z=zz+step,xy=[[xx,zz],[X,zz],[X,Z],[xx,Z]],mat=mode==='walk'&&step<=5&&(roadMask(xx+step*.5,zz+step*.5)>.40||gatePaving(xx+step*.5,zz+step*.5))?stone:am;let atlas=['photos','guide'].includes(surfaceLayer)&&mat===stone?roadAtlasMaterials.find(o=>{let [x0,x1,z0,z1]=o.bounds;return xx>=x0&&X<=x1&&zz>=z0&&Z<=z1&&o.mat.map?.image?.width}):null;
  let marketPhoto=false,streetPhoto=false,cd=corridorDistance(xx+step*.5,zz+step*.5);if(mode==='walk'&&step<=5&&['photos','guide'].includes(surfaceLayer)&&xx>=106&&xx<414&&cd<6.6){streetPhoto=true;mat=material(xx<245?'corridor-pave-west':'corridor-pave-east');atlas=null;}else if(atlas)mat=atlas.mat;else if(mode==='walk'&&step<=5&&['photos','guide'].includes(surfaceLayer)&&marketPavingWeight(xx+step*.5,zz+step*.5)>.48){marketPhoto=true;mat=material('corridor-pave-market');}
  let v=xy.map(([a,b])=>{let u;if(marketPhoto){u=[-b/1.8,a/1.8]}else if(streetPhoto){let scale=cd>2.2?3.4:5.3;u=[a/scale,-b/scale]}else if(atlas){let [x0,x1,z0,z1]=atlas.bounds;u=[(a-x0)/(x1-x0),(z1-b)/(z1-z0)]}else u=mat===stone?[a/4,-b/4]:groundUV(a,b);return view([a,terrain(a,b),b],...u)});let shade=marketPhoto||streetPhoto||mat===stone||atlas?streetShade(xx+step*.5,zz+step*.5):1;submit([v[0],v[1],v[2]],mat,shade,ground);submit([v[0],v[2],v[3]],mat,shade,ground)}
 }
 for(let o of softObjects){if(o.key?.kind?.startsWith('relief-')){let near=mode==='walk'&&Math.hypot(o.key.center[0]-position.x,o.key.center[1]-position.z)<(motion?22:48);if(near!==(o.key.kind==='relief-near'))continue;}if(o.layer==='guide'&&(surfaceLayer!=='guide'||!(guideWeights.get(o.key)>.008)))continue;if(o.layer!=='survey'&&o.layer!==surfaceLayer&&!(surfaceLayer==='guide'&&o.layer==='photos')&&!(['fixed','photo-replacement'].includes(o.layer)&&['photos','guide'].includes(surfaceLayer))&&!(o.layer==='survey-only'&&!['photos','guide'].includes(surfaceLayer)))continue;if(!visible(o.c,o.radius,mode==='walk'?(motion?320:510):1300))continue;let {p,u,m}=o,num=p.length/9;for(let i=0;i<num;i++){let j=i*9,k=i*6,a=[p[j],p[j+1],p[j+2]],b=[p[j+3],p[j+4],p[j+5]],c=[p[j+6],p[j+7],p[j+8]],name=m.userData.label,rep=name.startsWith('wall')||name.startsWith('corridor-')||name.startsWith('plon-roof-')||name==='stone'||name==='tiles'||name==='rathaus-arcade-bay';
 let uv=(s,t)=>rep?[s,t]:[clamp(s,0,1),clamp(t,0,1)];let pr=[view(a,...uv(u[k],u[k+1])),view(b,...uv(u[k+2],u[k+3])),view(c,...uv(u[k+4],u[k+5]))];if(pr.every(v=>v[2]<.2))continue;
 let ab=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),ac=V(c[0]-a[0],c[1]-a[1],c[2]-a[2]),n=ab.cross(ac).normalize();let light=name==='photo-reveal'?.72:name==='photo-sill'?.85:['aerial','photomap','registered','road-atlas','guide'].includes(name)||name.startsWith('corridor-wall')?1:.72+.28*Math.abs(n.dot(V(-.4,.8,.5)));if(o.layer==='guide'&&!guided.has(o.key))guided.set(o.key,[]);submit(pr,m,light,o.layer==='guide'?guided.get(o.key):o.layer==='fixed'?fixed:build)}}
 // A narrow subpixel overlap removes Canvas2D antialias cracks between
 // triangles. The texture remains projected from its original coordinates.
 function trianglePath(pr,expand){
  const sign=Math.sign((pr[1][0]-pr[0][0])*(pr[2][1]-pr[0][1])-(pr[1][1]-pr[0][1])*(pr[2][0]-pr[0][0]))||1;
  ctx.beginPath();
  for(let i=0;i<3;i++){let a=pr[(i+2)%3],b=pr[i],c=pr[(i+1)%3],x=b[0]-a[0],y=b[1]-a[1],u=c[0]-b[0],v=c[1]-b[1],n=Math.hypot(x,y)||1,k=Math.hypot(u,v)||1;
   let nx=sign*y/n,ny=-sign*x/n,ux=sign*v/k,uy=-sign*u/k,d=Math.max(.25,1+nx*ux+ny*uy),ox=clamp(expand*(nx+ux)/d,-1.6,1.6),oy=clamp(expand*(ny+uy)/d,-1.6,1.6);
   if(i===0)ctx.moveTo(b[0]+ox,b[1]+oy);else ctx.lineTo(b[0]+ox,b[1]+oy);}
  ctx.closePath();
 }
 function paint(group){
  group.sort((a,b)=>b.dep-a.dep);
  for(let q of group){let {pr,m,dep,l,area}=q,name=m.userData.label,photo=['photomap','photo-reveal','photo-sill','registered','guide'].includes(name);
   if(photo&&!m.map?.image?.width)continue;
   trianglePath(pr,name==='guide'?.12:.65);
   if(name==='guide'){if(area>(motion?3:.6))textured(pr,m);continue}
   let fog=clamp((dep-150)/1500,0,.55),done=area>(photo?(motion?3:.65):(motion?20:7))&&dep<(motion&&mode==='walk'?160:1500)&&textured(pr,m);
   if(done){let opacity=(1-l)*.82+fog*.28;if(opacity>.015){ctx.fillStyle='rgba(26,37,33,'+opacity+')';ctx.fill();}}
   else{let col=sampled(m,pr);ctx.fillStyle='rgb('+col.map((v,i)=>Math.round(v*l*(1-fog)+[180,199,194][i]*fog)).join(',')+')';ctx.fill();}
  }
 }
 paint(ground.concat(build,fixed));if(surfaceLayer==='guide'){let order=[...guided.keys()].sort((a,b)=>(a===guideKey?1:0)-(b===guideKey?1:0));for(let k of order){ctx.globalAlpha=guideWeights.get(k)||0;paint(guided.get(k));}ctx.globalAlpha=1;}
}
function updateCamera(){if(!camera.userData.lens){camera.userData.lens=true;const base=camera.updateProjectionMatrix;camera.updateProjectionMatrix=function(){base.call(this);this.projectionMatrix.elements[9]=(this.userData.shift||0)*this.projectionMatrix.elements[5];this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}}const up=mode==='walk'?clamp(pitch,-.75,.75):0;camera.userData.shift=Math.tan(up);camera.updateProjectionMatrix();camera.position.copy(position);camera.rotation.set(pitch-up,yaw,roll,'YXZ')}
//<names>
// street names: names.py. Off, turned to the viewer, along the street, or painted on the ground.
let nameStyle=0,nameList=null;const nameTex=new Map(),NAME_STYLES=['off','facing you','along street','on ground'];
function nameTexture(text,painted){const key=text+painted;if(nameTex.has(key))return nameTex.get(key);
 const c=document.createElement('canvas'),g=c.getContext('2d'),font='700 92px system-ui,Segoe UI,sans-serif';g.font=font;c.width=Math.ceil(g.measureText(text).width)+60;c.height=132;g.font=font;g.textAlign='center';g.textBaseline='middle';
 if(painted){g.lineJoin='round';g.lineWidth=16;g.strokeStyle='#1b241f';g.strokeText(text,c.width/2,70);g.fillStyle='#fff6d8'}
 else{g.fillStyle='#1d2d27ee';g.beginPath();g.roundRect(3,3,c.width-6,c.height-6,22);g.fill();g.strokeStyle='#e8d9a8';g.lineWidth=5;g.stroke();g.fillStyle='#fff6d8'}
 g.fillText(text,c.width/2,70);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const v={map:t,aspect:c.width/c.height,
  mat:new THREE.MeshBasicMaterial({userData:{noGrade:true},map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:painted,polygonOffsetFactor:-4})};nameTex.set(key,v);return v}
function nameGround(l,way,big){const tag=way+'/'+big;l.ground??={};if(l.ground[tag])return l.ground[tag];
 const t=nameTexture(l.n,true),W=Math.min(4.6,t.aspect*1.1)*big,D=big>1?W*.3:6,ux=l.dx*way,uz=l.dz*way,g=new THREE.PlaneGeometry(1,1,8,6),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const s=p.getX(i)*W,f=p.getY(i)*D,x=l.x-uz*s+ux*f,z=l.z+ux*s+uz*f;p.setXYZ(i,x,terrain(x,z)+.09,z)}
 g.computeBoundingSphere();const m=new THREE.Mesh(g,t.mat);m.renderOrder=3;m.frustumCulled=false;m.userData.ground=true;scene.add(m);return l.ground[tag]=m}
function updateStreetNames(){if(!nameList)return;const fly=mode==='fly',dir=new THREE.Vector3();camera.getWorldDirection(dir);
 for(const l of nameList){for(const m of Object.values(l.ground??{}))m.visible=false;if(l.sign)l.sign.visible=false;
  const d=Math.hypot(l.x-position.x,l.z-position.z);if(!nameStyle||d>(fly?420:65))continue;
  if(nameStyle===3){nameGround(l,dir.x*l.dx+dir.z*l.dz<0?-1:1,fly?2.6:1).visible=true;continue}
  const t=nameTexture(l.n,false);if(!l.sign){l.sign=new THREE.Mesh(new THREE.PlaneGeometry(1,1),t.mat);l.sign.renderOrder=4;l.sign.userData.ground=true;scene.add(l.sign)}
  const h=fly?Math.max(2.4,camera.position.distanceTo(new THREE.Vector3(l.x,terrain(l.x,l.z),l.z))*.014):.46;l.sign.material=t.mat;l.sign.scale.set(h*t.aspect,h,1);l.sign.position.set(l.x,terrain(l.x,l.z)+(fly?16:2.75),l.z);l.sign.visible=true;
  let nx=position.x-l.x,nz=position.z-l.z;
  if(nameStyle===2){const side=nx*l.dz-nz*l.dx<0?-1:1;nx=l.dz*side;nz=-l.dx*side}
  l.sign.rotation.set(0,Math.atan2(nx,nz),0)}}
async function setStreetNames(style){nameStyle=style;$('#names').textContent='Street names: '+NAME_STYLES[style];try{localStorage.setItem('streetNames',style)}catch{}
 if(style&&!nameList)nameList=await fetch(root+'streets.json').then(r=>r.json()).catch(()=>null);updateStreetNames();dirty=true}
//</names>
//<trees>
// trees inside the walls: town_trees.py. Four shapes, copied to each measured position.
async function loadTownTrees(){if(!renderer)return;const list=await fetch(root+'trees/instances.json').then(r=>r.json()).catch(()=>null);if(!list)return;
 const mat=new THREE.MeshBasicMaterial({map:loadTexture(root+'garden/tree3d.png'),side:THREE.DoubleSide,toneMapped:false,alphaTest:.45});
 const shapes=await Promise.all(list.styles.map(async n=>{const a=new Float32Array(await fetch(root+'trees/'+n+'.bin?v='+list.version).then(r=>r.arrayBuffer())),b=new THREE.InterleavedBuffer(a,5),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.InterleavedBufferAttribute(b,3,0));g.setAttribute('uv',new THREE.InterleavedBufferAttribute(b,2,3));return g}));
 const groups=new Map();for(const t of list.trees){const k=t[0]+','+Math.floor(t[1]/128)+','+Math.floor(t[2]/128);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t)}
 const o=new THREE.Object3D(),c=new THREE.Color();
 for(const trees of groups.values()){const m=new THREE.InstancedMesh(shapes[trees[0][0]],mat,trees.length);
  trees.forEach(([style,x,z,sr,sh,turn,r,g,b],i)=>{o.position.set(x,terrain(x,z)-.15,z);o.rotation.set(0,turn,0);o.scale.set(sr,sh,sr);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setRGB(r,g,b))});
  m.computeBoundingSphere();scene.add(m)}
 dirty=true}
//</trees>
//<photohere>
// "Photo info": the photograph in the middle of the screen, a plan of where you stand, and the photographs around you.
let photoInfo=null,hereOpen=false,hereKey='',hereTimer=0;
function partHit(parts,o,d){let best=null;
 for(const p of parts){const b=p.b;let t0=0,t1=best?best.t:600;
  for(let k=0;k<3&&t0<=t1;k++){const inv=1/(d[k]||1e-9);let a=(b[k]/10-o[k]-.1)*inv,c=(b[k+3]/10-o[k]+.1)*inv;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c)}
  if(t0>t1)continue;
  const v=p.v;for(let i=0;i<v.length;i+=9){const ax=v[i]/10,ay=v[i+1]/10,az=v[i+2]/10,e1=[v[i+3]/10-ax,v[i+4]/10-ay,v[i+5]/10-az],e2=[v[i+6]/10-ax,v[i+7]/10-ay,v[i+8]/10-az];
   const h=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];if(Math.abs(det)<1e-7)continue;
   const s=[o[0]-ax,o[1]-ay,o[2]-az],u=(s[0]*h[0]+s[1]*h[1]+s[2]*h[2])/det;if(u<-.001||u>1.001)continue;
   const q=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]],w=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])/det;if(w<-.001||u+w>1.001)continue;
   const t=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])/det;if(t>.2&&(!best||t<best.t))best={t,part:p}}}
 return best}
function sceneHit(dir){const ray=new THREE.Raycaster(camera.position.clone(),dir,.2,600);ray.camera=camera;
 const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
 try{return ray.intersectObjects(scene.children,true).find(h=>!h.object.isSprite&&shown(h.object))}catch{return null}}
const compassName=a=>['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(((-a*180/Math.PI)%360+360)%360/45)%8];
function streetAt(x,z){let best=null,d=1e9;for(const r of data.roads){if(!r.name)continue;for(let i=1;i<r.p.length;i++){const [ax,az]=r.p[i-1],[bx,bz]=r.p[i],vx=bx-ax,vz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1))),e=Math.hypot(x-ax-vx*t,z-az-vz*t);if(e<d){d=e;best=r.name}}}return{name:best,d}}
const partMiddle=p=>[(p.b[0]+p.b[3])/20,(p.b[1]+p.b[4])/20,(p.b[2]+p.b[5])/20];
function faceTowards(c){const dx=c[0]-camera.position.x,dz=c[2]-camera.position.z;yaw=Math.atan2(-dx,-dz);pitch=Math.max(-1.2,Math.min(1,Math.atan2(c[1]-camera.position.y,Math.hypot(dx,dz))));dirty=true;hereKey=''}
function herePlan(focus,seenPart,span){const W=300,H=210,c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.className='herePlan';const g=c.getContext('2d');g.scale(2,2);
 const s=W/span,X=x=>W/2+(x-focus[0])*s,Z=z=>H/2+(z-focus[1])*s;g.fillStyle='#22312d';g.fillRect(0,0,W,H);
 if(aerialImage){const k=aerialImage.width/width,l=aerialImage.height/height;g.globalAlpha=.75;g.drawImage(aerialImage,(focus[0]-span/2-bounds[0])*k,(focus[1]-span*H/W/2-bounds[2])*l,span*k,span*H/W*l,0,0,W,H);g.globalAlpha=1}
 const walls=(p,colour,w)=>{const v=p.v;g.strokeStyle=colour;g.lineWidth=w;g.beginPath();for(let i=0;i<v.length;i+=9){g.moveTo(X(v[i]/10),Z(v[i+2]/10));g.lineTo(X(v[i+3]/10),Z(v[i+5]/10));g.lineTo(X(v[i+6]/10),Z(v[i+8]/10));g.closePath()}g.stroke()};
 for(const p of photoInfo.parts){const m=partMiddle(p);if(p!==seenPart&&Math.abs(m[0]-focus[0])<span&&Math.abs(m[2]-focus[1])<span&&p.s.length)walls(p,'#f2c14e',2)}
 if(seenPart)walls(seenPart,'#ff5a3c',3.5);
 g.fillStyle='#6fd3e8';for(const st of data.photoStations){const p=stationPosition(st),x=X(p[0]),y=Z(p[1]);if(x<0||y<0||x>W||y>H)continue;g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillRect(-3,-3,6,6);g.restore()}
 const x=X(camera.position.x),y=Z(camera.position.z),a=Math.atan2(-Math.cos(yaw),-Math.sin(yaw)),half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);
 g.fillStyle='#ffffff33';g.beginPath();g.moveTo(x,y);g.arc(x,y,42,a-half,a+half);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,4,0,7);g.fill();
 const bar=span>150?50:10;g.fillStyle='#000a';g.fillRect(6,H-22,bar*s+16,17);g.fillStyle='#fff';g.fillRect(14,H-10,bar*s,2);g.font='10px sans-serif';g.fillText(bar+' m',14,H-13);g.fillText('N \u2191',W-24,14);return c}
function showHere(){const box=$('#herePanel'),dir=new THREE.Vector3();camera.updateMatrixWorld();camera.getWorldDirection(dir);
 const o=camera.position.toArray(),d=dir.toArray(),seen=sceneHit(dir),hit=partHit(photoInfo.parts,o,d),flying=mode==='fly';
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const link=(text,href)=>{const a=el('a',text);a.href=href;a.target='_blank';a.rel='noopener';return a};
 const credit=(id,line)=>{const c=photoInfo.credits[id]||{};if(c.own){line.append('Photograph by '+c.own+' (original not published)');return line}
  const who=el('span');who.innerHTML=c.a||'';line.append(link('Original photograph \u2197','https://commons.wikimedia.org/?curid='+id));if(c.a)line.append(' \u00b7 '+who.textContent.trim()+(c.l?', '+c.l:''));return line};
 const shown=!!(hit&&(!seen||hit.t<=seen.distance+.8));
 const g=camera.position.y-terrain(o[0],o[2]),reach=seen&&seen.distance<400?seen.distance:Math.min(250,g/Math.max(.15,-d[1]));
 const focus=flying?[o[0]+d[0]*reach,o[2]+d[2]*reach]:[o[0],o[2]],street=streetAt(...focus);
 const out=[el('small',flying?'LOOKING OVER':'WHERE YOU ARE'),el('h2',street.name?(street.d>14?'Near ':'')+street.name:'Old town')];
 out.push(el('p',(flying?Math.round(g)+' m above the ground':'Ground '+(terrain(o[0],o[2])+400).toFixed(1)+' m above sea level')+', facing '+compassName(yaw)));
 const moonText=SC.moonText?.();if(moonText)out.push(el('p','Moon now: '+moonText));
 out.push(el('small','IN THE CENTRE OF YOUR VIEW'));
 if(shown){const p=hit.part;out.push(el('h3',p.n),el('p',Math.round(hit.t)+' m away'+(p.h?', wall about '+p.h+' m high':'')));
  if(p.t){const i=el('img',null,'hereBig');i.src=root+p.t;i.alt='Picture used on '+p.n;out.push(el('p','The picture on this wall:'),i)}
  if(!p.s.length)out.push(el('p','Stone or plaster sampled from a photograph; see the photo credits.'));
  for(const id of p.s)out.push(credit(id,el('p')))}
 else if(!seen)out.push(el('p','Open sky.'));
 else{const up=seen.face&&Math.abs(seen.face.normal.y)>.45;out.push(el('p',up?'Roof or ground: from the Bavarian survey aerial picture or a sampled material.':'No photograph of this surface: shared house pieces, sampled stone or an estimated shape.'))}
 out.push(el('small','PLAN'),herePlan(focus,shown?hit.part:null,flying?Math.max(120,Math.min(400,g*2)):70),el('p','White: you and your view. Gold: walls with a photograph. Red: the one in view. Blue: where a photograph was taken.'));
 const names=new Set(shown?[hit.part.n]:[]),around=photoInfo.parts.filter(p=>p.s.length&&p.t).map(p=>({p,m:partMiddle(p)})).map(v=>({...v,r:Math.hypot(v.m[0]-focus[0],v.m[2]-focus[1])}))
  .filter(v=>v.r<(flying?70:35)).sort((a,b)=>a.r-b.r).filter(v=>!names.has(v.p.n)&&names.add(v.p.n)).slice(0,6);
 if(around.length){out.push(el('small','PHOTOGRAPHS AROUND '+(flying?'THERE':'YOU')+' \u2013 CLICK TO FACE ONE'));const grid=el('div',null,'hereGrid');
  for(const v of around){const b=el('button'),i=el('img');i.src=root+v.p.t;i.alt='';b.append(i,el('span',v.p.n+' \u00b7 '+Math.round(v.r)+' m'));b.onclick=()=>faceTowards(v.m);grid.append(b)}out.push(grid)}
 const near=data.photoStations.map(s=>{const p=stationPosition(s),dx=p[0]-o[0],dz=p[1]-o[2],r=Math.hypot(dx,dz);return{s,r,ahead:(dx*d[0]+dz*d[2])/(r*Math.hypot(d[0],d[2])||1)}})
  .filter(v=>v.r<60&&(v.r<15||v.ahead>.5)).sort((a,b)=>a.r-b.r).slice(0,3);
 if(near.length){out.push(el('small','STAND WHERE A PHOTOGRAPH WAS TAKEN'));
  for(const v of near){const b=el('button',v.s.label+' \u00b7 '+Math.round(v.r)+' m');b.onclick=()=>{jumpStation(v.s);hereKey=''};out.push(b)}}
 if(flying){out.push(el('small','THE SURVEY BEHIND THE TOWN'),el('p','Ground heights, building shapes and the aerial picture are open data of the Bavarian survey office (CC BY 4.0); streets and walls are from OpenStreetMap.'));
  for(const [t,u] of [['Terrain model, 1 m (DGM1)','https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=dgm1'],['Building models (LoD2)','https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2'],['Aerial pictures (DOP20)','https://geodatenonline.bayern.de/geodatenonline/seiten/wms_dop20cm'],['OpenStreetMap','https://www.openstreetmap.org/copyright']]){const l=el('p');l.append(link(t+' \u2197',u));out.push(l)}}
 const foot=el('p');foot.append(link('All photo credits','photo-credits.html'));out.push(foot);
 const top=box.scrollTop;box.replaceChildren(...out);box.scrollTop=top}
async function toggleHere(open){hereOpen=open;$('#herePanel').hidden=$('#hereMark').hidden=!open;$('#photoHere').classList.toggle('active',open);clearInterval(hereTimer);if(!open)return;
 if(!photoInfo){$('#herePanel').textContent='Loading photograph list…';try{photoInfo=await(await fetch(root+'photo-info.json',{cache:'no-cache'})).json()}catch{$('#herePanel').textContent='The photograph list could not be loaded.';return}}
 hereKey='';const tick=()=>{if(!ready||keys.size||drag)return;const k=[...camera.position.toArray(),yaw,pitch].map(v=>v.toFixed(2)).join()+mode;if(k!==hereKey){hereKey=k;showHere()}};tick();hereTimer=setInterval(tick,500)}
//</photohere>
function updateLoop(now){requestAnimationFrame(updateLoop);let dt=Math.min(software?.35:.15,(now-lastFrame)/1000);lastFrame=now;if(!ready)return;let moving=!!(routeState?.playing||keys.size||drag);if(moving!==wasMoving){dirty=true;wasMoving=moving}if(keys.size){if(routeState?.playing)stopRoute(false);movement(dt)}else updateRoute(dt);updateCamera();if(now-lastGuide>250){updateGuide();lastGuide=now}animateGuide(dt);updateStreetNames();if(now-lastStream>350){streamSheets();lastStream=now}if(SC.tick(now))dirty=true;if(renderer){if(dirty||now-lastDraw>1900){renderer.render(scene,camera);dirty=false;lastDraw=now}}else if(dirty&&now-lastDraw>120){drawSoftware();lastDraw=now;dirty=false}
 if(now-lastMap>120){drawMap();lastMap=now}}
let lastFrame=performance.now(),wasMoving=false;requestAnimationFrame(updateLoop);
function bindUI(){
 $('#photoHere').onclick=()=>toggleHere(!hereOpen);
 $('#names').onclick=()=>setStreetNames((nameStyle+1)%NAME_STYLES.length);
 $('#surfaceLayer').onchange=e=>selectSurface(e.target.value);$('#fly').onclick=toFly;$('#walk').onclick=toWalk;$('#home').onclick=overview;$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
 $('#info').onclick=()=>$('#infoDialog').showModal();$('#closeInfo').onclick=()=>$('#infoDialog').close();
 $('#mapHide').onclick=()=>{$('#mapPanel').hidden=true;$('#mapShow').hidden=false};$('#mapShow').onclick=()=>{$('#mapPanel').hidden=false;$('#mapShow').hidden=true};$('#collapse').onclick=()=>{$('#places').hidden=true;$('#expand').hidden=false};$('#expand').onclick=()=>{$('#places').hidden=false;$('#expand').hidden=true};
 $('#mapZoom').onclick=()=>{mapZoomed=!mapZoomed;$('#mapZoom').textContent=mapZoomed?'Zoom out':'Zoom in';drawMap()};map.addEventListener('click',clickMap);
 $('#closeRoute').onclick=()=>stopRoute(true);$('#routePick').onchange=e=>setRoute(+e.target.value);$('#reverse').onclick=()=>setRoute(routeIndex,!routeReversed);
 $('#play').onclick=()=>{if(!routeState)return;if(routeState.playing){routeState.playing=false;$('#routePanel').classList.remove('playing');$('#play').textContent='Resume'}else startRoute()};
 $('#stop').onclick=()=>{if(!routeState)return;routeState.playing=false;routeState.d=0;routeState.selected=true;routePose(0);$('#play').textContent='Start walk';refreshRouteStats();drawProfile()};
 $('#routeProgress').oninput=e=>{if(!routeState)return;routeState.selected=true;routeState.playing=false;$('#routePanel').classList.remove('playing');routeState.d=+e.target.value/1000*routeState.total;routePose(routeState.d);refreshRouteStats();drawProfile();if(routeState.d>=routeState.total-.01){updateSelection(routeState.to);$('#play').textContent='Walk again'}else if(routeState.d<.01){updateSelection(routeState.from);$('#play').textContent='Start walk'}else {$('#play').textContent='Resume'}};
 document.addEventListener('change',e=>{if(e.target.matches?.('select,input[type=range]'))e.target.blur()});
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code)){e.preventDefault();keys.add(e.code)}});
 document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
 canvas.addEventListener('pointerdown',e=>{if(!ready)return;if(routeState?.playing){routeState.playing=false;$('#routePanel').classList.remove('playing');$('#play').textContent='Resume'}drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);document.activeElement?.blur?.()});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;roll=0;yaw-=(e.clientX-drag.x)*.004;pitch=clamp(pitch-(e.clientY-drag.y)*.003,-1.35,1.26);drag={x:e.clientX,y:e.clientY};dirty=true});
 canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();camera.fov=clamp(camera.fov+Math.sign(e.deltaY)*3,26,82);camera.updateProjectionMatrix();dirty=true},{passive:false});
 $$('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)});
 const placeOrder=[0,1,2,3,10,4,12,11,5,6,7,8,9];placeOrder.filter(i=>i<data.locs.length).forEach(i=>{let l=data.locs[i],b=document.createElement('button');b.dataset.loc=i;b.className='place';let dot=document.createElement('i'),div=document.createElement('div'),name=document.createElement('b'),small=document.createElement('small');name.textContent=l.name;small.textContent=l.desc;div.append(name,small);b.append(dot,div);b.addEventListener('click',()=>{jump(i,false);if(innerWidth<600){$('#places').hidden=true;$('#expand').hidden=false}});$('#placeList').append(b)});
 data.routes.forEach((r,i)=>{let o=document.createElement('option');o.value=i;o.textContent=data.locs[r.from].name+' → '+data.locs[r.to].name;$('#routePick').append(o)});
}
// decoded and turned over off the drawing thread; .src is kept because other code asks a picture where it came from
async function bitmapLoad(url){url=smaller(url);const r=await fetch(url);if(!r.ok)throw Error(url);
 const im=await createImageBitmap(await r.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
 im.src=new URL(url,location.href).href;return im}
// one full-size sheet is handed to the graphics card per frame
let sheetTurn=Promise.resolve();
const nextFrame=()=>new Promise(requestAnimationFrame);
async function imageLoad(url){url=smaller(url);return new Promise((res,rej)=>{let i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url})}
async function init(){try{
 let [d,t,o,b,im,mask,corridor]=await Promise.all([(await get('town-data-v23.json')).json(),(await get('terrain-delta.bin')).arrayBuffer(),(await get('occupancy.bin')).arrayBuffer(),(await get('buildings-delta.json')).json().then(fromDifferences),imageLoad(root+'aerial.jpg'),imageLoad(root+'roadmask.png'),(await get('corridor-surfaces-v23.json')).json()]);corridorData=corridor;
 if(software){try{let im=await imageLoad(root+'corridor/market-paving-mask.png'),c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);marketMaskPixels={width:c.width,height:c.height,pixels:g.getImageData(0,0,c.width,c.height).data};}catch(e){console.warn('Market paving mask unavailable',e);}}
 if(software){try{let im=await imageLoad(root+'corridor/street-shadow.png'),c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);streetShadow={width:c.width,height:c.height,pixels:g.getImageData(0,0,c.width,c.height).data};}catch(e){console.warn('Shadow texture unavailable',e);}}
 if(software){try{let im=await imageLoad(root+'plonlein-v18/street-shadow.png'),c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);plonShadow={width:c.width,height:c.height,pixels:g.getImageData(0,0,c.width,c.height).data};}catch(e){console.warn('Plonlein shadow fallback',e)}}
 data=d;bounds=d.bounds;width=d.width;height=d.height;DEM=new Uint16Array(t);for(let j=0;j<height;j++)for(let i=1,p=j*width+1;i<width;i++,p++)DEM[p]+=DEM[p-1]; /* stored as differences along each row */occ=new Uint8Array(o);if(DEM.length!==width*height||occ.length*8<width*height)throw Error('Elevation or occupancy raster dimensions do not match');
 aerialImage=im;let c=document.createElement('canvas');c.width=512;c.height=576;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,c.width,c.height);aerialSample=g.getImageData(0,0,c.width,c.height).data;
 let m=document.createElement('canvas');m.width=width;m.height=height;let mg=m.getContext('2d',{willReadFrequently:true});mg.drawImage(mask,0,0,width,height);maskPixels=mg.getImageData(0,0,width,height).data;
 $('#loadText').textContent='Building '+d.buildingCount.toLocaleString()+' surveyed roof and wall models…';
 await new Promise(requestAnimationFrame);makeTerrain();makeBuildings(b);makeWalls();mergeStatic();bindUI();$('#counts').textContent=d.buildingCount.toLocaleString()+' mapped buildings · 1 m terrain';
 ready=true;SC.init({scene,camera,renderer:software?null:renderer,position,terrain,wallDistance,occupied,data:()=>data,mode:()=>mode,turn:(y,p)=>{yaw=y;pitch=p;roll=0},walk:()=>setMode('walk'),stop:()=>{stopRoute(false);keys.clear()},goPlace:i=>jump(i,false),invalidate:()=>{dirty=true},version:'51b29d15'});overview();loadTownTrees();try{const k=+localStorage.getItem('streetNames');if(k>0&&k<4)setStreetNames(k)}catch{}$('#loading').hidden=true;drawMap();dirty=true;if(document.body.dataset.start==='marktplatz'){jump(0,false);position.set(82.7,terrain(82.7,60)+1.72,60);yaw=0;pitch=.1;camera.fov=68;camera.updateProjectionMatrix();$('#surfaceLayer').value='photos';selectSurface('photos')}else if(document.body.dataset.start==='plonlein'){jump(1,false);$('#surfaceLayer').value='guide';selectSurface('guide')}else selectSurface($('#surfaceLayer').value);
 }catch(e){console.error(e);$('#loadText').textContent='Could not open the mapped town. The original model and Photo scans are still available.';let a=document.createElement('a');a.href='legacy.html';a.textContent='Return to the original model';$('#loading').append(a)}}
init();

/*relief-v24*/async function loadRelief24(){
 const base=root+'relief-v24/';
 const read=async path=>{const r=await fetch(base+path);if(!r.ok)throw Error(path);return r};
 const gl=await (await read('model.gltf')).json();
 const data=await (await read(gl.buffers[0].uri)).arrayBuffer();
 if(data.byteLength!==gl.buffers[0].byteLength)throw Error('Incomplete relief geometry');
 function accessor(id){
   const a=gl.accessors[id],b=gl.bufferViews[a.bufferView];
   const type=a.componentType===5123?Uint16Array:Float32Array;
   return new type(data,b.byteOffset,b.byteLength/type.BYTES_PER_ELEMENT);
 }
 const parts=gl.meshes[0].primitives.filter(q=>!['road','shops','arcade','arch'].includes(gl.materials[q.material].name)).map(part=>{
   const pos=accessor(part.attributes.POSITION),uv=accessor(part.attributes.TEXCOORD_0),indices=accessor(part.indices);
   const mat=gl.materials[part.material],pbr=mat.pbrMetallicRoughness;
   const uri=gl.images[gl.textures[pbr.baseColorTexture.index].extensions.EXT_texture_webp.source].uri;
   const m=imageMaterial(base+uri,'photomap');
   m.transparent=true;m.opacity=pbr.baseColorFactor[3];m.alphaTest=.035;m.depthWrite=false;
   m.polygonOffsetFactor=mat.name==='arch'?-3:-2;
   if(mat.name==='fork'){m.transparent=false;m.depthWrite=true;m.polygonOffset=false;}
   const p=new Float32Array(indices.length*3),u=new Float32Array(indices.length*2);
   indices.forEach((j,i)=>{
     if(j>=pos.length/3)throw Error('Bad preview index');
     p.set(pos.subarray(3*j,3*j+3),3*i);u[2*i]=uv[2*j];u[2*i+1]=1-uv[2*j+1];
   });
   return [{positions:p,uv:u},m];
 });
 for(const [geom,mat] of parts)finalize(geom,mat,false,'photo-replacement');
 dirty=true;
}
/*end relief-v24*/
//<speed>
// index.html?stats : a small readout of frame rate and of each stall while walking, with what happened during it.
// Nothing is measured or shown without ?stats.
if(new URLSearchParams(location.search).has('stats')){
 const box=document.createElement('pre');
 box.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:99;margin:0;padding:8px 12px;background:#000c;color:#fff;font:12px/1.4 Consolas,monospace;border-radius:6px;pointer-events:none;white-space:pre';
 document.body.appendChild(box);
 let last=0,gl=null,sheets=0,sheetMs=0,long=[],frames=[],stalls=[],count=0,worst=0,shown=0;
 // pictures handed to the graphics card
 if(renderer){const give=renderer.initTexture.bind(renderer);renderer.initTexture=t=>{const a=performance.now();give(t);sheets++;sheetMs+=performance.now()-a}}
 // time the steps of the drawing loop one by one, so a stall can be blamed on one of them
 let steps={},scripts=[];
 const timed=(name,f)=>function(...a){const t=performance.now();try{return f.apply(this,a)}finally{const d=performance.now()-t;if(d>(steps[name]||0))steps[name]=d}};
 try{movement=timed('movement',movement)}catch(e){}
 try{updateRoute=timed('updateRoute',updateRoute)}catch(e){}
 try{updateCamera=timed('updateCamera',updateCamera)}catch(e){}
 try{updateGuide=timed('updateGuide',updateGuide)}catch(e){}
 try{animateGuide=timed('animateGuide',animateGuide)}catch(e){}
 try{updateStreetNames=timed('updateStreetNames',updateStreetNames)}catch(e){}
 try{streamSheets=timed('streamSheets',streamSheets)}catch(e){}
 try{drawMap=timed('drawMap',drawMap)}catch(e){}
 try{showHere=timed('showHere',showHere)}catch(e){}
 if(renderer){renderer.render=timed('draw',renderer.render.bind(renderer))}
 try{SC.tick=timed("scene",SC.tick.bind(SC))}catch(e){}
 // Edge and Chrome can say which script held up a frame
 try{new PerformanceObserver(l=>{for(const e of l.getEntries()){for(const c of e.scripts||[])scripts.push(c);}}).observe({type:'long-animation-frame'})}catch(e){}
 const settings=()=>[document.querySelector('#names')?.textContent,...[...document.querySelectorAll('header select, header button, nav button, nav select')].filter(b=>!b.hidden).map(b=>b.tagName==='SELECT'?b.selectedOptions[0]?.textContent:/Sound|History|Ton|Geschichte/.test(b.textContent)?b.textContent.trim():b.id==='photoHere'&&b.classList.contains('active')?'Photo info on':'').filter(Boolean)].join(' | ');
 // anything that held the page for more than 50 ms, whether or not it was a drawing step
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())long.push(e.duration)}).observe({entryTypes:['longtask']})}catch(e){}
 const tick=now=>{requestAnimationFrame(tick);
  const gap=now-last;last=now;
  if(gap>0&&gap<1000&&document.visibilityState==='visible'){
   frames.push(gap);if(frames.length>240)frames.shift();
   const usual=[...frames].sort((a,b)=>a-b)[frames.length>>1];
   if(frames.length>30&&gap>Math.max(28,usual*1.9)){count++;worst=Math.max(worst,gap);
    const slow=Object.entries(steps).filter(q=>q[1]>20).sort((a,b)=>b[1]-a[1]).slice(0,2).map(q=>`${q[0]} ${q[1].toFixed(0)} ms`).join(', ');
    const who=scripts.filter(c=>c.duration>20).sort((a,b)=>b.duration-a.duration).slice(0,2).map(c=>`${c.sourceFunctionName||c.invoker} ${(c.sourceURL||'').split('/').pop().split('?')[0]} ${c.duration.toFixed(0)} ms`).join(', ');
    const why=(slow?` in ${slow}`:'')+(who?` by ${who}`:'')+(sheets?` ${sheets} picture(s) ${sheetMs.toFixed(0)} ms`:'')+(long.length?` page busy ${Math.max(...long).toFixed(0)} ms`:'');
    stalls.unshift(`${new Date().toLocaleTimeString()}  ${gap.toFixed(0)} ms  ${mode} ${camera.position.x.toFixed(0)},${camera.position.z.toFixed(0)}${why||'  (nothing of ours: graphics card or another program)'}`);
    stalls.length=Math.min(stalls.length,8)}
   sheets=0;sheetMs=0;long=[];steps={};scripts=[];
   if(now-shown>500&&frames.length>10){shown=now;const mean=frames.reduce((a,b)=>a+b,0)/frames.length;
    box.textContent=`${(1000/mean).toFixed(0)} frames a second   stalls: ${count}   worst: ${worst.toFixed(0)} ms\n${settings()}`+(stalls.length?'\n'+stalls.join('\n'):'')}
  }
 };
 requestAnimationFrame(tick);
}
//</speed>
