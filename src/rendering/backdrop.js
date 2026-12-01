// A living backdrop behind the lantern: slow aurora clouds, drifting bokeh lights and a
// glow that grows as the board fills. It reacts to play: a soft pulse for every light,
// a ripple from each completed region and a bloom of colour when the lantern is lit.
// One full-screen quad drawn first, kept dim so the glass always stays readable.
import {Mesh, PlaneGeometry, ShaderMaterial, Color, Vector3} from 'three';

/** Palette per chapter: deep base, mid cloud, highlight ribbon. */
const PALETTES = [
  ['#05121a', '#0f3d4c', '#f0b062'], // The Quay: harbour teal and lamplight
  ['#070b1a', '#173a5c', '#7fe0f0'], // Crystal Lane: ice blue
  ['#06081a', '#1c2a55', '#c9d6ff'], // Moon Steps: moonlit silver
  ['#0d0716', '#3a1a4f', '#ff7ac8'], // Prism Row: violet and rose
  ['#05061a', '#16205a', '#ffd27a'], // Star Hill: indigo and gold
  ['#120a0a', '#4a2418', '#ffb46a'], // The Lighthouse: ember and copper
];
const NIGHT = ['#08051a', '#2a1650', '#b48cff']; // Tonight's lantern

const vertexShader = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}`;
const fragmentShader = `
precision highp float;
varying vec2 vUv;
uniform float uTime,uAspect,uProgress,uPulse,uRippleT,uFlash,uLevel;
uniform vec3 uA,uB,uC,uRipple,uFlashColor;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 p=(vUv-.5)*vec2(uAspect,1.)*2.;
  float t=uTime;
  // flowing clouds with domain warp
  vec2 q=vec2(fbm(p*.9+vec2(t*.018,-t*.011)),fbm(p*.9+vec2(-t*.013,t*.016)+4.1));
  float c=fbm(p*1.1+q*1.6+vec2(0.,t*.01));
  vec3 col=mix(uA,uB,smoothstep(.25,.85,c));
  // aurora ribbons drifting across the upper sky
  float rib=0.;
  for(int i=0;i<2;i++){
    float fi=float(i);
    float y=.35+fi*.28+.18*sin(p.x*1.3+t*.07+fi*2.)+.12*(fbm(vec2(p.x*1.5+t*.03,fi*3.))-.5);
    rib+=exp(-pow((p.y-y)*(5.+fi*2.),2.))*(.55+.45*sin(p.x*3.+t*.25+fi));
  }
  col+=uC*rib*.10*(.6+uProgress*.8);
  // bokeh lights drifting upwards
  vec2 g=p*vec2(1.,1.)*3.2+vec2(0.,-t*.05);
  vec2 cell=floor(g),f=fract(g)-.5;
  float r=h(cell);
  vec2 o=vec2(h(cell+3.1),h(cell+7.7))-.5;
  float d=length(f-o*.6);
  float tw=.5+.5*sin(t*(.6+r)+r*20.);
  col+=uC*smoothstep(.16*r+.04,0.,d)*step(.72,r)*.20*tw;
  // warm halo behind the lantern, growing with progress and each pulse
  float halo=exp(-dot(p*vec2(.8,1.),p*vec2(.8,1.))*1.1);
  col+=uC*halo*(.035+uProgress*.13+uPulse*.22);
  // a ring of light from the last completed region
  float age=uTime-uRippleT;
  if(age>0.&&age<3.){
    float rd=length(p-uRipple.xy*vec2(uAspect,1.));
    float ring=exp(-pow((rd-age*1.15)*5.,2.))*exp(-age*1.4);
    col+=uC*ring*.45*uRipple.z;
  }
  // full-screen flash (win, or a conflict tint)
  col=mix(col,uFlashColor,uFlash*.35*(1.-length(p)*.35));
  // vignette
  col*=1.-.6*smoothstep(.5,1.8,length(p*vec2(.75,1.)));
  gl_FragColor=vec4(col*uLevel,1.);
}`;

export function createBackdrop(scene, {reducedMotion = false} = {}) {
  const uniforms = {
    uTime: {value: 0}, uLevel: {value: 0.32}, uAspect: {value: innerWidth / innerHeight}, uProgress: {value: 0}, uPulse: {value: 0},
    uRippleT: {value: -10}, uRipple: {value: new Vector3(0, 0, 0)}, uFlash: {value: 0}, uFlashColor: {value: new Color('#ffd9a0')},
    uA: {value: new Color(PALETTES[0][0])}, uB: {value: new Color(PALETTES[0][1])}, uC: {value: new Color(PALETTES[0][2])},
  };
  const material = new ShaderMaterial({uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, fog: false, toneMapped: false});
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  scene.add(mesh);
  const target = {A: new Color(), B: new Color(), C: new Color()};
  target.A.copy(uniforms.uA.value); target.B.copy(uniforms.uB.value); target.C.copy(uniforms.uC.value);
  let progressGoal = 0;

  return {
    mesh,
    /** Fade to a chapter's palette (-1 for the nightly lantern). */
    setChapter(ch) {
      const pal = ch < 0 ? NIGHT : PALETTES[Math.max(0, Math.min(PALETTES.length - 1, ch))];
      target.A.set(pal[0]); target.B.set(pal[1]); target.C.set(pal[2]);
    },
    setProgress(v) { progressGoal = v; },
    /** A soft swell of light (each placed light). */
    pulse(amount = 0.35) { uniforms.uPulse.value = Math.min(1.2, uniforms.uPulse.value + amount); },
    /** A ring from a screen point in normalised device coordinates (-1..1). */
    ripple(x = 0, y = 0, strength = 1) {
      if (reducedMotion) return;
      uniforms.uRipple.value.set(x, y, strength);
      uniforms.uRippleT.value = uniforms.uTime.value;
    },
    flash(color = '#ffd9a0', amount = 1) { uniforms.uFlashColor.value.set(color); uniforms.uFlash.value = Math.max(uniforms.uFlash.value, amount); },
    update(dt) {
      uniforms.uTime.value += dt * (reducedMotion ? 0.25 : 1);
      uniforms.uAspect.value = innerWidth / innerHeight;
      uniforms.uPulse.value *= Math.exp(-dt * 2.2);
      uniforms.uFlash.value *= Math.exp(-dt * 1.6);
      uniforms.uProgress.value += (progressGoal - uniforms.uProgress.value) * Math.min(1, dt * 2);
      const k = Math.min(1, dt * 1.5);
      uniforms.uA.value.lerp(target.A, k); uniforms.uB.value.lerp(target.B, k); uniforms.uC.value.lerp(target.C, k);
    },
  };
}
