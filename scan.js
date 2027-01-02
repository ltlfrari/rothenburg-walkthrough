import * as THREE from './vendor/three.module.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], V=a=>new THREE.Vector3(...a), target=$('#renderTarget');
const clusterNames=['plonlein-0','marktplatz-0','marktplatz-1'];
const clusters={};let area='plonlein', current=null, mode='filled', serial=0, loaded=[], pointData=null, drag=null, keys=new Set(), needsDraw=true, combined=false;
const scene=new THREE.Scene();scene.background=null;
const camera=new THREE.PerspectiveCamera(48,1,.02,3000);
let renderer,ctx,canvas,software=false;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x91aabd,0);canvas=renderer.domElement;target.append(canvas)}
catch(e){software=true;canvas=document.createElement('canvas');canvas.setAttribute('aria-label','3D photogrammetry reconstruction');target.append(canvas);ctx=canvas.getContext('2d')}
$('#renderMode').textContent=software?'Software 3D preview':'Interactive 3D reconstruction';
let backdrop=$('#referenceBackdrop');let group=new THREE.Group();scene.add(group);
let currentAsset=null,fusedAsset=null,walk=null,walkLoad=0;let cloud=null;let width=1,height=1;let refAspect=1.33;let baseFov=48;
const file=(cl,path)=>'scans/'+cl+'/'+path;
function size(){
 const r=target.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);camera.aspect=width/height;
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov/2))*Math.max(1,refAspect/camera.aspect)));
 camera.updateProjectionMatrix();
 if(software){canvas.width=Math.round(width);canvas.height=Math.round(height)}
 else renderer.setSize(width,height);
 needsDraw=true;
}
new ResizeObserver(size).observe(target);
const get=async url=>{const r=await fetch(url);if(!r.ok)throw new Error('Could not load '+url);return r};
const assetCache=new Map(),pointCache=new Map();
async function readAsset(cl,v){
 const key=cl+'/'+v.id;if(assetCache.has(key))return assetCache.get(key);
 const promise=(async()=>{
 const [b,img]=await Promise.all([(await get(file(cl,v.geometry))).arrayBuffer(),new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=file(cl,v.photo)})]);
 const h=new Uint32Array(b,0,3),n=h[0],count=h[1],measured=h[2];
 if(!n||!count||12+32*n+4*count!==b.byteLength)throw new Error('Invalid surface mesh');
 const raw=new Float32Array(b,12,n*8),idx=new Uint32Array(b,12+n*32,count);
 const pos=new Float32Array(n*3),uv=new Float32Array(n*2),colors=new Float32Array(n*3);
 for(let i=0;i<n;i++){pos.set(raw.subarray(i*8,i*8+3),i*3);uv.set(raw.subarray(i*8+3,i*8+5),i*2);colors.set(raw.subarray(i*8+5,i*8+8),i*3)}
 const texture=new THREE.Texture(img);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(new THREE.BufferAttribute(idx,1));geometry.computeBoundingSphere();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));mesh.frustumCulled=false;
 return {mesh,geometry,pos,uv,colors,idx,measured,img,v,cl};
 })();assetCache.set(key,promise);return promise;
}
async function readCloud(cl){if(!pointCache.has(cl))pointCache.set(cl,(async()=>{const b=await (await get(file(cl,'cloud.bin'))).arrayBuffer();let a=new Float32Array(b);const n=a.length/6,pos=new Float32Array(n*3),col=new Float32Array(n*3);for(let i=0;i<n;i++){pos.set(a.subarray(i*6,i*6+3),i*3);col.set(a.subarray(i*6+3,i*6+6),i*3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));return {pos,col,obj:new THREE.Points(g,new THREE.PointsMaterial({size:0.11,vertexColors:true,sizeAttenuation:true}))}})());return pointCache.get(cl)}
function updateMeshes(){
 group.clear();if(mode==='cloud'){if(pointData)group.add(pointData.obj)}
 else for(const a of displayedAssets()){a.geometry.setDrawRange(0,mode==='measured'?a.measured:a.idx.length);group.add(a.mesh)}
 needsDraw=true;
 const hints={fusion:'One shared textured surface reconstructed from multiple overlapping photographs. Use Walk the scan or explore freely. Some unobserved areas remain incomplete.',filled:'Verified and locally interpolated photo surfaces. The optional original-photo backdrop fades away when you move, exposing all scan gaps.',measured:'Only triangles supported by multi-view depth matching are shown, with no gap interpolation.',cloud:'Original triangulated feature points from structure-from-motion. These are real matched 3D features, not a surface model.'};
 $('#modeHint').textContent=hints[mode];if(current){const m=clusters[current.cl].fusion;$('#viewMeta').textContent=mode==='fusion'&&m?m.faces.toLocaleString()+' fused textured triangles · '+m.sourceViews+' overlapping views':current.v.measuredFaces.toLocaleString()+' matched-surface triangles · '+current.v.faces.toLocaleString()+' with interpolation'};$('#backdrop').disabled=mode!=='filled';$('#combine').disabled=mode!=='filled';$('#scanWalk').disabled=!current||!clusters[current.cl].fusion;
}
function displayedAssets(){return mode==='fusion'?(fusedAsset?[fusedAsset]:[]):loaded}
function resetPose(){
 if(!current)return;const v=current.v;camera.position.copy(V(v.position));camera.up.copy(V(v.up));camera.lookAt(V(v.target));refAspect=v.aspect;baseFov=v.fov;size();needsDraw=true;
}
function viewCard(cl,v){
 const btn=document.createElement('button');btn.className='viewcard';btn.dataset.view=cl+'/'+v.id;const img=document.createElement('img');img.src=file(cl,v.photo);img.alt='';const div=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=v.label;s.textContent=v.faces.toLocaleString()+' triangles';div.append(b,s);btn.append(img,div);btn.onclick=()=>selectView(cl,v);return btn;
}
function showArea(next){
 area=next;$$('[data-area]').forEach(b=>b.classList.toggle('active',b.dataset.area===next));
 $('#areaTitle').textContent=area==='plonlein'?'Plönlein':'Marktplatz';
 $('#areaDescription').textContent=area==='plonlein'?'The famous fork and the sloping lane toward Kobolzeller Tor.':'Reconstructed portions of the Rathaus, Fleischhaus and Georgsbrunnen.';
 const relevant=Object.entries(clusters).filter(([k])=>k.startsWith(area));
 const list=$('#views');list.innerHTML='';let first=null;
 // Prioritize the Rathaus in Marktplatz and the classic Plönlein view.
 if(area==='marktplatz')relevant.sort((a,b)=>b[0].localeCompare(a[0]));
 for(const [cl,d] of relevant){for(const v of d.views){list.append(viewCard(cl,v));if(!first)first={cl,v}}}
 let n=relevant.reduce((a,c)=>a+c[1].registered,0),p=relevant.reduce((a,c)=>a+c[1].points,0);
 $('#areaStats').textContent=n+' registered camera views · '+p.toLocaleString()+' matched 3D features';
 if(first)selectView(first.cl,first.v);
}
async function selectView(cl,v){
 stopWalk();const token=++serial;current={cl,v};fusedAsset=null;currentAsset=null;$('#loading').hidden=false;$('#loading span').textContent='Loading reconstructed surfaces…';$('#viewTitle').textContent=v.label;
 $('#viewMeta').textContent=v.measuredFaces.toLocaleString()+' matched-surface triangles · '+v.faces.toLocaleString()+' with interpolation';
 $$('.viewcard').forEach(b=>b.classList.toggle('active',b.dataset.view===cl+'/'+v.id));
 $('#reference').src=file(cl,v.photo);backdrop.style.backgroundImage='url('+file(cl,v.photo)+')';
 try{const [one,points,fused]=await Promise.all([readAsset(cl,v),readCloud(cl),mode==='fusion'?readAsset(cl,clusters[cl].fusion):Promise.resolve(null)]);if(token!==serial)return;
 currentAsset=one;loaded=[one];pointData=points;fusedAsset=fused;resetPose();updateMeshes();$('#loading').hidden=true;
 if(mode==='filled'&&$('#combine').checked)await populateNearby(token);
 }catch(e){if(token===serial)$('#loading span').textContent='Unable to load this scan. Try another view.';console.error(e)}
}
async function populateNearby(token=serial){
 if(!current)return;
 const cl=current.cl;const first=await readAsset(cl,current.v);let others=clusters[cl].views.filter(v=>v.id!==current.v.id);const all=await Promise.all(others.map(v=>readAsset(cl,v).catch(()=>null)));
 if(token!==serial||!$('#combine').checked)return;
 loaded=[...all.filter(Boolean),first];updateMeshes();
}
$('#combine').onchange=async()=>{if(!current)return;if($('#combine').checked){await populateNearby()}else{loaded=[await readAsset(current.cl,current.v)];updateMeshes()}};
async function setMode(next){
 stopWalk();mode=next;$$('[data-mode]').forEach(x=>x.classList.toggle('active',x.dataset.mode===mode));
 if(next==='fusion'&&current&&!fusedAsset){const token=serial;$('#loading').hidden=false;$('#loading span').textContent='Loading the connected 3D reconstruction…';try{const f=await readAsset(current.cl,clusters[current.cl].fusion);if(token!==serial)return;fusedAsset=f;$('#loading').hidden=true;if(mode!=='fusion')return;}catch(e){console.error(e);$('#loading span').textContent='Unable to load the connected scan.';return}}
 updateMeshes()
}
$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function stopWalk(){walkLoad++;walk=null;$('#routePanel').hidden=true;$('#scanWalk').textContent='Walk the scan';needsDraw=true;}
function alignCamera(v){const qcam=new THREE.PerspectiveCamera();qcam.position.copy(V(v.position));qcam.up.copy(V(v.up));qcam.lookAt(V(v.target));return qcam.quaternion.clone()}
function applyWalk(t){
 if(!walk)return;const {nodes,curve}=walk;const f=THREE.MathUtils.clamp(t,0,1)*(nodes.length-1);const j=Math.min(nodes.length-2,Math.floor(f)),u=f-j;
 const q=alignCamera(nodes[j]).slerp(alignCamera(nodes[j+1]),u);camera.position.copy(curve.getPoint(t));camera.quaternion.copy(q);camera.up.copy(new THREE.Vector3(0,1,0));
 refAspect=nodes[j].aspect+(nodes[j+1].aspect-nodes[j].aspect)*u;baseFov=nodes[j].fov+(nodes[j+1].fov-nodes[j].fov)*u;
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov/2))*Math.max(1,refAspect/camera.aspect)));camera.updateProjectionMatrix();
 $('#routeProgress').value=Math.round(t*1000);$('#routePercent').textContent=Math.round(t*100)+'%';$('#viewTitle').textContent=nodes[u<.55?j:j+1].label;needsDraw=true
}
async function startWalk(reverse=false){
 if(!current)return;const cl=current.cl;
 await setMode('fusion');if(mode!=='fusion'||!fusedAsset||current.cl!==cl)return;
 const data=clusters[cl];let nodes=data.route.map(id=>data.views.find(v=>v.id===id)).filter(Boolean);if(reverse)nodes.reverse();if(nodes.length<2)return;
 const curve=new THREE.CatmullRomCurve3(nodes.map(v=>V(v.position)),false,'centripetal');const len=curve.getLength();
 walk={nodes,curve,reverse,t:0,paused:false,duration:Math.min(50,Math.max(8,len/1.8))};
 $('#routePanel').hidden=false;$('#routeTitle').textContent=cl==='plonlein-0'?(reverse?'Uphill through Plönlein':'Downhill through Plönlein'):cl==='marktplatz-1'?'Rathaus viewpoints':'Across the market square';
 $('#routePause').textContent='Pause';$('#scanWalk').textContent='Stop walk';applyWalk(0);
}
$('#scanWalk').onclick=()=>walk?stopWalk():startWalk();
$('#routePause').onclick=()=>{if(walk){if(walk.t>=1){walk.t=0;applyWalk(0)}walk.paused=!walk.paused;$('#routePause').textContent=walk.paused?'Resume':'Pause';needsDraw=true}};
$('#routeReverse').onclick=()=>{if(walk)startWalk(!walk.reverse)};
$('#routeStop').onclick=stopWalk;
$('#routeProgress').oninput=e=>{if(walk){walk.paused=true;walk.t=Number(e.target.value)/1000;$('#routePause').textContent='Resume';applyWalk(walk.t)}};

