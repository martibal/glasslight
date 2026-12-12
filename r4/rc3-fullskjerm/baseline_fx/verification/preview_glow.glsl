#version 300 es
precision highp float;uniform sampler2D source;uniform vec2 res;uniform float quality;out vec4 frag;
vec3 highlight(vec2 uv){vec3 c=texture(source,clamp(uv,0.,1.)).rgb;float m=max(c.r,max(c.g,c.b));return c*smoothstep(.57,.88,m);}
void main(){vec2 uv=gl_FragCoord.xy/res,px=1./res;vec2 center=vec2(.5,.479);vec3 blur=highlight(uv)*.20;
 blur+=(highlight(uv+vec2(px.x*2.,0.))+highlight(uv-vec2(px.x*2.,0.))+highlight(uv+vec2(0.,px.y*2.))+highlight(uv-vec2(0.,px.y*2.)))*.12;
 blur+=(highlight(uv+px*3.)+highlight(uv-px*3.)+highlight(uv+vec2(px.x,-px.y)*3.)+highlight(uv-vec2(px.x,-px.y)*3.))*.08;
 vec3 rays=vec3(0.);float weights=0.;for(int i=1;i<=6;i++){if(quality>.5&&i>3)break;float w=exp(-float(i)*.50);rays+=highlight(mix(uv,center,float(i)*.045))*w;weights+=w;}
 frag=vec4(clamp(blur*.25+rays/max(weights,.001)*.10,0.,.35),1.);
}
