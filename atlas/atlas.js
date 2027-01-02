import {decodeSPZ} from './decode.js';
const $=s=>document.querySelector(s),poster=$('#poster'),canvas=$('#splat'),status=$('#status'),launch=$('#launch'),walk=$('#walk'),viewer=$('#viewer'),walkControls=$('#walkControls');
const stations=[{t:0,eye:[13.7,2,-2],at:[-15,4,2],name:'Approaching Plönlein',poster:'approach'},{t:.56,eye:[5,2,-1.5],at:[-15,5,-1],name:'Along the street',poster:'middle'},{t:1,eye:[-2,2,-1],at:[-15,5,-1],name:'The fork at Plönlein',poster:'fork'}];
let t=0,yaw=0,pitch=0,ready=false,renderer=null,scheduled=false,tab='atlas',drag=null,sampled=false,playing=null,loadingFrames=false;
const framePaths=Array.from({length:41},(_,i)=>'atlas/frames/frame'+String(i).padStart(2,'0')+'.webp');
const play=$('#play');
function pauseWalk(){if(playing!==null){clearInterval(playing);playing=null;}play.textContent='Play reconstructed walk'}
play.onclick=async()=>{if(playing!==null){pauseWalk();return}if(loadingFrames)return;
 if(!ready){sampled=true;loadingFrames=true;play.disabled=true;play.textContent='Loading walk…';status.textContent='Loading 41 rendered camera positions…';
 try{await Promise.all(framePaths.map(src=>new Promise((ok,fail)=>{let im=new Image();im.onload=ok;im.onerror=fail;im.src=src;})))}catch(e){status.textContent='Some walk frames could not load; try again.';loadingFrames=false;play.disabled=false;play.textContent='Play reconstructed walk';return}
 loadingFrames=false;play.disabled=false;walkControls.hidden=false;$('#walkHelp').textContent='Scrub along 41 rendered camera positions.';$('#renderType').textContent='Pre-rendered 3D camera walk';status.textContent='41 actual renders of the same splat model.'}
 if(t>=.999)t=0;play.textContent='Pause walk';update();playing=setInterval(()=>{if(t>=.999){pauseWalk();return}move(.025)},140);
};
function nearest(){return stations.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b)}
function camera(){let a=stations[0],b=stations[1];if(t>=b.t){a=b;b=stations[2]}
 const v=(t-a.t)/(b.t-a.t),mix=(p,q)=>p.map((x,i)=>x+(q[i]-x)*v),eye=mix(a.eye,b.eye),at=mix(a.at,b.at),base=at.map((x,i)=>x-eye[i]);
 const ang=Math.atan2(base[2],base[0])+yaw,el=Math.atan2(base[1],Math.hypot(base[0],base[2]))+pitch;
 const f=[Math.cos(el)*Math.cos(ang),Math.sin(el),Math.cos(el)*Math.sin(ang)],r=normalize([-f[2],0,f[0]]),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 return {eye,f,r,u}}
