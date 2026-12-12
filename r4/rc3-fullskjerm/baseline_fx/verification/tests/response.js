function createTileResponse(T,cells,{variant='R02',onHaptic=()=>{},onClick=()=>{},lightQuota=1}={}){
 const selected=new Map();const quota=lightQuota;const selectionKey=c=>quota===2?c.id:c.region;const regionCount=r=>[...selected.values()].filter(c=>c.region===r).length;let gl9MasksReleased=false;let spillScale=1.3,transmission=.64,testBacklight=0,pulseEnabled=true;const PULSE_MS=220;let spec=RESPONSE_VARIANTS.find(v=>v.id===variant),downCell=null,active=true;
 const smooth=t=>t*t*(3-2*t),clamp=x=>Math.max(0,Math.min(1,x));
 const tex=(kind)=>{const cache=gl9ResponseCache,old=cache.get(kind);if(old){old.refs++;return old.tx;}const c=document.createElement('canvas');c.width=c.height=1024;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(512,512,0,512,512,704);if(kind.startsWith('core')){let r=kind==='coreR01'?.19:kind==='coreR02'?.40:.26;g.addColorStop(0,'#fff');g.addColorStop(.07,'#fff');g.addColorStop(.11,'#a2a2a2');g.addColorStop(r,'#727272');g.addColorStop(.67,'#575757');g.addColorStop(1,'#4a4a4a')}else{g.addColorStop(0,'#c0c0c0');g.addColorStop(.65,'#b3b3b3');g.addColorStop(1,'#9e9e9e')}ctx.fillStyle=g;ctx.fillRect(0,0,1024,1024);let t=new T.CanvasTexture(c);t.colorSpace='';gl9TextureQuality(t,renderer);cache.set(kind,{tx:t,refs:1});return t};
 const coreMaps=Object.fromEntries(RESPONSE_VARIANTS.map(v=>[v.id,tex('core'+v.id)])),washMap=tex('wash');
 for(const c of cells){c.anchor=c.mesh.parent;c.tint=new T.Color(c.mesh.userData.glassTile.color);c.z0=c.mesh.position.z;c.motionBase83={rotation:c.mesh.rotation.clone(),scale:c.mesh.scale.clone()};c.pitch=c.mesh.userData.glassTile.pitch;c.state={depth:0,from:0,to:0,moveAt:0,moveMs:1,level:0,region:0,spill:0,pulseAt:-1e6,tapAt:-1e6};c.mesh.material.emissiveMap=washMap;c.mesh.material.emissiveIntensity=0;c.s4BaseEmission={value:new ze(0)};
  // Undo the base library's 34% white admixture for this calibrated colourway only.
  c.mesh.material.color.copy(c.tint).multiplyScalar(gl15fProfile().diffuse);c.mesh.material.envMapIntensity=.65;c.mesh.material.specularIntensity=.78;
  c.mesh.material.transmission=gl15fProfile().transmission;c.mesh.material.attenuationDistance=1.15*c.pitch;c.mesh.material.attenuationColor.copy(c.tint).lerp(new T.Color('#ffffff'),gl15fProfile().white);
  // Each cell has independent, spatially varying light transport. All values in linear light.
  c.localLight={value:[0,0,0,0,0,0,0,0]};c.localTint={value:c.tint.clone()};c.tapPulse={value:[0,0,-1]};c.testScatter={value:0};c.exclusion={value:[0,0,0,0]};c.lineClock={value:[0,2,0,0]};c.gloss={value:[.73,.55,.025,.46]};c.winWave={value:[0,0,0,0]};c.faceMeta87={value:[0,0,1,0]};c.faceSegment87={value:[0,0,0,0]};c.sectorFx={value:[0,0,0,0]};c.sectorEdge85={value:[0,0,0,0]};c.sectorPos85={value:[0,0,1,0]};c.manualFx={value:[0,3,0,0]};c.diagonalFx={value:[0,0,0,0]};c.diagonalMode={value:2};c.invalidFx={value:[0,1,0]};c.idleGain={value:0.34};c.rearOptics={value:[0,0,0]};c.rearBoard={value:[(c.col-(N-1)/2)*6/N,((N-1)/2-c.row)*6/N]};c.occupancyFx={value:[0,1]};c.coreGlow={value:0};c.p5Cross={value:0};c.p5Limit={value:0};c.lineSource69={value:[0,0]};
  const material=c.mesh.material;
  c.glD9Dim={value:0};c.glDGlow={value:0};c.glDOptics={value:new Float32Array([0,0,-2])};c.gl10State={value:new Float32Array(4)};c.gl10Wave={value:0};c.gl10BaseTint={value:c.tint.clone()};
  material.onBeforeCompile=shader=>{shader.uniforms.gl10State=c.gl10State;shader.uniforms.gl10Wave=c.gl10Wave;shader.uniforms.gl10BaseTint=c.gl10BaseTint;shader.fragmentShader="uniform vec4 gl10State; uniform float gl10Wave; uniform vec3 gl10BaseTint;\n"+shader.fragmentShader;shader.uniforms.glVisual67=visualUniform67;shader.uniforms.glLineSource69=c.lineSource69;shader.uniforms.glLocalLight=c.localLight;shader.uniforms.glLocalTint=c.localTint;shader.uniforms.glTapPulse=c.tapPulse;shader.uniforms.glTestScatter=c.testScatter;shader.uniforms.glExclusion=c.exclusion;shader.uniforms.glLineClock=c.lineClock;shader.uniforms.glGloss=c.gloss;shader.uniforms.glWinWave=c.winWave;shader.uniforms.glFaceMeta87=c.faceMeta87;shader.uniforms.glFaceSegment87=c.faceSegment87;shader.uniforms.glSector=c.sectorFx;shader.uniforms.glSectorEdge85=c.sectorEdge85;shader.uniforms.glSectorPos85=c.sectorPos85;shader.uniforms.glManual=c.manualFx;shader.uniforms.glDiagonal=c.diagonalFx;shader.uniforms.glDiagonalMode=c.diagonalMode;shader.uniforms.glInvalid=c.invalidFx;shader.uniforms.glIdleGain=c.idleGain;shader.uniforms.glRearOptics=c.rearOptics;shader.uniforms.glRearBoard=c.rearBoard;shader.uniforms.glOccupancy=c.occupancyFx;shader.uniforms.glCoreGlow=c.coreGlow;shader.uniforms.glP5Cross=c.p5Cross;shader.uniforms.glS4BaseEmission=c.s4BaseEmission;shader.uniforms.glP5Limit=c.p5Limit;shader.fragmentShader='uniform vec2 glVisual67;\nuniform vec2 glLineSource69;\n'+VISUAL_GLSL67+'uniform float glLocalLight[8];\nuniform vec3 glLocalTint;\nuniform vec3 glTapPulse;\nuniform float glTestScatter;\nuniform vec4 glExclusion;\nuniform vec4 glLineClock;\nuniform vec4 glGloss;\nuniform vec4 glWinWave;\nuniform vec4 glFaceMeta87;\nuniform vec4 glFaceSegment87;\nuniform vec4 glSector;\nuniform vec4 glSectorEdge85;\nuniform vec4 glSectorPos85;\nuniform vec4 glManual;\nuniform vec4 glDiagonal;\nuniform float glDiagonalMode;\nuniform vec3 glInvalid;\nuniform float glIdleGain;\nuniform vec3 glRearOptics;\nuniform vec2 glRearBoard;\nuniform vec2 glOccupancy;\nuniform float glCoreGlow;\nuniform float glP5Cross;\nuniform vec3 glS4BaseEmission;\nuniform float glP5Limit;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 gp=vEmissiveMapUv-vec2(.5);
     float gv=clamp(0.58+0.42*gp.y+0.25*abs(gp.x),0.36,0.95);
     diffuseColor.rgb*=mix(1.0,gv,glGloss.w);
     float manualAmount=0.0;
     if(glManual.y<1.5)diffuseColor.rgb*=1.0-.70*manualAmount;
     else if(glManual.y<2.5){float fog=fract(sin(dot(floor((gp+.5)*140.0),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb=mix(diffuseColor.rgb, mix(diffuseColor.rgb,vec3(.23,.26,.28),.30)*(.67+.42*fog),manualAmount);}
     else diffuseColor.rgb*=1.0-.17*manualAmount;
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance += glS4BaseEmission;
#include <emissivemap_fragment>
    vec2 p=vEmissiveMapUv-vec2(0.5);
    // Unlit glass: fade the authored internal scatter, not the glass geometry or transmission.
    float dormancy=clamp((.68-glIdleGain)/.34,0.0,1.0);
    float passiveOptics=mix(1.0,.40,dormancy);
    float bodyShade=clamp(.69+.48*p.y+.28*abs(p.x),.48,.94);
    totalEmissiveRadiance*=mix(1.0,.25,dormancy);
    totalEmissiveRadiance*=mix(1.0,bodyShade,glGloss.w);
    float localLight=0.0;
    localLight+=glLocalLight[0]*(0.20+0.80*exp(-3.5*length(p-vec2(0.0,0.52))));
    localLight+=glLocalLight[1]*(0.20+0.80*exp(-3.5*length(p-vec2(0.52,0.0))));
    localLight+=glLocalLight[2]*(0.20+0.80*exp(-3.5*length(p-vec2(0.0,-0.52))));
    localLight+=glLocalLight[3]*(0.20+0.80*exp(-3.5*length(p-vec2(-0.52,0.0))));
    localLight+=glLocalLight[4]*(0.20+0.80*exp(-3.5*length(p-vec2(0.52,0.52))));
    localLight+=glLocalLight[5]*(0.20+0.80*exp(-3.5*length(p-vec2(0.52,-0.52))));
    localLight+=glLocalLight[6]*(0.20+0.80*exp(-3.5*length(p-vec2(-0.52,-0.52))));
    localLight+=glLocalLight[7]*(0.20+0.80*exp(-3.5*length(p-vec2(-0.52,0.52))));
    totalEmissiveRadiance+=glLocalTint*min(localLight,0.88);
    // Short radial impulse crosses the pressed glass and its immediate neighbours.
    float phase=glTapPulse.z;
    if(glVisual67.x<.5 && phase>=0.0 && phase<1.0){
      float r=length(p-glTapPulse.xy);
      float radius=0.045+0.95*phase;
      float delta=(r-radius)/0.065;
      float band=exp(-delta*delta);
      float envelope=(1.0-smoothstep(0.32,1.0,phase))*smoothstep(0.0,0.06,phase);
      totalEmissiveRadiance+=mix(glLocalTint,vec3(1.0,0.85,0.58),0.48)*band*envelope*1.25;
    }
    // Diffuse component of the independent rear light, proportional to actual transmission.
    totalEmissiveRadiance+=glLocalTint*glTestScatter*mix(1.0,.10,dormancy);
    // Optical scattering authored in local glass coordinates, no image overlays.
    vec2 q=abs(p)-vec2(.347);
    float sd=length(max(q,vec2(0.0)))+min(max(q.x,q.y),0.0)-.115;
    float rimBand=exp(-pow((sd+.017)/.016,2.0));
    float softRim=exp(-pow((sd+.044)/.043,2.0));
    float facing=clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0);
    float fres=pow(1.0-facing,2.1);
    float edgeDir=clamp(.52+.72*p.y-.21*p.x,.15,1.0);
    vec3 eyeDir=normalize(vViewPosition);
    float specSpot=exp(-pow((p.x+.16+eyeDir.x*.15)/.30,2.0)-pow((p.y-.365+eyeDir.y*.08)/.065,2.0));
    float lowerBounce=exp(-pow((p.y+.365)/.075,2.0)-pow((p.x-.09)/.35,2.0));
    vec3 rimTint=mix(glLocalTint,vec3(.92,.98,1.),.32);
    float grain=.5;
    if(glReflectMode77<.5) totalEmissiveRadiance+=passiveOptics*rimTint*glGloss.x*(rimBand*edgeDir*.9+softRim*.19+fres*.13);
    if(glReflectMode77<.5) totalEmissiveRadiance+=passiveOptics*mix(glLocalTint,vec3(1.0,.94,.82),.40)*glGloss.y*specSpot*.72;
    if(glReflectMode77<.5) totalEmissiveRadiance+=passiveOptics*glLocalTint*glGloss.y*lowerBounce*.54;
    totalEmissiveRadiance+=passiveOptics*glLocalTint*grain*glGloss.z;
    // Manual marks are independent of automatic restrictions. Applied before the groove and victory layers.
    float ma=0.0;
    if(glManual.y<1.5){totalEmissiveRadiance*=1.0-.76*ma;}
    else if(glManual.y<2.5){float frost=fract(sin(dot(floor((p+.5)*115.0),vec2(127.1,311.7)))*43758.5453);totalEmissiveRadiance*=1.0-.57*ma;totalEmissiveRadiance+=ma*mix(glLocalTint,vec3(.36,.46,.53),.55)*(.025+.07*frost);}
    else {float span=1.0-smoothstep(.22,.34,max(abs(p.x),abs(p.y)));float crossLine=max(exp(-pow((p.x-p.y)/.016,2.0)),exp(-pow((p.x+p.y)/.016,2.0)))*span;float crossHalo=max(exp(-pow((p.x-p.y)/.050,2.0)),exp(-pow((p.x+p.y)/.050,2.0)))*span;totalEmissiveRadiance+=ma*mix(glLocalTint,vec3(.77,.88,.93),.65)*(.56*crossLine+.11*crossHalo);}
    // Completion illumination lives in the same material shader as the glass.
    float w=glWinWave.x;
    vec3 victoryTint=glWinWave.z<.5?vec3(1.0,.64,.17):glWinWave.z<1.5?mix(glLocalTint,vec3(.35,.85,1.),.3):vec3(.49,.72,1.);
    float waveBand=exp(-pow((p.y+.22*sin(glWinWave.w*5.0+p.x*4.0))/.14,2.0));
    if(glWinWave.z>=21.0 && glWinWave.z<=32.0){
      float m=glWinWave.z-20.0,t87=glWinWave.w;
      vec2 q87=(glFaceMeta87.xy+vec2(p.x,-p.y))/glFaceMeta87.z;
      float r87=length(q87-0.5)*1.4142;
      float env87=sin(3.14159265*clamp(t87,0.0,1.0));
      float side87=min(min(q87.x,q87.y),min(1.-q87.x,1.-q87.y));
      float edge87=exp(-pow(side87/.022,2.));
      float perimeter87=(q87.y<q87.x && q87.y<1.-q87.x)?q87.x*.25:(q87.x>q87.y&&q87.x>1.-q87.y)?.25+q87.y*.25:(q87.y>q87.x&&q87.y>1.-q87.x)?.5+(1.-q87.x)*.25:.75+(1.-q87.y)*.25;
      vec3 gold87=vec3(1.,.78,.38), hue87=gold87;
      float fx87=0.;
      if(m<1.5)fx87=.5*waveBand;
      else if(m<2.5){for(int j=0;j<3;j++){float a87=(t87-float(j)*.22)/.56;fx87+=step(0.,a87)*step(a87,1.)*exp(-pow((r87-a87*1.4)/.055,2.));}}
      else if(m<3.5)fx87=1.8*edge87*exp(-pow((fract(t87-perimeter87+.5)-.5)/.09,2.));
      else if(m<4.5){float v87=q87.x+q87.y*.72-t87*1.9;hue87=.55+.45*cos(v87*40.+vec3(0.,2.094,4.189));fx87=exp(-pow(v87/.13,2.));}
      else if(m<5.5){vec2 ab87=glFaceSegment87.zw-glFaceSegment87.xy;float h87=clamp(dot(q87-glFaceSegment87.xy,ab87)/max(dot(ab87,ab87),.00001),0.,1.);fx87=1.6*exp(-pow(length(q87-glFaceSegment87.xy-ab87*h87)/.012,2.))*step(h87,t87*1.5)+glFaceMeta87.w*specSpot;}
      else if(m<6.5){float y87=q87.y-t87*1.2+.11*sin(q87.x*12.+t87*8.);fx87=exp(-pow(y87/.065,2.))+exp(-pow((y87+.22)/.06,2.));hue87=mix(vec3(.22,.95,.83),gold87,smoothstep(-.15,0.,y87));}
      else if(m<7.5)fx87=glFaceMeta87.w*(.6+1.4*specSpot);
      else if(m<8.5)fx87=.3*softRim;
      else if(m<9.5)fx87=2.*edge87*pow(.5+.5*cos((perimeter87-t87*1.15)*43.9823),16.);
      else if(m<10.5)fx87=exp(-pow((abs(q87.x-.5)+abs(q87.y-.5)-(1.-t87*1.9))/.07,2.))+step(.53,t87)*exp(-pow((r87-(t87-.53)*2.4)/.05,2.));
      else if(m<11.5){vec2 p87=p*9.+vec2(0.,t87*5.);float h87=fract(sin(dot(floor(p87),vec2(12.9898,78.233)))*43758.5453);fx87=1.7*exp(-dot(fract(p87)-.5,fract(p87)-.5)*95.)*step(.55,h87);}
      else fx87=1.6*edge87*smoothstep(.65,.9,t87);
      totalEmissiveRadiance+=w*(glLocalTint*.42+hue87*.60)+env87*hue87*fx87*.8;
    }else{totalEmissiveRadiance+=w*(glLocalTint*.65+victoryTint*(.23+.8*waveBand+.42*rimBand));}
    totalEmissiveRadiance+=glWinWave.y*glLocalTint;
    // Lab 15 sector-only reward; existing persistent lighting and victory are separate.
    if(glSector.x>0.0001){
      vec2 axis=vec2(cos(glSector.w),sin(glSector.w));
      float u=dot(p,axis),v=dot(p,vec2(-axis.y,axis.x));
      float phase=glSector.y;
      float band=exp(-pow((u-mix(-.53,.53,phase))/.17,2.0));
      vec3 tint=mix(glLocalTint,vec3(.95,.82,.48),.23);
      if(glSector.z>10.5){
        float m=glSector.z-10.0;
        float a=glSector.x, t=phase;
        vec3 gold=vec3(1.,.72,.27), ice=vec3(.52,.86,1.);
        vec3 white=mix(glLocalTint,vec3(.89,1.,.96),.72);
        float edge= max(max(glSectorEdge85.x*exp(-pow((p.x+.43)/.035,2.0)),glSectorEdge85.y*exp(-pow((p.x-.43)/.035,2.0))),max(glSectorEdge85.z*exp(-pow((p.y+.43)/.035,2.0)),glSectorEdge85.w*exp(-pow((p.y-.43)/.035,2.0))));
        float dist85=length(glSectorPos85.xy+p)/max(1.,glSectorPos85.z);
        float energy=.25;
        vec3 hue=white;
        if(m<1.5){energy=.32+.75*exp(-pow((u-mix(-.55,.55,t))/.20,2.0));}
        else if(m<2.5){energy=.40+.55*exp(-pow((u-mix(-.55,.55,fract(t*2.0)))/.12,2.0));}
        else if(m<3.5){energy=.62+.35*specSpot+.18*rimBand;}
        else if(m<4.5){energy=.12+1.65*edge;hue=gold;}
        else if(m<5.5){float q=6.28318*(u*.95+t*1.6);hue=.55+.45*cos(q+vec3(0.,2.094,4.189));energy=.2+1.15*pow(.5+.5*sin(v*12.+u*17.-t*19.),5.);}
        else if(m<6.5){vec2 q=p*10.+vec2(0.,-t*4.);float seed=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);float point=exp(-dot(fract(q)-.5,fract(q)-.5)*75.);energy=.21+1.6*point*step(.52,seed);}
        else if(m<7.5){energy=.70+.35*specSpot+.30*softRim;}
        else if(m<8.5){float horizontal=exp(-pow(p.y/.022,2.0))*mix(1.-glSectorEdge85.x,1.-glSectorEdge85.y,step(0.,p.x));float vertical=exp(-pow(p.x/.022,2.0))*mix(1.-glSectorEdge85.z,1.-glSectorEdge85.w,step(0.,p.y));energy=.17+1.6*max(horizontal,vertical)+.4*specSpot;}
        else if(m<9.5){float r1=exp(-pow((dist85-t*1.22)/.075,2.0));float r2=exp(-pow((dist85-(t-.22)*1.55)/.075,2.0))*smoothstep(.22,.28,t);energy=.13+1.4*(r1+r2*.7);}
        else if(m<10.5){hue=gold;energy=.45+.62*band+.45*softRim;}
        else if(m<11.5){float ang=atan(p.y+.0001,p.x+.0001),r=length(p);float branch=pow(abs(cos(ang*3.+.7*sin(r*18.))),24.)*smoothstep(.05,.12,r);float fork=pow(abs(cos(ang*6.-r*9.)),30.)*smoothstep(.19,.25,r);hue=ice;energy=.18+1.2*branch+.65*fork;}
        else{hue=gold;energy=.26+.9*edge+.50*rimBand+.20*specSpot;}
        totalEmissiveRadiance+=a*hue*energy;
      }else if(glSector.z<1.5){
        totalEmissiveRadiance+=glSector.x*tint*(.23+.76*band+.20*rimBand);
      }else if(glSector.z<2.5){
        totalEmissiveRadiance+=glSector.x*(glLocalTint*.27+vec3(.9,.85,.65)*(.49*rimBand+.40*specSpot+.19*softRim));
      }else if(glSector.z<3.5){
        float silk=exp(-pow((u-mix(-.6,.6,phase)+.11*sin(v*9.0+phase*5.0))/.24,2.0));
        vec3 aurora=mix(tint,vec3(.37,.76,.95),.25+.20*sin(v*5.0+phase*4.0));
        totalEmissiveRadiance+=glSector.x*(aurora*(.29+.85*silk)+vec3(.86,.94,1.)*.31*rimBand);
      }else{
         // Aurora+: a narrow moving front, refracted caustic, and fading wake.
         float travel=clamp(phase*2.6,0.0,1.0);
         float f=u-mix(-.70,.70,travel)+.075*sin(v*10.0+travel*4.0);
         float crest=exp(-pow(f/.105,2.0));
         float halo=exp(-pow(f/.245,2.0));
         float wake=exp(-pow((f+.20)/.32,2.0));
         float caustic=pow(.5+.5*sin(v*17.0+u*7.0-travel*9.0),4.0)*halo;
         float movingEdge=rimBand*(.18+.82*halo);
         vec3 aurora=mix(glLocalTint,vec3(.31,.77,1.),.29);
         vec3 bright=mix(glLocalTint,vec3(.92,1.,.96),.68);
         totalEmissiveRadiance+=glSector.x*(aurora*(.23+.54*wake+.52*halo)+bright*(1.60*crest+.33*caustic+.63*movingEdge+.27*specSpot*halo));
         // Separate, low amplitude closing shimmer (phase > 1), never a sustained light change.
         float landing=smoothstep(1.0,1.10,phase)*(1.0-smoothstep(1.18,1.45,phase));
         totalEmissiveRadiance+=glSector.x*landing*(aurora*.45+bright*rimBand*.85);
      }
    }
    // Embedded optical groove: narrow internal core with diffuse scattering in the glass.
    if(false && glVisual67.y<.5){
    float mode=glLineClock.y;
    float width=mode<1.5?0.009:0.012;
    float hx=exp(-pow(p.y/width,2.0))*glExclusion.x;
    float vy=exp(-pow(p.x/width,2.0))*glExclusion.y;
    float haloH=exp(-pow(p.y/0.048,2.0))*glExclusion.x;
    float haloV=exp(-pow(p.x/0.048,2.0))*glExclusion.y;
    float ph=glLineClock.x*2.8;
    float nodeH=exp(-pow(sin((p.x+glLineClock.z)*3.14159-ph)/0.25,2.0))*haloH;
    float nodeV=exp(-pow(sin((p.y+glLineClock.w)*3.14159+ph)/0.25,2.0))*haloV;
    float pulse=0.86+0.14*sin(glLineClock.x*2.5);
    float beam=max(hx,vy);float halo=max(haloH,haloV);float node=max(nodeH,nodeV);
    vec3 lineColor=mix(vec3(0.23,0.85,1.0),glLocalTint,0.17);
    if(mode>2.5)beam*=0.42+0.58*max(nodeH,nodeV);
    totalEmissiveRadiance+=lineColor*pulse*(beam*(mode<1.5?0.85:1.35)+halo*(mode<1.5?0.13:0.24)+node*(mode<1.5?0.0:0.58));
    }else if(false && max(glExclusion.x,glExclusion.y)>.001){totalEmissiveRadiance+=lines67(p,glLineSource69,glVisual67.y,glLineClock.x,glExclusion.xy);}
    if(glVisual67.x>.5 && glOccupancy.x>.5){totalEmissiveRadiance+=activation67(p,glVisual67.x,glLineClock.x,glTapPulse.z);}
    // Directional diagonal exclusion inside the glass. Each corner has its own source.
    // Keep the centre clear so a manual embedded cross cannot be confused with this mark.
    float diagCore=0.0;float diagHalo=0.0;
    for(int k=0;k<4;k++){
      vec2 dir=vec2((k==0||k==3)?-1.0:1.0,(k==0||k==1)?1.0:-1.0);
      float along=dot(p,dir)*0.70710678;
      float across=dot(p,vec2(-dir.y,dir.x))*0.70710678;
      float gain=0.0;
      float a=0.0;float b=0.0;
      if(glDiagonalMode<1.5){
        // D01: a filament directed from the facing corner towards the interior.
        float span=smoothstep(.12,.20,along)*(1.0-smoothstep(.49,.57,along));
        a=exp(-pow(across/.013,2.0))*span;
        b=exp(-pow(across/.047,2.0))*span*.28;
      }else if(glDiagonalMode<2.5){
        // D02: a corner-localised optical glow, no central symbol.
        vec2 qd=(p-dir*.32)/vec2(.19,.19);
        a=exp(-dot(qd,qd))*.88;
        b=exp(-dot(qd,qd)*.30)*.29;
      }else{
        // D03: a short transverse barrier between the corner and the centre.
        float span=1.0-smoothstep(.095,.14,abs(across));
        a=exp(-pow((along-.32)/.018,2.0))*span;
        b=exp(-pow((along-.32)/.061,2.0))*span*.30;
      }
      diagCore=max(diagCore,gain*a);diagHalo=max(diagHalo,gain*b);
    }
    float diagPulse=0.88+0.12*sin(glLineClock.x*2.1);
    vec3 diagTint=mix(vec3(.88,.76,.47),glLocalTint,.22);
    // Keep grooves dominant on overlapping rows/columns, and preserve M03's centre.
    float diagBalance=1.0-.20*max(glExclusion.x,glExclusion.y);
    totalEmissiveRadiance+=diagTint*diagPulse*diagBalance*(diagCore*1.15+diagHalo*.65);
    // Temporary rejection channel; no change to any persistent puzzle signal.
    float rejectGain=glInvalid.x;
    if(rejectGain>0.001){
      float rj=max(abs(p.x),abs(p.y));
      vec3 rejectTint=vec3(1.0,.18,.055);
      float rejectMask=0.0;
      if(glInvalid.y<1.5){
        rejectMask=.58*exp(-dot(p,p)/.13)+.70*exp(-pow((rj-.38)/.055,2.0));
      }else if(glInvalid.y<2.5){
        rejectTint=vec3(1.0,.43,.095);
        rejectMask=.32*exp(-dot(p,p)/.14)+.95*exp(-pow((rj-.40)/.036,2.0));
      }else{
        float radius=.055+glInvalid.z*.62;
        rejectMask=1.3*exp(-pow((length(p)-radius)/.036,2.0))+.22*exp(-dot(p,p)/.16);
      }
      totalEmissiveRadiance+=rejectTint*rejectMask*rejectGain;
    }


   `);
   // Display-linear exposure trim for passive glass only; retain the physical material and all active optical channels.
   shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
 gl_FragColor.rgb *= glIdleGain;
 // Shared rear source: calibrated forward scatter through the tinted glass.
 // Only passive plates receive the supplemental term; active effects stay unchanged.
 vec2 rearUV=vEmissiveMapUv-vec2(.5);
 vec2 rearXY=glRearBoard+rearUV;
 float rearField=.25+.75*exp(-dot(rearXY,rearXY)/9.0);
 float rearFace=1.0-.28*smoothstep(.35,.50,max(abs(rearUV.x),abs(rearUV.y)));
 vec3 rearTint=mix(glLocalTint,vec3(.78,.88,1.0),.075);
 gl_FragColor.rgb+=rearTint*glRearOptics.x*glRearOptics.y*glRearOptics.z*rearField*rearFace*.85;
 gl_FragColor.rgb+=mix(glLocalTint,vec3(1.0,.90,.70),.10)*glCoreGlow*rearField*rearFace;
 // Lab 17: persistent occupancy signal in the original glass UV coordinates.
 // Contrast is deliberately applied after tone mapping: a bright completed sector
 // must not wash out its only occupied tile. No signal on an unoccupied tile.
 if(glOccupancy.x>0.5 && gl10State.x<0.5){
   vec2 op=vEmissiveMapUv-vec2(.5);
   float oradius=length(op);
   float oa=glOccupancy.y;
   float od=0.0, oline=0.0, oborder=0.0, oglow=0.0;
   vec3 owarm=vec3(1.0,.78,.36);
   vec3 owhite=vec3(1.0,.96,.77);
   if(oa<1.5){
     // L01: closed gold perimeter, with a fine dark optical shoulder.
     vec2 oq=abs(op)-vec2(.292);
     od=length(max(oq,vec2(0.0)))+min(max(oq.x,oq.y),0.0)-.095;
     oline=1.0-smoothstep(.0185-max(.0002,fwidth(od)*.65),.0185+max(.0002,fwidth(od)*.65),abs(od));
     oborder=1.0-smoothstep(.0425-max(.0002,fwidth(od)*.65),.0425+max(.0002,fwidth(od)*.65),abs(od));
     oglow=exp(-pow(od/.078,2.0))*.18;
   }else if(oa<2.5){
     // L02: smaller, internal rounded-square halo, not the outer bevel.
     vec2 oq=abs(op)-vec2(.211);
     od=length(max(oq,vec2(0.0)))+min(max(oq.x,oq.y),0.0)-.088;
     oline=1.0-smoothstep(.0145-max(.0002,fwidth(od)*.65),.0145+max(.0002,fwidth(od)*.65),abs(od));
     oborder=(1.0-smoothstep(.0375-max(.0002,fwidth(od)*.65),.0375+max(.0002,fwidth(od)*.65),abs(od)))*.82;
     oglow=exp(-pow(od/.089,2.0))*.27;
   }else{
     // L03: concentrated circular source, with a bright upper crown.
     od=oradius-.119;
     float crown=exp(-pow((op.y-.355)/.029,2.0))*(1.0-smoothstep(.21,.34,abs(op.x)));
     oline=max(1.0-smoothstep(.0165-max(.0002,fwidth(od)*.65),.0165+max(.0002,fwidth(od)*.65),abs(od)),crown*.96);
     oborder=max(1.0-smoothstep(.029,.062,abs(od)),exp(-pow((op.y-.355)/.062,2.0))*(1.0-smoothstep(.24,.39,abs(op.x)))*.70);
     oglow=exp(-dot(op,op)/.064)*.27;
   }
   // Dark shoulder and warm core form a readable silhouette on all six colours.
   vec3 shadow=gl_FragColor.rgb*.40;
   gl_FragColor.rgb=mix(gl_FragColor.rgb,shadow,oborder*(glVisual67.x>.5?.40:.75));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,owarm,oglow);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(owarm,owhite,oline),oline*(glVisual67.x>.5?.68:.98));
 }

 `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
 vec2 p5p=vEmissiveMapUv-vec2(.5); float p5sd=max(min(abs(p5p.x-p5p.y),abs(p5p.x+p5p.y))*.70710678-.013,max(abs(p5p.x),abs(p5p.y))-.19); float p5aa=max(fwidth(p5sd)*.65,.0002); float p5span=1.0; float p5x=1.0-smoothstep(-p5aa,p5aa,p5sd); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),p5span*p5x*glP5Cross*(1.-glDOptics.x)); /* Step 3: final whitepoint ceiling is applied once to the complete lantern canvas. */
 `);
  if(ATELIER_EXTRA)attachReflection77(shader,reflection77,'vEmissiveMapUv-vec2(.5)');else shader.fragmentShader='const float glReflectMode77=0.;\n'+shader.fragmentShader;
  shader.uniforms.glD9Dim=c.glD9Dim;shader.uniforms.glDGlow=c.glDGlow;shader.uniforms.glDOptics=c.glDOptics;gl10ShaderState(shader,'vEmissiveMapUv','gl10State','gl10BaseTint','gl10Wave');
  };material.customProgramCacheKey=()=> 'G04_local_light_v77_gl10_state_d10';material.needsUpdate=true;
  // An opaque luminous semiconductor core physically inside the glass volume. The transmissive surface remains the original G04.
  c.led=new T.Mesh(new T.SphereGeometry(1,20,12),new T.MeshBasicMaterial({color:0xffffff}));c.led.scale.set(.07*c.pitch,.07*c.pitch,.020*c.pitch);c.led.position.z=.023*c.pitch;c.led.visible=false;c.mesh.add(c.led);
  // Low, diffuse backlight behind each plate, driven by region identity, not tint equality.
  const rear=new T.BufferGeometry(),vertices=[0,0,0],faces=[];for(let q=0;q<4;q++){const a=q*Math.PI/2;for(let j=0;j<=8;j++){let t=a+j*Math.PI/16;vertices.push((Math.sign(Math.cos(a+Math.PI/4))*.31+.12*Math.cos(t))*c.pitch,(Math.sign(Math.sin(a+Math.PI/4))*.31+.12*Math.sin(t))*c.pitch,0);}}for(let i=1;i<=36;i++)faces.push(0,i,i===36?1:i+1);rear.setAttribute('position',new T.Float32BufferAttribute(vertices,3));rear.setIndex(faces);rear.computeVertexNormals();
  c.diffuser=new T.Mesh(rear,new T.MeshBasicMaterial({color:0x000000,transparent:false,depthWrite:true}));c.diffuser.position.z=-.34*c.pitch;c.diffuser.visible=false;c.anchor.add(c.diffuser);
  // Local real dynamic light. One per region is pooled below; emissive spill supplements illumination of almost coplanar glass surfaces.
 }
 const lights=new Map();const pooled=new Set();for(const c of cells){if(c.missing||pooled.has(c.region))continue;pooled.add(c.region);for(let slot=0;slot<quota;slot++){let light=new T.PointLight(spec.ledColor,0,spec.range,2);c.anchor.add(light);lights.set(quota===1?c.region:c.region+":"+slot,{light,host:c,region:c.region,slot});}}
 function move(c,to,ms,now){let s=c.state;s.pending=null;s.from=s.depth;s.to=to;s.moveAt=now;s.moveMs=ms;active=true;}
 function isSelected(c){return selected.get(selectionKey(c))===c;}
 function pointerDown(c,now=performance.now()){if(!c)return;if(downCell&&downCell!==c)cancel(now);downCell=c;c.state.tapAt=now;if(isSelected(c)||!motionProfile83()||reduced)move(c,spec.travel,spec.down,now);onHaptic(12);if(!isSelected(c))onClick('down');}
 function cancel(now=performance.now()){if(!downCell)return;move(downCell,isSelected(downCell)?spec.hold:0,spec.release,now);downCell=null;}
 function release(c,to,now){const s=c.state;if(s.to===spec.travel&&now<s.moveAt+s.moveMs){s.pending={at:s.moveAt+s.moveMs,to};active=true;}else move(c,to,spec.release,now);}
 function pointerUp(c,now=performance.now()){if(!downCell||c!==downCell){cancel(now);return false;}downCell=null;if(quota===2&&!isSelected(c)&&glCP13Board().placement([...selected.values()].map(x=>x.id),[],c.id)){release(c,0,now);return false;}const prev=selected.get(selectionKey(c));if(prev===c){selected.delete(selectionKey(c));c.motion83=null;resetMotion83(c);release(c,0,now);onClick('off');}else{if(prev){prev.motion83=null;resetMotion83(prev);move(prev,0,spec.release,now);}selected.set(selectionKey(c),c);c.state.pulseAt=now;const profile=motionProfile83();if(profile&&!reduced){move(c,0,1,now);c.motion83={start:now,profile};}else release(c,spec.hold,now);onClick('on');}active=true;return true;}
 function clear(now=performance.now()){cancel(now);selected.clear();for(const c of cells){c.state.tapAt=-1e6;c.motion83=null;resetMotion83(c);move(c,0,spec.release,now);}active=true;}
 function setVariant(id,now=performance.now()){const next=RESPONSE_VARIANTS.find(v=>v.id===id);if(!next)throw Error('Unknown response '+id);spec=next;clear(now);return spec;}
 let last=0;function approach(v,t,dt,ms){if(Math.abs(v-t)<.001)return t;return v+(t-v)*(1-Math.exp(-dt*4/Math.max(1,ms)));}
 function update(now){const dt=Math.min(250,Math.max(1,last?now-last:16));last=now;let busy=false;const gl30PulseSources=(typeof gl30Optimized!=='undefined'&&gl30Optimized)?cells.filter(source=>pulseEnabled&&now-source.state.tapAt>=0&&now-source.state.tapAt<PULSE_MS):cells;
  for(const c of gl31LocalCells(cells,"response")){let s=c.state,t=clamp((now-s.moveAt)/s.moveMs);let e=s.to>s.from&&spec.id==='R03'?1-Math.pow(1-t,2):smooth(t);if(s.to<s.from&&t<1)e+=(spec.id==='R03'?.26:spec.id==='R02'?.17:.08)*Math.sin(t*Math.PI*2)*Math.sin(t*Math.PI);s.depth=s.from+(s.to-s.from)*e;c.mesh.position.z=c.z0-s.depth*c.pitch;if(ATELIER_EXTRA&&applyMotion83(c,now))busy=true;if(t<1)busy=true;if(s.pending){if(now>=s.pending.at){const p=s.pending;move(c,p.to,spec.release,now);}busy=true;}
   let pulseSource=null;for(const source of gl30PulseSources){const age=now-source.state.tapAt;if(pulseEnabled&&age>=0&&age<PULSE_MS&&Math.hypot(source.row-c.row,colDelta(source,c))<=1.45&&(!pulseSource||source.state.tapAt>pulseSource.state.tapAt))pulseSource=source;}
   if(pulseSource){c.tapPulse.value[0]=colDelta(pulseSource,c);c.tapPulse.value[1]=c.row-pulseSource.row;c.tapPulse.value[2]=(now-pulseSource.state.tapAt)/PULSE_MS;busy=true;}else c.tapPulse.value[2]=-1;
   c.testScatter.value=testBacklight*transmission*.32;
   const sel=isSelected(c),region=quota===2?regionCount(c.region)>=2:selected.has(c.region)||sharedSources(c).length>0;c.occupancyFx.value[0]=sel?1:0;c.occupancyFx.value[1]=occupancyStyle;let spill=0;const target=gl31On()?gl31SpillTarget: Array(8).fill(0),dirs=gl31Dirs;target.fill(0);
   for(const source of selected.values()){if(source===c)continue;const dr=source.row-c.row,dc=colDelta(source,c),idx=dirs.findIndex(([r,k])=>r===dr&&k===dc);if(idx<0)continue;const gain=idx<4?1:.64;const amount=(.67+spec.spill*.8)*gain*source.state.level*spillScale;target[idx]+=amount;spill+=amount;}
   spill=Math.min(.96,spill);for(let i=0;i<8;i++){const v=c.localLight.value[i];c.localLight.value[i]=approach(v,Math.min(1,target[i]),dt,spec.rise*.9);if(Math.abs(c.localLight.value[i]-Math.min(1,target[i]))>.001)busy=true;}
   s.level=sel&&visualState67().activation.selected==='original'&&!s4Restoring?Math.max(s.level,Math.min(1,Math.max(0,(now-s.pulseAt)/120))):approach(s.level,sel?1:0,dt,sel?spec.rise:spec.fall);s.region=approach(s.region,region?1:0,dt,region?spec.rise*1.65:spec.fall);s.spill=approach(s.spill,spill,dt,spec.rise*.9);let pulse=sel&&visualState67().activation.selected==='original'?.25*Math.max(0,1-Math.abs(now-s.pulseAt-120)/120):spec.id==='R03'&&sel?.33*Math.exp(-Math.max(0,now-s.pulseAt)/155):sel?.12*Math.exp(-Math.max(0,now-s.pulseAt)/145):0;
   c.led.visible=s.level>.008;c.led.scale.set(spec.ledRadius*c.pitch,spec.ledRadius*c.pitch,.024*c.pitch);c.led.material.color.set(spec.ledColor).multiplyScalar(spec.ledPower*s.level*(1+pulse)*(1+.28*(c.glDGlow?.value||0))*(1+glDRegionPulse(c,now)));
   const mat=c.mesh.material;mat.emissiveMap=s.level>.008?coreMaps[spec.id]:washMap;mat.emissive.copy(c.tint);mat.emissiveIntensity=.28+s.region*.20+s.level*spec.core*(1+pulse)*.55;if(ATELIER_EXTRA)setMaterialColor71(c,mat,.15*s.region+.07*s.level);
   c.diffuser.visible=s.region>.008||s.spill>.008||s.level>.008||testBacklight>.001;c.diffuser.material.color.copy(c.tint).multiplyScalar(.12+s.region*.18+s.spill*.55+s.level*.35+testBacklight*1.25); if(c.edgeMat){c.edgeMat.color.copy(c.tint).multiplyScalar(.32+1.0*s.region);c.edgeMat.emissive.copy(c.tint);c.edgeMat.emissiveIntensity=.06+.20*s.region;}
   if(Math.abs(s.level-(sel?1:0))>.001||Math.abs(s.region-(region?1:0))>.001||Math.abs(s.spill-spill)>.001||pulse>.003)busy=true;
  }
  for(const [region,rec] of lights){let c=quota===2?[...selected.values()].filter(x=>x.region===rec.region)[rec.slot]:selected.get(region);if(c){if(rec.host!==c){c.anchor.add(rec.light);rec.host=c;}rec.light.position.set(0,0,.12*c.pitch-c.state.depth*c.pitch);rec.light.color.set(spec.ledColor);rec.light.distance=spec.range*c.pitch;rec.light.intensity=spec.pointPower*c.pitch*c.pitch*c.state.level;}else rec.light.intensity=0;}
  active=busy;return busy;
 }
 function state(){return {variant:spec.id,spillScale,transmission,testBacklight,pulseEnabled,selected:[...selected.values()].map(c=>c.id),cells:cells.map(c=>({id:c.id,region:c.region,selected:isSelected(c),depth:c.state.depth,led:c.state.level,regionGlow:c.state.region,spill:c.state.spill,emissive:c.mesh.material.emissiveIntensity,ledZ:c.led.position.z,ledVisible:c.led.visible,localLight:[...c.localLight.value],rearLight:c.diffuser.material.color.toArray(),rearVisible:c.diffuser.visible,transmission:c.mesh.material.transmission,tapPulse:[...c.tapPulse.value],testScatter:c.testScatter.value})),lights:[...lights.values()].map(r=>r.light.intensity)};}
 function dispose(){for(const {light} of lights.values())light.removeFromParent();for(const c of cells){c.mesh.remove(c.led);c.led.geometry.dispose();c.led.material.dispose();c.diffuser.removeFromParent();c.diffuser.geometry.dispose();c.diffuser.material.dispose();c.mesh.material.emissiveMap=null;c.mesh.material.needsUpdate=true;c.mesh.material.emissiveIntensity=0;c.motion83=null;resetMotion83(c);c.mesh.position.z=c.z0;}if(!gl9MasksReleased){gl9MasksReleased=true;for(const [kind,tx] of [...Object.entries(coreMaps).map(([k,t])=>['core'+k,t]),['wash',washMap]]){const e=gl9ResponseCache.get(kind);if(e&&e.tx===tx){if(--e.refs<=0){e.tx.dispose();gl9ResponseCache.delete(kind);}}else tx.dispose();}}}
 return {ids:()=>[...selected.values()].map(c=>c.id),pointerDown,pointerUp,cancel,clear,setVariant,update,state,dispose,setSpillScale(v){spillScale=v;active=true;},setOptics(t,b){transmission=clamp(t);testBacklight=Math.max(0,Math.min(2,b));for(const c of cells){const m=c.mesh.material;const value=gl15fId==='A'?((ATELIER_EXTRA?selectedMaterial71()?.[4]:undefined)??transmission):gl15fProfile().transmission;const change=(m.transmission>0)!==(value>0);m.transmission=value;if(change)m.needsUpdate=true;}active=true;},setPulse(v){pulseEnabled=!!v;active=true;},get active(){return active}};
}
