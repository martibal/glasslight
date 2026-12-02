import {DataTexture,RGBAFormat,LinearFilter,LinearMipmapLinearFilter,ClampToEdgeWrapping} from 'three';
import heightUrl from '../assets/artisan-height.webp?url';

// The image is an artistic relief estimate from the owner's Midjourney source,
// NOT measured PBR data. Never use it as colour or emissive data.
let pending;
export function loadArtisanSurface(){
 return pending??=(async()=>{
  const image=new Image();image.src=heightUrl;await image.decode();
  const size=image.naturalWidth;
  if(size!==128||image.naturalHeight!==128)throw Error('Unexpected artisan relief dimensions');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,size,size).data;
  const values=new Float32Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)values[y*size+x]=(rgba[((size-1-y)*size+x)*4]-128)/36;
  const normal=new Uint8Array(size*size*4),satin=new Uint8Array(normal.length),rough=new Uint8Array(normal.length);
  const sample=(x,y)=>values[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))];
  function encode(target,i,x,y){const l=Math.hypot(x,y,1);target[i]=Math.round(127.5*(1+x/l));target[i+1]=Math.round(127.5*(1+y/l));target[i+2]=Math.round(127.5*(1+1/l));target[i+3]=255;}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4,v=sample(x,y);
   const dx=-(sample(x+1,y)-sample(x-1,y))*.95,dy=-(sample(x,y+1)-sample(x,y-1))*.95;
   encode(normal,i,dx,dy);encode(satin,i,dx*.55+.12*Math.sin(x*2.1+y*.17),dy*.55+.06*Math.cos(y*1.7+x*.13));
   const r=Math.round(255*Math.max(.65,Math.min(1,.83-v*.16)));rough[i]=rough[i+1]=rough[i+2]=r;rough[i+3]=255;
  }
  function texture(bytes){const t=new DataTexture(bytes,size,size,RGBAFormat);t.channel=1;t.wrapS=t.wrapT=ClampToEdgeWrapping;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
  return Object.freeze({normal:texture(normal),satin:texture(satin),rough:texture(rough)});
 })();
}

// Independent per-pane coordinates. Deterministic crop and quarter turns avoid
// an identical stamp on every pane. No repeated tiles or cross-pane UV seams.
export function artisanUV(geometry,uv,index){
 const coords=geometry.getAttribute('uv'),out=new Float32Array(coords.count*2);
 const scale=.72,offsetX=.02+((index*37+11)%97)/96*.24,offsetY=.02+((index*53+19)%89)/88*.24,turn=index%4;
 for(let j=0;j<coords.count;j++){let x=(coords.getX(j)-uv.u)/uv.span,y=(coords.getY(j)-uv.v)/uv.span;
  for(let t=0;t<turn;t++){const next=x;x=1-y;y=next;}
  out[j*2]=offsetX+x*scale;out[j*2+1]=offsetY+y*scale;
 }
 return out;
}