function normalize(a){const l=Math.hypot(...a);return a.map(x=>x/l)}
function update(){walk.value=t;const current=nearest();$('#viewName').textContent=current.name;
 document.querySelectorAll('[data-position]').forEach(b=>{let s=Number(b.dataset.position)===current.t;b.classList.toggle('selected',s);b.setAttribute('aria-pressed',String(s))});
 if(!ready){poster.src=sampled?framePaths[Math.min(40,Math.round(t*40))]:'atlas/'+current.poster+'.webp';return}
 if(!scheduled&&tab==='atlas'){scheduled=true;requestAnimationFrame(()=>{scheduled=false;try{renderer.draw(camera());}catch(e){fallback(e);}})}
}
function move(d){t=Math.max(0,Math.min(1,t+d));update()}
function reset(){yaw=0;pitch=0;update()}
function fallback(e){console.warn('Atlas viewer:',e);ready=false;canvas.hidden=true;poster.hidden=false;walkControls.hidden=!sampled;launch.disabled=false;launch.textContent='Retry live 3D';$('#renderType').textContent='Rendered from the Atlas 3D draft';status.textContent='Live WebGL unavailable. Play the rendered walk or select a viewpoint.';update()}
document.querySelectorAll('[data-position]').forEach(b=>b.onclick=()=>{pauseWalk();t=+b.dataset.position;reset()});
walk.oninput=()=>{pauseWalk();t=+walk.value;update()};$('#nextStep').onclick=()=>move(.045);$('#backStep').onclick=()=>move(-.045);$('#reset').onclick=reset;
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus()});
canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw=Math.max(-.34,Math.min(.34,yaw+(e.clientX-drag.x)*.003));pitch=Math.max(-.21,Math.min(.21,pitch+(e.clientY-drag.y)*.003));drag={x:e.clientX,y:e.clientY};update()});
canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','s','a','d'].includes(e.key)){e.preventDefault();if(e.key==='ArrowUp'||e.key==='w')move(.035);else if(e.key==='ArrowDown'||e.key==='s')move(-.035);else{yaw=Math.max(-.34,Math.min(.34,yaw+((e.key==='ArrowLeft'||e.key==='a')?-.06:.06)));update()}}});
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else viewer.requestFullscreen?.()};
const ro=new ResizeObserver(()=>update());ro.observe(viewer);
function selectView(which){pauseWalk();tab=which;$('#atlasView').hidden=which!=='atlas';$('#mappedView').hidden=which!=='mapped';$('#atlasTab').setAttribute('aria-pressed',String(which==='atlas'));$('#mappedTab').setAttribute('aria-pressed',String(which==='mapped'));if(which==='mapped'){let frame=$('#mappedFrame');if(!frame.src)frame.src=frame.dataset.src}else update()}
$('#atlasTab').onclick=()=>selectView('atlas');$('#mappedTab').onclick=()=>selectView('mapped');
launch.onclick=async()=>{if(ready)return;pauseWalk();launch.disabled=true;launch.textContent='Loading 3D…';status.textContent='Loading 8.6 MB model…';
 try{
  if(!window.DecompressionStream)throw Error('Gzip decoding unavailable');
  let gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL2 unavailable');
  const response=await fetch('atlas/plonlein-draft.spz');if(!response.ok)throw Error('Model download failed');
  const compressed=await response.arrayBuffer();status.textContent='Decoding 524,288 Gaussian splats…';
  const raw=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const model=decodeSPZ(raw);renderer=setupRenderer(gl,model);ready=true;canvas.hidden=false;poster.hidden=true;walkControls.hidden=false;
  renderer.draw(camera());$('#walkHelp').textContent='Drag to look around · arrows to move or turn.';launch.textContent='3D active';$('#renderType').textContent='Live Gaussian-splat rendering';status.textContent='Interactive model · bounded street approach';update()
 }catch(e){fallback(e)}};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback(Error('WebGL context lost'))});
