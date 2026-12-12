varying vec2 uv0;uniform sampler2D volume;uniform vec2 sourceUv;uniform float quality;
void main(){vec4 v=texture2D(volume,uv0);vec2 delta=(uv0-sourceUv)*.065;vec4 rays=vec4(0.);float weight=0.;
 for(int i=1;i<=6;i++){if(quality>.5&&i>3)break;float w=exp(-float(i)*.40);rays+=texture2D(volume,uv0-delta*float(i))*w;weight+=w;}
 rays/=max(weight,.001);gl_FragColor=v*.86+rays*.14;}
