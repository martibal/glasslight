#version 300 es
precision highp float;uniform sampler2D source,glow;uniform vec2 res;out vec4 frag;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 finishColor(vec3 c,vec2 uv){vec3 g=texture(glow,uv).rgb;return c+(1.-c)*g*.65;}
void main(){vec2 uv=gl_FragCoord.xy/res,px=1./res;vec3 c=texture(source,uv).rgb;
 vec3 nw=texture(source,uv+vec2(-1,1)*px).rgb,ne=texture(source,uv+px).rgb,sw=texture(source,uv-px).rgb,se=texture(source,uv+vec2(1,-1)*px).rgb;
 float m=lum(c),a=lum(nw),b=lum(ne),d=lum(sw),e=lum(se),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
 if(hi-lo<max(.035,hi*.12)){frag=vec4(finishColor(c,uv),1.);return;}
 vec2 dir=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float reduce=max((a+b+d+e)*.03125,.0078125);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),-4.,4.)*px;
 vec3 x=.5*(texture(source,uv+dir*(-.1667)).rgb+texture(source,uv+dir*.1667).rgb),y=x*.5+.25*(texture(source,uv-dir*.5).rgb+texture(source,uv+dir*.5).rgb);frag=vec4(finishColor(lum(y)<lo||lum(y)>hi?x:y,uv),1.);
}
