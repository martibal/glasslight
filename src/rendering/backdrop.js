// A living backdrop behind the lantern: slow aurora clouds, drifting bokeh lights and a
// glow that grows as the board fills. It reacts to play: a soft pulse for every light,
// a ripple from each completed region and a bloom of colour when the lantern is lit.
// One full-screen quad drawn first, kept dim so the glass always stays readable.
import {Mesh, PlaneGeometry, ShaderMaterial, Color, Vector3} from 'three';

/** Palette per chapter: deep base, mid cloud, highlight ribbon. */
// Saturated on purpose: the final tone mapping softens bright colours towards white.
const PALETTES = [
  ['#0a5a8a', '#2ea3c9', '#ffbf66'], // The Quay: harbour sky, sea, lamplight
  ['#1f48a8', '#3fc2ea', '#d8f6ff'], // Crystal Lane: clear ice sky
  ['#2a2c8a', '#6f7ee6', '#ffe6b0'], // Moon Steps: lavender dusk
  ['#6a2392', '#e26aaf', '#ffe680'], // Prism Row: rose and violet
  ['#1a2a8a', '#4f7ae6', '#ffd24a'], // Star Hill: blue hour and gold
  ['#a03a1e', '#f08a46', '#ffe0a0'], // The Lighthouse: sunset
];
const CUSTOM = {
  mist: ['#132c42','#648d99','#d7e8ee'],
  embers: ['#251526','#99492d','#ffc16a'],
};
const NIGHT = ['#24146e', '#7048d0', '#ffc6ee']; // Tonight's lantern

const vertexShader = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}`;
const fragmentShader = `
precision highp float;
varying vec2 vUv;
uniform float uTime,uAspect,uProgress,uPulse,uRippleT,uFlash,uLevel,uStyle;
uniform vec3 uA,uB,uC,uRipple,uFlashColor;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 p=(vUv-.5)*vec2(uAspect,1.)*2.;
  float t=uTime;
  // flowing clouds with domain warp
  vec2 q=vec2(fbm(p*.9+vec2(t*.045,-t*.028)),fbm(p*.9+vec2(-t*.033,t*.04)+4.1));
  float c=fbm(p*1.1+q*1.6+vec2(0.,t*.025));
  // sky gradient: brighter towards the top, clouds rolling through it
  vec3 col=mix(uA,uB,clamp(.35+p.y*.32,0.,1.));
  col=mix(col,uB*1.3+.04,smoothstep(.45,.95,c)*.45);
  col=mix(col,uA*.8,smoothstep(.55,.15,c)*.25);
  // soft light rays fanning from above the lantern
  float ang=atan(p.x,p.y-1.6);
  float rays=pow(.5+.5*sin(ang*9.+t*.12)*sin(ang*5.-t*.07),3.);
  col+=uC*rays*.07*smoothstep(2.6,.2,length(p-vec2(0.,1.6)));
  // aurora ribbons drifting across the upper sky
  float rib=0.;
  for(int i=0;i<2;i++){
    float fi=float(i);
    float y=.35+fi*.28+.18*sin(p.x*1.3+t*.07+fi*2.)+.12*(fbm(vec2(p.x*1.5+t*.03,fi*3.))-.5);
    rib+=exp(-pow((p.y-y)*(5.+fi*2.),2.))*(.55+.45*sin(p.x*3.+t*.25+fi));
  }
  col+=uC*rib*.16*(.7+uProgress*.8);
  // bokeh lights drifting upwards
  vec2 g=p*2.6+vec2(sin(t*.1)*.3,-t*.16);
  vec2 cell=floor(g),f=fract(g)-.5;
  float r=h(cell);
  vec2 o=vec2(h(cell+3.1),h(cell+7.7))-.5;
  float d=length(f-o*.6);
  float tw=.5+.5*sin(t*(.6+r)+r*20.);
  col+=mix(uC,vec3(1.),.4)*smoothstep(.2*r+.05,0.,d)*step(.6,r)*.32*tw;
  // small sparks rising faster in front
  vec2 g2=p*6.+vec2(0.,-t*.55);vec2 c2=floor(g2),f2=fract(g2)-.5;float r2=h(c2+11.);
  col+=uC*smoothstep(.07,0.,length(f2-(vec2(h(c2+1.3),h(c2+5.9))-.5)*.7))*step(.82,r2)*.5*(.5+.5*sin(t*3.+r2*30.));
  if(uStyle>0.5&&uStyle<1.5){vec3 mistCol=mix(uA,uB,clamp(p.y*.45+.45,0.,1.));for(int j=0;j<3;j++){float fj=float(j);float band=exp(-pow((p.y+.65-fj*.48+.09*sin(p.x*2.+t*.18+fj*3.))*5.,2.));mistCol=mix(mistCol,uC*.75,band*.42);}col=mix(col,mistCol,.72);}
  if(uStyle>1.5){col=mix(uA,uB,exp(-pow((p.y+.9)*1.5,2.))*.85);vec2 eg=p*5.+vec2(t*.14,-t*.48);vec2 ef=fract(eg)-.5;float er=h(floor(eg));ef.x+=.15*sin(t+er*30.);col+=uC*exp(-dot(ef*vec2(1.8,.48),ef*vec2(1.8,.48))*90.)*step(.48,er)*.65;}
  // warm halo behind the lantern, growing with progress and each pulse
  float halo=exp(-dot(p*vec2(.8,1.),p*vec2(.8,1.))*1.1);
  col+=uC*halo*(.05+uProgress*.16+uPulse*.28);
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
  col*=1.-.32*smoothstep(.7,2.,length(p*vec2(.75,1.)));
  // keep the area right behind the glass a touch calmer so the board reads clearly
  col*=1.-.18*exp(-dot(p*vec2(1.2,1.),p*vec2(1.2,1.))*2.);
  gl_FragColor=vec4(col*uLevel,1.);
}`;

export function createBackdrop(scene, {reducedMotion = false} = {}) {
  const uniforms = {
    uStyle: {value: 0}, uTime: {value: 0}, uLevel: {value: 0.62}, uAspect: {value: innerWidth / innerHeight}, uProgress: {value: 0}, uPulse: {value: 0},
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
    setChapter(ch, style = 'chapter', immediate = false) {
      const pal = CUSTOM[style] || (ch < 0 ? NIGHT : PALETTES[Math.max(0, Math.min(PALETTES.length - 1, ch))]);
      uniforms.uStyle.value = style === 'mist' ? 1 : style === 'embers' ? 2 : 0;
      target.A.set(pal[0]); target.B.set(pal[1]); target.C.set(pal[2]);
      if(immediate){uniforms.uA.value.copy(target.A);uniforms.uB.value.copy(target.B);uniforms.uC.value.copy(target.C);uniforms.uPulse.value=0;uniforms.uFlash.value=0;}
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
