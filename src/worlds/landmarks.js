import {Group,Mesh,MeshStandardMaterial,BoxGeometry,CylinderGeometry,TorusGeometry,OctahedronGeometry,Color} from 'three';
const themes=[
 {name:'The Quay',title:'Harbour gate',stone:'#6f7773',metal:'#a08460',light:'#ffd09a'},
 {name:'Crystal Lane',title:'Crystal spire',stone:'#435a65',metal:'#789ca7',light:'#8ce7ff'},
 {name:'Moon Steps',title:'Moon sanctuary',stone:'#777f9a',metal:'#b6b8ce',light:'#d8ddff'},
 {name:'Prism Row',title:'Glass pavilion',stone:'#755d67',metal:'#d5a36c',light:'#ffb4c5'},
 {name:'Star Hill',title:'Celestial instrument',stone:'#52636f',metal:'#b6ad81',light:'#a9e8ff'},
 {name:'The Lighthouse',title:'Beacon of the harbour',stone:'#b2a58d',metal:'#ba9257',light:'#ffe5a3'}
];
export function districtLandmark(chapter,litCount){
 const theme=themes[chapter],group=new Group(),restored=litCount===6;
 const stone=new MeshStandardMaterial({color:theme.stone,roughness:.8});
 const metal=new MeshStandardMaterial({color:theme.metal,metalness:.55,roughness:.38});
 const glass=new MeshStandardMaterial({color:theme.light,roughness:.24,emissive:new Color(theme.light),emissiveIntensity:restored?1.8:.04+litCount*.12});
 function add(g,m,x,y,z){const mesh=new Mesh(g,m);mesh.position.set(x,y,z);group.add(mesh);return mesh;}
 function ring(r,t,y,rotation=0){const mesh=add(new TorusGeometry(r,t,7,40),metal,0,y,0);mesh.rotation.x=rotation;return mesh;}
 add(new CylinderGeometry(.76,.9,.20,12),stone,0,.1,0);
 if(chapter===0){
  for(const x of [-.56,.56]){add(new BoxGeometry(.24,1.23,.32),stone,x,.76,0);add(new CylinderGeometry(.12,.19,.22,6),metal,x,1.48,0);}
  add(new BoxGeometry(1.38,.22,.36),metal,0,1.35,0);add(new OctahedronGeometry(.20),glass,0,1.56,0);
 }else if(chapter===1){
  for(let j=0;j<7;j++){const a=j*2.399;const crystal=add(new OctahedronGeometry(.27+(j===0?.35:0)),glass,Math.cos(a)*.35,.52+(j===0?.64:j*.09),Math.sin(a)*.35);crystal.scale.y=1.7;crystal.rotation.z=(j-3)*.11;}
 }else if(chapter===2){
  for(const x of [-.50,.50])add(new CylinderGeometry(.13,.19,1.22,8),stone,x,.76,0);
  ring(.59,.08,1.29);add(new SphereLike(),glass,0,1.29,0);
 }else if(chapter===3){
  for(let j=0;j<6;j++){const a=j*Math.PI/3;add(new CylinderGeometry(.035,.06,1.25,6),metal,Math.cos(a)*.57,.82,Math.sin(a)*.57);}
  add(new CylinderGeometry(0,.70,.62,6),glass,0,1.63,0);
  ring(.59,.035,1.43,Math.PI/2);
 }else if(chapter===4){
  add(new CylinderGeometry(.13,.27,.62,10),stone,0,.49,0);
  for(let j=0;j<3;j++){const r=ring(.62-j*.09,.035,1.20);r.rotation.set(j*.67,j*1.1,j*.34);}
  add(new OctahedronGeometry(.22),glass,0,1.20,0);
 }else{
  add(new CylinderGeometry(.25,.43,1.3,12),stone,0,.82,0);
  add(new CylinderGeometry(.30,.30,.36,12),glass,0,1.64,0);add(new CylinderGeometry(.05,.42,.31,12),metal,0,1.98,0);
 }
 for(let j=0;j<6;j++){const a=j*Math.PI/3;const m=new MeshStandardMaterial({color:j<litCount?theme.light:theme.metal,emissive:j<litCount?theme.light:'#000000',emissiveIntensity:j<litCount?1.2:0,roughness:.36});add(new OctahedronGeometry(.09),m,Math.cos(a)*.69,.25,Math.sin(a)*.69);}
 group.userData={title:theme.title,restored};return group;
}
function SphereLike(){return new OctahedronGeometry(.29);}
export {themes};