$$('[data-area]').forEach(b=>b.onclick=()=>showArea(b.dataset.area));
$('#backdrop').onchange=()=>{needsDraw=true};$('#reset').onclick=()=>{stopWalk();resetPose();$('#viewTitle').textContent=current?.v.label??''};$('#compare').onclick=()=>{$('#photoPanel').hidden=!$('#photoPanel').hidden;$('#compare').classList.toggle('active',!$('#photoPanel').hidden)};
$('#closePhoto').onclick=()=>{$('#photoPanel').hidden=true;$('#compare').classList.remove('active')};
$('#sources').onclick=()=>$('#sourceDialog').showModal();$('#closeSources').onclick=()=>$('#sourceDialog').close();
function move(dt){
 if(!current||!keys.size)return;if(walk)stopWalk();const forward=camera.getWorldDirection(new THREE.Vector3()),right=new THREE.Vector3().crossVectors(forward,camera.up).normalize();let speed=3.4*dt;
 if(keys.has('ShiftLeft'))speed*=2.5;
 if(keys.has('KeyW')||keys.has('ArrowUp'))camera.position.addScaledVector(forward,speed);
 if(keys.has('KeyS')||keys.has('ArrowDown'))camera.position.addScaledVector(forward,-speed);
 if(keys.has('KeyA')||keys.has('ArrowLeft'))camera.position.addScaledVector(right,-speed);
 if(keys.has('KeyD')||keys.has('ArrowRight'))camera.position.addScaledVector(right,speed);
 if(keys.has('KeyE'))camera.position.addScaledVector(camera.up,speed);
 if(keys.has('KeyQ'))camera.position.addScaledVector(camera.up,-speed);
 needsDraw=true;
}
document.addEventListener('keydown',e=>{if(document.activeElement?.tagName==='INPUT'||(['BUTTON','SELECT'].includes(document.activeElement?.tagName)&&e.code==='Space'))return;if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code)){e.preventDefault();keys.add(e.code)}});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
$$('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)});
canvas.onpointerdown=e=>{if(walk)stopWalk();drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;const fw=camera.getWorldDirection(new THREE.Vector3());fw.applyAxisAngle(camera.up,-dx*.003);const rt=new THREE.Vector3().crossVectors(fw,camera.up).normalize();fw.applyAxisAngle(rt,-dy*.003);if(Math.abs(fw.dot(camera.up))<.97){camera.lookAt(camera.position.clone().add(fw));needsDraw=true}};
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;needsDraw=true};
canvas.addEventListener('wheel',e=>{e.preventDefault();baseFov=THREE.MathUtils.clamp(baseFov+e.deltaY*.025,15,85);size()},{passive:false});
// A software renderer for systems where WebGL is disabled. It is intentionally
// simpler than the hardware renderer; it projects the same measured vertices.
let lastSoftware=0;
function project(pos){
 const arr=new Float32Array(pos.length);
 const m=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
 for(let j=0;j<pos.length;j+=3){let x=pos[j],y=pos[j+1],z=pos[j+2];let w=m[3]*x+m[7]*y+m[11]*z+m[15];arr[j]=(m[0]*x+m[4]*y+m[8]*z+m[12])/w*width*.5+width*.5;arr[j+1]=height*.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*height*.5;arr[j+2]=w}
 return arr;
}
function drawSoftware(fast){
 camera.updateMatrixWorld();
 ctx.clearRect(0,0,width,height);if(mode==='cloud'){ctx.fillStyle='#101d22';ctx.fillRect(0,0,width,height)}
 if(mode==='cloud'&&pointData){let p=project(pointData.pos),col=pointData.col;for(let j=0;j<p.length;j+=3){if(p[j+2]<.1||p[j]<-5||p[j]>width+5||p[j+1]<-5||p[j+1]>height+5)continue;ctx.fillStyle='rgb('+Math.round(col[j]*255)+','+Math.round(col[j+1]*255)+','+Math.round(col[j+2]*255)+')';ctx.fillRect(p[j],p[j+1],3.2,3.2)}return}
 if(fast){for(const a of displayedAssets()){let p=project(a.pos),order=[];for(let j=0;j<p.length;j+=6){if(p[j+2]<.1||p[j]<-5||p[j]>width+5||p[j+1]<-5||p[j+1]>height+5)continue;order.push(j)}order.sort((i,j)=>p[j+2]-p[i+2]);for(const j of order){ctx.fillStyle='rgb('+Math.round(a.colors[j]*255)+','+Math.round(a.colors[j+1]*255)+','+Math.round(a.colors[j+2]*255)+')';let r=Math.max(1.5,Math.min(7,55/p[j+2]));ctx.fillRect(p[j]-r,p[j+1]-r,r*2,r*2)}}return}
 // Draw the source photographic texture onto the individually projected
 // 3D triangles. Measured-only and filled modes use distinct index ranges.
 const faces=[];
 for(const a of displayedAssets()){let p=project(a.pos),end=mode==='measured'?a.measured:a.idx.length;for(let i=0;i<end;i+=3){let x=a.idx[i]*3,y=a.idx[i+1]*3,z=a.idx[i+2]*3;if(Math.min(p[x+2],p[y+2],p[z+2])<=.09)continue;let minx=Math.min(p[x],p[y],p[z]),maxx=Math.max(p[x],p[y],p[z]),miny=Math.min(p[x+1],p[y+1],p[z+1]),maxy=Math.max(p[x+1],p[y+1],p[z+1]);if(maxx<0||minx>width||maxy<0||miny>height||maxx-minx>width*1.5||maxy-miny>height*1.5)continue;faces.push({a,p,x,y,z,d:(p[x+2]+p[y+2]+p[z+2])/3})}}
 faces.sort((a,b)=>b.d-a.d);
 for(const f of faces){const {a,p,x,y,z}=f,iw=a.img.width,ih=a.img.height;
 let x1=p[x],y1=p[x+1],x2=p[y],y2=p[y+1],x3=p[z],y3=p[z+1];
 const u1=a.uv[x/3*2]*iw,v1=(1-a.uv[x/3*2+1])*ih,u2=a.uv[y/3*2]*iw,v2=(1-a.uv[y/3*2+1])*ih,u3=a.uv[z/3*2]*iw,v3=(1-a.uv[z/3*2+1])*ih;
 const den=(u1-u3)*(v2-v3)-(u2-u3)*(v1-v3);if(Math.abs(den)<.001)continue;
 const ma=((x1-x3)*(v2-v3)-(x2-x3)*(v1-v3))/den,mc=((x2-x3)*(u1-u3)-(x1-x3)*(u2-u3))/den,mb=((y1-y3)*(v2-v3)-(y2-y3)*(v1-v3))/den,md=((y2-y3)*(u1-u3)-(y1-y3)*(u2-u3))/den;
 const centerX=(x1+x2+x3)/3,centerY=(y1+y2+y3)/3;const expand=(x,y)=>{let dx=x-centerX,dy=y-centerY,n=Math.hypot(dx,dy)||1;return [x+.5*dx/n,y+.5*dy/n]};[x1,y1]=expand(x1,y1);[x2,y2]=expand(x2,y2);[x3,y3]=expand(x3,y3);
 ctx.save();ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.closePath();ctx.clip();ctx.setTransform(ma,mb,mc,md,p[z]-ma*u3-mc*v3,p[z+1]-mb*u3-md*v3);ctx.drawImage(a.img,0,0);ctx.restore();
 }
}
function updateBackdrop(){
 if(!current){backdrop.style.opacity=0;return}
 const v=current.v;const origin=V(v.position),look=V(v.target).sub(origin).normalize(),forward=camera.getWorldDirection(new THREE.Vector3());
 const moveDist=camera.position.distanceTo(origin),angle=Math.acos(THREE.MathUtils.clamp(look.dot(forward),-1,1));
 const opacity=mode==='filled'&&$('#backdrop').checked?THREE.MathUtils.clamp(1-Math.max(moveDist/.65,angle/.043),0,1):0;
 let h=height*Math.tan(THREE.MathUtils.degToRad(v.fov/2))/Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
 backdrop.style.backgroundSize=(h*v.aspect)+'px '+h+'px';backdrop.style.opacity=opacity;
 $('#renderMode').textContent=(software?'Software 3D preview':'Interactive 3D')+(opacity>.05?' · reference backdrop':'');
}
let last=performance.now(),wasMoving=false;
function frame(now){let dt=Math.min(.06,(now-last)/1000);last=now;move(dt);if(walk&&!walk.paused){walk.t=Math.min(1,walk.t+dt/walk.duration);applyWalk(walk.t);if(walk.t===1){walk.paused=true;$('#routePause').textContent='Replay';}}const moving=!!drag||keys.size>0||!!(walk&&!walk.paused);if(wasMoving&&!moving)needsDraw=true;wasMoving=moving;
 if(needsDraw&&(!software||!moving||now-lastSoftware>65)){needsDraw=false;updateBackdrop();if(software){drawSoftware(moving);lastSoftware=now}else renderer.render(scene,camera)}
 requestAnimationFrame(frame)
}
size();requestAnimationFrame(frame);
(async()=>{
 try{
 const meta=await Promise.all(clusterNames.map(async c=>[c,await (await get(file(c,'scan.json'))).json()]));
 for(const [k,d] of meta)if(d.views?.length)clusters[k]=d;
 const credit=await (await get('scans/credits.json')).json();
 const ul=document.createElement('ul');for(const c of credit){const li=document.createElement('li'),a=document.createElement('a');a.href=c.source;a.target='_blank';a.rel='noopener';a.textContent=c.title;li.append(a,document.createTextNode(' — '+c.author+' · '+c.license));ul.append(li)}$('#credits').append(ul);
 const params=new URLSearchParams(location.search),requested=params.get('area'),view=params.get('view');
 showArea(requested==='marktplatz'?'marktplatz':'plonlein');
 if(view){for(const [cl,d] of Object.entries(clusters)){const v=d.views.find(x=>x.id===view);if(v&&cl.startsWith(area)){selectView(cl,v);break}}}
 }catch(e){console.error(e);$('#loading span').textContent='The reconstructed scans could not be loaded.'}
})();
