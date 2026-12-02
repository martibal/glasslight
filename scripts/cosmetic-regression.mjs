// Compare the actual standalone builds with fixed campaign saves and mobile viewport.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [base,candidate,out]=process.argv.slice(2);
if(!base||!candidate||!out)throw Error('Expected baseline, candidate and output directories');
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const seed={unlocked:300,cv:4,hints:3,sound:false,music:false,intro:true,seenHow:true,seen:{corners:true,wrap:true,crystal:true,pair:true,prism:true,stars:true,turn:true,frames:true},daily:{},openCh:null,saves:{},done:{}};
const images={};
async function capture(label,dir){
 const server=createServer((q,r)=>{r.setHeader('Content-Type','text/html');r.end(readFileSync(join(dir,'index.html')));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  for(const index of [0,12,100]){
   const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
   const errors=[];
   try{
    await ctx.addInitScript(s=>localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s)),seed);
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.locator('#shelf').waitFor({state:'visible'});
    await page.locator('[data-play="'+index+'"]').evaluate(el=>el.click());
    await page.locator('#bBack').waitFor({state:'visible'});
    await page.waitForTimeout(1000);
    const img=await page.screenshot({path:join(out,label+'-'+index+'.png')});
    (images[index]??={})[label]=img.toString('base64');
    if(errors.length)throw Error(errors.join('; '));
   }finally{await ctx.close()}
  }
 }finally{await new Promise(resolve=>server.close(resolve));}
}
try{
 await capture('baseline',base);await capture('candidate',candidate);
 const page=await browser.newPage();
 const result=await page.evaluate(async images=>{
  const decode=async b64=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);return ctx.getImageData(0,0,c.width,c.height).data;};
  const results=[];
  for(const [index,pair] of Object.entries(images)){
   const a=await decode(pair.baseline),b=await decode(pair.candidate);let total=0,pixels=0;
   for(let i=0;i<a.length;i+=4){const d=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3;total+=d;pixels++}
   results.push({board:Number(index)+1,meanAbsoluteRgbDifference:total/pixels});
  }return results;
 },images);
 writeFileSync(join(out,'comparison.json'),JSON.stringify(result,null,2));
 console.log('Default appearance screenshot comparison',JSON.stringify(result));
 // Animation and GPU timing differ; this guard catches broad changes, not exact per-pixel equality.
 if(result.some(r=>r.meanAbsoluteRgbDifference>15))throw Error('Default appearance differs substantially from the approved baseline');
}finally{await browser.close()}
