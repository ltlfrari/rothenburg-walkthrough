// Decode SPZ v2 (little-endian signed 24-bit positions, degree-0 SH).
export function decodeSPZ(buffer){
 const bytes=new Uint8Array(buffer),v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x5053474e||v.getUint32(4,true)!==2)throw Error('Unsupported SPZ format');
 const n=v.getUint32(8,true),sh=bytes[12],frac=bytes[13];
 if(!n||n>2000000||sh!==0||bytes.length!==16+19*n)throw Error('Unexpected SPZ layout');
 const width=1024,height=Math.ceil(n/width),pos=new Float32Array(width*height*4),c0=new Float32Array(pos.length),c1=new Float32Array(pos.length);
 const positions=16,alphas=positions+9*n,colors=alphas+n,scales=colors+3*n,rots=scales+3*n;
 const div=2**frac,clamp=(x,min,max)=>Math.min(max,Math.max(min,x)),dc=.28209479177387814/.15;
 function coord(i){let k=bytes[i]+256*bytes[i+1]+65536*bytes[i+2];return (k>=8388608?k-16777216:k)/div}
 for(let i=0;i<n;i++){
  let p=i*4,j=i*3,a=positions+i*9;
  pos[p]=coord(a);pos[p+1]=coord(a+3);pos[p+2]=coord(a+6);pos[p+3]=bytes[alphas+i]/255;
  let x=bytes[rots+j]/127.5-1,y=bytes[rots+j+1]/127.5-1,z=bytes[rots+j+2]/127.5-1;
  const inv=1/Math.sqrt(Math.max(1,x*x+y*y+z*z));x*=inv;y*=inv;z*=inv;
  const w=Math.sqrt(Math.max(0,1-x*x-y*y-z*z)),sx=Math.exp(2*(bytes[scales+j]/16-10)),sy=Math.exp(2*(bytes[scales+j+1]/16-10)),sz=Math.exp(2*(bytes[scales+j+2]/16-10));
  const r00=1-2*(y*y+z*z),r01=2*(x*y-z*w),r02=2*(x*z+y*w),r10=2*(x*y+z*w),r11=1-2*(x*x+z*z),r12=2*(y*z-x*w),r20=2*(x*z-y*w),r21=2*(y*z+x*w),r22=1-2*(x*x+y*y);
  c0[p]=r00*r00*sx+r01*r01*sy+r02*r02*sz;c0[p+1]=r00*r10*sx+r01*r11*sy+r02*r12*sz;c0[p+2]=r00*r20*sx+r01*r21*sy+r02*r22*sz;c0[p+3]=r10*r10*sx+r11*r11*sy+r12*r12*sz;
  c1[p]=r10*r20*sx+r11*r21*sy+r12*r22*sz;c1[p+1]=r20*r20*sx+r21*r21*sy+r22*r22*sz;
  const r=Math.round(clamp(.5+dc*(bytes[colors+j]/255-.5),0,1)*255),g=Math.round(clamp(.5+dc*(bytes[colors+j+1]/255-.5),0,1)*255),b=Math.round(clamp(.5+dc*(bytes[colors+j+2]/255-.5),0,1)*255);
  c1[p+2]=r*65536+g*256+b;
 }
 return {n,width,height,pos,c0,c1};
}
