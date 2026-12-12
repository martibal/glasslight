varying vec2 uv0;uniform sampler2D volume;
void main(){vec4 c=texture2D(volume,uv0);float a=min(.30,c.a);vec3 tint=c.rgb/max(c.a,.001);float d=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(clamp(tint+d,0.,1.)*a,a);}
