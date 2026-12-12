/* Component test of the real GL34 module and native export handler from copied Android assets. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const www=process.argv[2];const html=fs.readFileSync(path.join(www,'index.html'),'utf8');
const resources=html.match(/<script\b[^>]*id="glP34Resources"[^>]*>([\s\S]*?)<\/script>/)[1];
const files=fs.readdirSync(path.join(www,'assets')).filter(x=>x.endsWith('.js'));
let i18n,exporter;
for(const f of files){const s=fs.readFileSync(path.join(www,'assets',f),'utf8');if(s.includes('const GL34=(()=>'))i18n=s;if(s.includes('function export35(){'))exporter=s.slice(s.indexOf('function export35(){'),s.indexOf('\nfunction settings35()'));}
assert(i18n&&exporter);
(async()=>{
 let n=0;
 for(const lang of ['nb','en'])for(const scenario of ['failure','cancel','success','pending']){
  const dialogs=[];let persisted=0;const expected=JSON.parse(resources)[lang].dialogs;
  const ctx={document:{documentElement:{lang:''},getElementById:id=>id==='glP34Resources'?{textContent:resources}:null,querySelectorAll:()=>[]},navigator:{language:'en-US'},localStorage:{getItem:()=>lang},window:{Capacitor:{Plugins:{GlasslightFiles:{exportBackup:({text})=>{assert.equal(text,'encoded');return scenario==='failure'||scenario==='pending'?Promise.reject(Error('native internal detail')):Promise.resolve({saved:scenario==='success'});}}}}},gl19PendingDialog:scenario==='pending',gl19Dialog:o=>dialogs.push(o),persist35:()=>persisted++,glP36Snapshot:()=>({}),GLP36Storage:{encode:()=> 'encoded'},glP36LastRecord:{revision:138}};
  vm.createContext(ctx);vm.runInContext(i18n,ctx);vm.runInContext(exporter+'\nexport35();',ctx);await new Promise(r=>setImmediate(r));assert.equal(persisted,1);
  if(scenario==='failure'||scenario==='success'){assert.equal(dialogs.length,1);assert.equal(dialogs[0].title,expected[scenario==='failure'?'exportFailed':'exportReady']);assert.equal(dialogs[0].text,expected[scenario==='failure'?'exportFailedText':'exportReadyText']);}else assert.equal(dialogs.length,0);
  console.log('PASS actual GL34/native export:',lang,scenario);n++;
 }
 console.log(`PASS ${n} native-export language/handler tests (simulated native bridge)`);
})().catch(e=>{console.error(e);process.exitCode=1});
