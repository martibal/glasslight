'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const mod={exports:{}};vm.runInNewContext(process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'],{module:mod,exports:mod.exports});const acorn=mod.exports;
const [baseline,candidate]=process.argv.slice(2);if(!candidate)throw Error('usage: node static_gate.cjs baseline.html candidate.html');
function scan(file){
 const html=fs.readFileSync(file,'utf8'),defs=new Set(),refs=new Map();
 const add=(name)=>{if(name)defs.add(name)}, ref=(name,site)=>{if(name&&!refs.has(name))refs.set(name,site)};
 function names(p){if(!p)return;if(p.type==='Identifier')add(p.name);else if(p.type==='RestElement')names(p.argument);else if(p.type==='AssignmentPattern')names(p.left);else if(p.type==='ArrayPattern')p.elements.forEach(names);else if(p.type==='ObjectPattern')p.properties.forEach(x=>names(x.type==='RestElement'?x.argument:x.value));}
 const globalObj=n=>n?.type==='Identifier'&&['window','globalThis','self'].includes(n.name);
 const prop=n=>n?.type==='MemberExpression'&&globalObj(n.object)?(n.computed?(n.property.type==='Literal'?n.property.value:null):n.property.name):null;
 let i=0;
 for(const m of html.matchAll(/<script\b([^>]*)>(.*?)<\/script>/gis)){
  const idx=i++;if(/application\/json/.test(m[1]))continue;
  const code=m[2];let ast=acorn.parse(code,{ecmaVersion:'latest',sourceType:'script'});const stack=[[ast,null,'',0,0]];
  while(stack.length){const [n,parent,key,depth,blocks]=stack.pop();const site=()=>`script ${idx} offset ${n.start}`;
   if(n.type==='VariableDeclaration'&&depth===0&&(n.kind==='var'||blocks===0))for(const d of n.declarations)names(d.id);
   if((n.type==='FunctionDeclaration'||n.type==='ClassDeclaration')&&depth===0&&blocks===0)names(n.id);
   if(n.type==='AssignmentExpression'){const x=prop(n.left);if(typeof x==='string')add(x);}
   if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='Object'&&globalObj(n.arguments[0])){const method=n.callee.property.name;if(method==='defineProperty'&&n.arguments[1]?.type==='Literal')add(n.arguments[1].value);if(method==='assign'||method==='defineProperties')for(const arg of n.arguments.slice(1))if(arg.type==='ObjectExpression')for(const p of arg.properties)if(p.type==='Property'&&!p.computed)add(p.key.name??p.key.value);}
   // Conservative: count identifier tokens everywhere, even local bindings and dead code. Property keys are only meaningful on global objects.
   if(n.type==='Identifier'&&!(parent?.type==='MemberExpression'&&key==='property'&&!parent.computed)&&!(parent?.type==='Property'&&key==='key'&&!parent.computed&&!parent.shorthand)&&!(parent?.type==='MethodDefinition'&&key==='key'&&!parent.computed))ref(n.name,site());
   if(n.type==='MemberExpression'){const x=prop(n);if(typeof x==='string')ref(x,site());}
   if(n.type==='Literal'&&typeof n.value==='string'&&n.value.length<120&&/^[\w$]+$/.test(n.value))ref(n.value,site());
   const nextDepth=depth+(/^(Function|ArrowFunction)/.test(n.type)?1:0),nextBlocks=blocks+(n.type==='BlockStatement'?1:0);
   for(const k of Object.keys(n)){if(k==='start'||k==='end')continue;const v=n[k];if(Array.isArray(v)){for(const x of v)if(x&&typeof x.type==='string')stack.push([x,n,k,nextDepth,nextBlocks]);}else if(v&&typeof v.type==='string')stack.push([v,n,k,nextDepth,nextBlocks]);}
  }
  ast=null;console.log('PARSED',file.split('/').pop(),idx,code.length);
 }
 return {defs,refs};
}
const a=scan(baseline),b=scan(candidate);const removed=[...a.defs].filter(n=>!b.defs.has(n)).sort(),added=[...b.defs].filter(n=>!a.defs.has(n)).sort();const referenced=removed.filter(n=>b.refs.has(n));
console.log(JSON.stringify({baselineGlobals:a.defs.size,candidateGlobals:b.defs.size,removed,added,referenced:referenced.map(name=>({name,site:b.refs.get(name)}))},null,2));if(referenced.length)process.exitCode=1;else console.log('PASS no removed global referenced');
