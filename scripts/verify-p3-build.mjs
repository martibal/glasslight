import {readFileSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
const dir='creative/p3/assets/audio';
const files=readdirSync(dir);
for(const [folder,codec] of [['dist-p3','ogg'],['dist-p3-master','ogg'],['dist-p3-aac','m4a'],['dist-p3-master-aac','m4a']]){
 const list=readdirSync(folder);
 if(list.length!==1||list[0]!=='p3.html')throw Error(folder+': expected exactly one offline HTML');
 const html=readFileSync(join(folder,'p3.html')),text=html.toString('utf8');
 let audioBytes=0,assetBytes=0;
 for(const file of files){const b=readFileSync(join(dir,file)),expected=!file.startsWith('demo_')&&file.endsWith('.'+codec);if(text.includes(b.toString('base64'))!==expected)throw Error(folder+': incorrect media inclusion '+file);if(expected)audioBytes+=b.length;}
 for(const sub of ['world','glass','geometry','audio'])for(const file of readdirSync('creative/p3/assets/'+sub)){if(!/\.(png|glb|ogg|m4a)$/.test(file))continue;const b=readFileSync('creative/p3/assets/'+sub+'/'+file),payload=b.toString('base64');if(text.includes(payload))assetBytes+=b.length;}
 const codeOnly=text.replace(/data:[^"'\s;]+;base64,[A-Za-z0-9+/=]+/g,'data:asset');
 const report={folder,codec,htmlBytes:html.length,gzipBytes:gzipSync(html).length,codeOnlyGzipBytes:gzipSync(codeOnly).length,audioBytes,assetBytes};
 console.log(JSON.stringify(report));
 if(html.length>15_000_000||report.codeOnlyGzipBytes>1_000_000||audioBytes>15_000_000)throw Error('Historical budget exceeded: '+folder);
}
