// Visual regression gate. Usage: node scripts/visual-regression.mjs <baselineDist> <candidateDist> <outDir> [--video]
// Each side is a build directory (served as static files) or an http(s) URL (e.g. a dev server, which keeps the ?test hook).
// Both builds are served as static files, driven through identical saves and identical scenes at the same
// viewport with reduced motion (deterministic stills). With --video both sides are also recorded with
// motion enabled so dynamic backgrounds, particles and rewards can be compared by eye.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';

const [base,cand,out,...flags]=process.argv.slice(2);
if(!base||!cand||!out){console.error('usage: visual-regression.mjs <baselineDist> <candidateDist> <outDir> [--video]');process.exit(2);}
const SEEN={corners:true,wrap:true,crystal:true,pair:true,prism:true,stars:true,turn:true,frames:true};
const SAVE={unlocked:300,cv:4,hints:3,sound:false,music:false,intro:true,seenHow:true,seen:SEEN,daily:{},openCh:null,saves:{},done:{l001:{clear:true},l002:{clear:true}}};
// Boards: the six P3 reference boards plus one from each stretch of the campaign.
const BOARD_INDEXES=[0,1,2,12,100,105,30,60,150,220,299];
const executablePath=process.env.CHROMIUM_PATH||undefined;
const serve=dir=>/^https?:/.test(dir)?Promise.resolve({address:()=>({port:null}),close(){},url:dir}):new Promise(res=>{const s=createServer((q,r)=>{const f=join(dir,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);if(existsSync(f)){r.writeHead(200,{'content-type':'text/html'});r.end(readFileSync(f));}else{r.writeHead(404);r.end();}}).listen(0,'127.0.0.1',()=>res(s));});
const STATIC=flags.includes('--static'); // production candidates have no ?test hook: static scenes only
const scenes=[
 {id:'home-path',run:async p=>{}},
 {id:'home-harbour',run:async p=>{await p.click('#tabCity');await p.waitForTimeout(1200);}},
 {id:'home-collection',run:async p=>{await p.click('#tabColl');await p.waitForTimeout(600);}},
 ...[12,100,105].map(i=>({id:'board-'+String(i+1).padStart(3,'0')+'-hint',run:async p=>{await openBoard(p,i);await p.click('#hint');await p.waitForTimeout(1500);}})),
 ...BOARD_INDEXES.flatMap(i=>[
  {id:'board-'+String(i+1).padStart(3,'0'),run:async p=>{await openBoard(p,i);}},
  ...(!STATIC&&(i<3||i===12||i===100||i===105)?[{id:'board-'+String(i+1).padStart(3,'0')+'-solved',run:async p=>{await openBoard(p,i);await p.evaluate(()=>{for(const c of window.__t.sol())window.__t.tap(c);});await p.waitForTimeout(2500);}}]:[]),
 ]),
];
async function openBoard(p,i){await p.evaluate(i=>{document.querySelector('[data-play="'+i+'"]').scrollIntoView();document.querySelector('[data-play="'+i+'"]').click();},i);await p.waitForSelector('#bBack',{state:'visible'});await p.waitForTimeout(1800);}
async function capture(label,dir){
 const server=await serve(dir),origin=server.url||('http://127.0.0.1:'+server.address().port),browser=await chromium.launch({executablePath,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const outDir=join(out,label);mkdirSync(outDir,{recursive:true});
 for(const sc of scenes){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
  await ctx.addInitScript(s=>{localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s));},SAVE);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+'/?test');await p.waitForSelector('#shelf',{state:'visible'});await p.waitForTimeout(800);
  try{await sc.run(p);}catch(e){errors.push('scene:'+e.message);}
  await p.screenshot({path:join(outDir,sc.id+'.png')});
  if(errors.length)console.log(label,sc.id,'ERRORS',errors.join(' | '));
  await ctx.close();
 }
 if(flags.includes('--video')&&!STATIC){
  // Playwright's video recorder needs an ffmpeg download; frame sequences are captured instead (assembled to GIF by visual-diff.py).
  const vdir=join(out,label,'frames');mkdirSync(vdir,{recursive:true});
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await ctx.addInitScript(s=>{localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s));},SAVE);
  const p=await ctx.newPage();await p.goto(origin+'/?test');await p.waitForSelector('#shelf',{state:'visible'});await p.waitForTimeout(1500);
  let n=0;const shot=async ms=>{const end=Date.now()+ms;while(Date.now()<end){await p.screenshot({path:join(vdir,String(n++).padStart(3,'0')+'.png')});await p.waitForTimeout(150);}};
  await openBoard(p,12);await shot(1500);
  await p.evaluate(()=>{window.__t.turnTo(1);});await shot(1500);
  await p.evaluate(()=>{const s=window.__t.sol();for(const c of s.slice(0,Math.max(1,s.length-1)))window.__t.tap(c);});await shot(1200);
  await p.evaluate(()=>{const s=window.__t.sol();window.__t.tap(s[s.length-1]);});await shot(4500);
  await ctx.close();
 }
 await browser.close();server.close();
}
await capture('baseline',base);await capture('candidate',cand);
console.log('captured',scenes.length,'scenes ->',out);
