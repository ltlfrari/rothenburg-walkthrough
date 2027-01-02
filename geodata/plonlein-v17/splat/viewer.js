const $=s=>document.querySelector(s),base=new URL('./',import.meta.url);
const views=await (await fetch(new URL('views.json',base))).json();
const options=$('#view');for(let v of views){let o=document.createElement('option');o.value=v.key;o.textContent=v.label;options.append(o)}options.value='144499394';
let data=null,cam=null,working=false,queued=false,drag=null;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(v,s)=>v.map(x=>x*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=v=>mul(v,1/Math.hypot(...v)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
function selected(){return views.find(v=>v.key===options.value)}
function display(){let v=selected();$('#photo').src=new URL(v.key+'-photo.webp',base);$('#render').src=new URL(v.key+'-render.webp',base);$('#oldRender').src=new URL('../../plonlein-v16/splat/'+v.key+'-render.webp',base);$('#metric').textContent=(v.heldOut?'Held-out appearance test':'Training photograph')+' · '+v.psnr900.toFixed(2)+' → '+v.psnr.toFixed(2)+' dB PSNR (higher is better)';if(data)reset()}
function reset(){let c=selected().camera,r=c.rotation;cam={p:c.position.slice(),right:r.map(a=>a[0]),down:r.map(a=>a[1]),forward:r.map(a=>a[2]),fx:c.fx,fy:c.fy,w:c.width,h:c.height};schedule()}
options.onchange=display;display();
function schedule(){if(working){queued=true;return}working=true;requestAnimationFrame(()=>{try{render()}catch(e){$('#liveStatus').textContent='Live preview unavailable; native matched views remain.';console.error(e)}finally{working=false;if(queued){queued=false;schedule()}}})}
function render(){let canvas=$('#canvas'),c=cam,s=Math.min(1,560/c.w,480/c.h),w=Math.round(c.w*s),h=Math.round(c.h*s),fx=c.fx*s,fy=c.fy*s;canvas.width=w;canvas.height=h;
 let r=c.right,dn=c.down,f=c.forward,e=c.p,pts=[];
 for(let i=0;i<data.length;i+=22){let px=data[i]-e[0],py=data[i+1]-e[1],pz=data[i+2]-e[2],z=px*f[0]+py*f[1]+pz*f[2];if(z<.025||z>120)continue;let a=(px*r[0]+py*r[1]+pz*r[2])/z,b=(px*dn[0]+py*dn[1]+pz*dn[2])/z,x=w*.5+fx*a,y=h*.5+fy*b;
 const gx=[(r[0]-f[0]*a)*fx/z,(r[1]-f[1]*a)*fx/z,(r[2]-f[2]*a)*fx/z],gy=[(dn[0]-f[0]*b)*fy/z,(dn[1]-f[1]*b)*fy/z,(dn[2]-f[2]*b)*fy/z];
 let xx=data[i+3],xy=data[i+4],xz=data[i+5],yy=data[i+6],yz=data[i+7],zz=data[i+8];function cov(t){return [xx*t[0]+xy*t[1]+xz*t[2],xy*t[0]+yy*t[1]+yz*t[2],xz*t[0]+yz*t[1]+zz*t[2]]}
 let u=dot(gx,cov(gx))+.30,v=dot(gy,cov(gy))+.30,q=dot(gx,cov(gy)),det=u*v-q*q;if(det<=0||!Number.isFinite(det))continue;let rx=Math.min(w,3.1*Math.sqrt(u)),ry=Math.min(h,3.1*Math.sqrt(v)),x0=Math.max(0,Math.floor(x-rx)),x1=Math.min(w-1,Math.ceil(x+rx)),y0=Math.max(0,Math.floor(y-ry)),y1=Math.min(h-1,Math.ceil(y+ry));if(x0>x1||y0>y1)continue;
 let l=Math.hypot(px,py,pz),sh=[-.4886025*py/l,.4886025*pz/l,-.4886025*px/l],color=[0,1,2].map(k=>clamp(.5+.28209479*data[i+9+k]+sh[0]*data[i+12+3*k]+sh[1]*data[i+13+3*k]+sh[2]*data[i+14+3*k],0,1));
 pts.push({z,x,y,A:v/det,B:-q/det,C:u/det,x0,x1,y0,y1,color,alpha:data[i+21]})}
 pts.sort((a,b)=>a.z-b.z);let acc=new Float32Array(w*h*4);
 for(let p of pts){let [rr,gg,bb]=p.color;for(let y=p.y0;y<=p.y1;y++){let dy=y+.5-p.y;for(let x=p.x0;x<=p.x1;x++){let k=4*(y*w+x),trans=1-acc[k+3];if(trans<.006)continue;let dx=x+.5-p.x,q=p.A*dx*dx+2*p.B*dx*dy+p.C*dy*dy;if(q>9.61)continue;let a=Math.min(.99,p.alpha*Math.exp(-.5*q));if(a<.0039)continue;let weight=a*trans;acc[k]+=weight*rr;acc[k+1]+=weight*gg;acc[k+2]+=weight*bb;acc[k+3]+=weight;}}}
 let ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);for(let i=0;i<acc.length;i+=4){image.data[i]=acc[i]*255;image.data[i+1]=acc[i+1]*255;image.data[i+2]=acc[i+2]*255;image.data[i+3]=255}ctx.putImageData(image,0,0);$('#liveStatus').textContent=pts.length.toLocaleString()+' visible splats · experimental';
}
$('#launch').onclick=async()=>{let b=$('#launch');b.disabled=true;$('#liveStatus').textContent='Loading trained splats…';try{data=new Float32Array(await (await fetch(new URL('model.bin',base))).arrayBuffer());if(data.length%22)throw Error('Bad model');$('#live').hidden=false;b.hidden=true;reset()}catch(e){$('#liveStatus').textContent='Cannot load model. Matched renders remain available.';b.disabled=false}};
function move(dir){if(!cam)return;let v=dir==='forward'?cam.forward:dir==='back'?mul(cam.forward,-1):dir==='right'?cam.right:mul(cam.right,-1);cam.p=add(cam.p,mul(v,.055));schedule()}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>move(b.dataset.move));$('#reset').onclick=reset;
$('#canvas').addEventListener('keydown',e=>{let dir={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'left',d:'right'}[e.key];if(dir){e.preventDefault();move(dir)}});
let cv=$('#canvas');cv.addEventListener('pointerdown',e=>{if(cam){drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}});cv.addEventListener('pointermove',e=>{if(!drag)return;let dx=-(e.clientX-drag[0])*.002,dy=(e.clientY-drag[1])*.002;drag=[e.clientX,e.clientY];cam.forward=norm(add(cam.forward,add(mul(cam.right,dx),mul(cam.down,dy))));cam.right=norm(cross(cam.down,cam.forward));cam.down=norm(cross(cam.forward,cam.right));schedule()});cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('pointercancel',()=>drag=null);