const vertex=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in uint idx;
uniform sampler2D P,C0,C1;
uniform vec3 Eye,F,R,U;
uniform vec2 View;
uniform float Focal;
out vec2 local;
flat out vec4 col;
void main(){
 ivec2 tex=ivec2(int(idx%1024u),int(idx/1024u));
 vec4 p=texelFetch(P,tex,0),a=texelFetch(C0,tex,0),b=texelFetch(C1,tex,0);
 vec3 rel=p.xyz-Eye;float d=dot(rel,F);
 if(d<.15||d>150.||p.w<.008){gl_Position=vec4(2.,2.,2.,1.);local=vec2(8.);col=vec4(0.);return;}
 vec2 nd=vec2(dot(rel,R),dot(rel,U))/d;
 mat3 cov=mat3(a.x,a.y,a.z,a.y,a.w,b.x,a.z,b.x,b.y);
 vec3 gx=(R-nd.x*F)*(Focal/d),gy=(U-nd.y*F)*(Focal/d);
 float xx=dot(gx,cov*gx)+.3,yy=dot(gy,cov*gy)+.3,xy=dot(gx,cov*gy);
 float tr=(xx+yy)*.5;float radius=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy));
 float l1=max(.3,tr+radius),l2=max(.3,tr-radius);
 vec2 v1=abs(xy)>.00001?normalize(vec2(xy,l1-xx)):(xx>=yy?vec2(1.,0.):vec2(0.,1.));
 vec2 v2=vec2(-v1.y,v1.x);
 vec2 quad=vec2((gl_VertexID%2==0)?-1.:1.,(gl_VertexID<2)?-1.:1.);
 local=quad*3.3;
 vec2 off=local.x*v1*min(sqrt(l1),109.)+local.y*v2*min(sqrt(l2),109.);
 gl_Position=vec4(2.*(nd*Focal+off)/View,0.,1.);
 uint rgb=uint(b.z);
 col=vec4(float((rgb>>16u)&255u),float((rgb>>8u)&255u),float(rgb&255u),0.)/255.;
 col.a=p.w;
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 local;flat in vec4 col;
out vec4 shade;
void main(){float ds=dot(local,local);if(ds>10.89)discard;float a=min(.99,col.a*exp(-.5*ds));if(a<.0039)discard;shade=vec4(col.rgb,a);}`;
function setupRenderer(gl,m){
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);const uniform=name=>gl.getUniformLocation(program,name);
 [m.pos,m.c0,m.c1].forEach((data,i)=>{let tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,m.width,m.height,0,gl.RGBA,gl.FLOAT,data);gl.uniform1i(uniform(['P','C0','C1'][i]),i);});
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,m.n*4,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,0,0);gl.vertexAttribDivisor(0,1);
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 if(gl.getError()!==gl.NO_ERROR)throw Error('Could not initialize graphics buffers');
 const indices=new Uint32Array(m.n),boxes=new Int32Array(m.n),hist=new Int32Array(8192),offset=new Int32Array(8192);
 const locations={Eye:uniform('Eye'),F:uniform('F'),R:uniform('R'),U:uniform('U'),View:uniform('View'),Focal:uniform('Focal')};
 return {draw(c){
  const rect=viewer.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const factor=Math.min(1,1050/rect.width,680/rect.height);let w=Math.max(2,Math.round(rect.width*factor)),h=Math.max(2,Math.round(rect.height*factor));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const focal=h/2/Math.tan(53*Math.PI/360),p=m.pos;hist.fill(0);let count=0;
  for(let i=0;i<m.n;i++){let j=i*4,x=p[j]-c.eye[0],y=p[j+1]-c.eye[1],z=p[j+2]-c.eye[2],d=x*c.f[0]+y*c.f[1]+z*c.f[2];
   if(d<.15||d>150||p[j+3]<.008){boxes[i]=-1;continue}
   let px=(x*c.r[0]+y*c.r[1]+z*c.r[2])*focal/d,py=(x*c.u[0]+y*c.u[1]+z*c.u[2])*focal/d;
   if(Math.abs(px)>w*.5+365||Math.abs(py)>h*.5+365){boxes[i]=-1;continue}
   let k=Math.min(8191,Math.floor(d*(8191/150)));boxes[i]=k;hist[k]++;count++;
  }
  let sum=0;for(let k=8191;k>=0;k--){offset[k]=sum;sum+=hist[k]}
  for(let i=0;i<m.n;i++){let k=boxes[i];if(k>=0)indices[offset[k]++]=i}
  gl.viewport(0,0,w,h);gl.clearColor(.72,.72,.72,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,indices,0,count);
  gl.uniform3fv(locations.Eye,c.eye);gl.uniform3fv(locations.F,c.f);gl.uniform3fv(locations.R,c.r);gl.uniform3fv(locations.U,c.u);gl.uniform2f(locations.View,w,h);gl.uniform1f(locations.Focal,focal);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
 }};
}
update();
