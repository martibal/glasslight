from pathlib import Path
p=Path(__file__).parent
field=(p/'field.glsl').read_text()
a=(p/'FRAG116.glsl').read_text()
a=a[:a.index('float envelope(')]+field+a[a.index('// Two depth-sorted intersections'):]
a=a.replace('uniform float yaw,pitch,progress,mode,layoutMode,quality,fill;', 'uniform float yaw,pitch,progress,mode,layoutMode,quality,fill,brightness;')
a=a.replace('if(m==3)return vec3(.36,1.,.75);','if(m==3)return vec3(.20,.86,.72);')
# Preserve panel geometry; soften angular transmission shadow in the volume only.
a=a.replace('vec3 transmit=transmission(p,clear);','vec3 transmit=mix(transmission(p,clear),vec3(.78,.83,.86),.72);')
a=a.replace('vec3 trans=transmission(p,clear);','vec3 trans=mix(transmission(p,clear),vec3(.78,.83,.86),.58);')
a=a.replace('int steps=quality>.5?72:48;', 'int steps=quality>.5?18:36;').replace('i<72','i<36')
a=a.replace('float s=start+(float(i)+.5)*ds;', 'float s=start+(float(i)+.5)*ds;')
a=a.replace('vec3 scatter=beamColor*transmit*direct*phase*(.24+medium*.82+sustainField*.95);','vec3 scatter=mix(warm,volumeTint(p,t),.88)*transmit*direct*phase*(.12+medium*1.14+sustainField*.70);')
a=a.replace('(.018+totalField*.14+settle*.018)','(.008+totalField*.12+settle*.012)')
a=a.replace('float extinction=1.-exp(-haze*ds);','float extinction=1.-exp(-haze*ds*smoothstep(0.,.25,end-s));')
a=a.replace('vec3 col=acc+tr*bg;', 'vec3 col=(acc+tr*bg)*clamp(brightness,.70,1.30);')
a=a.replace('frag=vec4(col,1.);','frag=vec4(clamp(col+stableDither(gl_FragCoord.xy)/255.,0.,1.),1.);')
(p/'preview_after.glsl').write_text(a)
b=(p/'GAMEFRAG116.glsl').read_text(); head=b[:b.index('float envelope(')].replace('uniform vec3 eyeLocal; varying vec3 vLocal;', '''uniform sampler2D sceneDepth;uniform mat4 clipToLocal;uniform vec3 eyeLocal;uniform float quality,brightness; varying vec2 uv0;''')
# Depth reconstruction in normalized board coordinates, integrate only up to actual opaque geometry.
b=head+field+'''\nvec3 unproject(float d){vec4 p=clipToLocal*vec4(uv0*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
void main(){
 vec3 rd=normalize(unproject(1.)-eyeLocal);
 float depth=texture2D(sceneDepth,uv0).r;
 float surface=depth<.999999?length(unproject(depth)-eyeLocal):1e3;
 vec2 hit=boxHit(eyeLocal,rd,vec3(-4.7),vec3(4.7));
 float start=max(0.,hit.x),stop=min(hit.y,surface);
 int steps=quality>.5?12:24;float ds=max(0.,stop-start)/float(steps);
 vec3 sum=vec3(0.);float tr=1.;
 for(int i=0;i<24;i++){if(i>=steps||ds<=0.)break;
  float t=start+(float(i)+.5)*ds;vec3 p=eyeLocal+rd*t;vec3 v=p-SRC;float r=length(v);
  float den=energyField(p,progress);float angle=dot(normalize(v+vec3(.0001)),-rd);float phase=.48+.52*angle*angle;
  float fade=smoothstep(0.,.35,surface-t);float amount=den*ds*.30*fade;
  vec3 scatter=volumeTint(p,progress)*phase/(.9+.20*r*r);
  sum+=tr*scatter*amount;tr*=exp(-amount*.65);
 }
 float g=clamp(brightness,.70,1.30);vec3 c=1.-exp(-sum*g*1.45);
 float a=min(.32,max(c.r,max(c.g,c.b))*.72);vec3 tint=c/max(.0001,max(c.r,max(c.g,c.b)));
 gl_FragColor=vec4(tint*a,a);
}\n'''
(p/'game_after.glsl').write_text(b)
(p/'compose.glsl').write_text('''varying vec2 uv0;uniform sampler2D volume;uniform vec2 sourceUv;uniform float pulse,quality;
void main(){vec4 v=texture2D(volume,uv0);vec2 delta=(uv0-sourceUv)*.065;vec4 rays=vec4(0.);float weight=0.;
 for(int i=1;i<=6;i++){if(quality>.5&&i>3)break;float w=exp(-float(i)*.40);rays+=texture2D(volume,uv0-delta*float(i))*w;weight+=w;}
 rays/=max(weight,.001);vec4 c=v*.86+rays*.14;float a=min(c.a,.30);vec3 tint=c.rgb/max(c.a,.001);float d=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(clamp(tint+d,0.,1.)*a,a);}
''')
