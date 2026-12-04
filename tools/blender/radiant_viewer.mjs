import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const status=document.querySelector('#status'), canvas=document.querySelector('canvas');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x89c9f4);scene.fog=new THREE.Fog(0x89c9f4,24,52);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=7;controls.maxDistance=20;controls.maxPolarAngle=Math.PI*.49;controls.minPolarAngle=.65;controls.minAzimuthAngle=-.85;controls.maxAzimuthAngle=.85;
function reset(){camera.position.set(.85,4.6,12);controls.target.set(0,2.15,0);controls.update()}
reset();document.querySelector('#reset').onclick=reset;
scene.add(new THREE.HemisphereLight(0xd8efff,0xb18560,2.1));
const key=new THREE.DirectionalLight(0xffe3b9,3.1);key.position.set(-5,9,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:30});key.shadow.bias=-.0003;scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0xffbbdb,1.6);rim.position.set(5,6,-7);scene.add(rim);
const fill=new THREE.DirectionalLight(0xa6e9ff,.6);fill.position.set(6,3,6);scene.add(fill);
const loader=new GLTFLoader(),mixers=[];
function load(id){const b=atob(document.getElementById(id).textContent.trim());const bytes=Uint8Array.from(b,c=>c.charCodeAt(0));return new Promise((resolve,reject)=>loader.parse(bytes.buffer,'',resolve,reject))}
let hero, garden, glints=[], tapped=new Map();const ray=new THREE.Raycaster();
async function boot(){const [g,h]=await Promise.all([load('garden'),load('hero')]);garden=g.scene;hero=h.scene;for(const asset of [g,h]){scene.add(asset.scene);asset.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}if(o.name.startsWith('WaterGlint'))glints.push([o,o.position.x])});if(asset.animations.length){const mixer=new THREE.AnimationMixer(asset.scene);asset.animations.forEach(a=>mixer.clipAction(a).play());mixers.push(mixer)}}status.textContent='Blender GLB loaded · drag to orbit · pinch to zoom · tap a tile';}
let down;canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);canvas.addEventListener('pointerup',e=>{if(!hero||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObject(hero,true).find(h=>h.object.name.startsWith('Cell_'));if(hit){const o=hit.object;if(!o.userData.original){o.userData.original=o.material;o.material=o.material.clone()}o.userData.lit=!o.userData.lit;o.material.emissive.copy(o.userData.lit?o.material.color:new THREE.Color(0));o.material.emissiveIntensity=o.userData.lit?.65:0;tapped.set(o,performance.now());}});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const clock=new THREE.Clock();renderer.setAnimationLoop(()=>{const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;controls.update();for(const m of mixers)m.update(dt);for(const [o,x] of glints){o.position.x=x+Math.sin(t*.85+x)*.18;o.scale.x=1+.2*Math.sin(t*2+x)}for(const [o,start] of tapped){const p=(performance.now()-start)/380;if(p>=1){o.scale.set(1,1,1);tapped.delete(o)}else{o.scale.setScalar(1+.13*Math.sin(p*Math.PI)*Math.cos(p*5));}}renderer.render(scene,camera)});
boot().catch(e=>status.textContent='Load error: '+e.message);
