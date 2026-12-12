from pathlib import Path
P=Path(__file__).parent
room=(P/'room.glsl').read_text()
# Preserve the volume shaders and existing analytic preview AA. Apply the same
# extension in the two final passes, not a rescaled glass mesh or camera.
present='''precision highp float;
varying vec2 uv0;uniform sampler2D volume;
uniform vec2 sourceUv;uniform float roomMode,roomTime,roomGain,roomBrightness;
uniform vec3 roomColor0,roomColor1,roomColor2,roomColor3;
'''+room+'''
void main(){vec4 v=texture2D(volume,uv0);float va=min(.30,v.a);vec3 tint=v.rgb/max(v.a,.001);
 vec4 s=roomLight(uv0,sourceUv,roomMode,roomTime,roomGain,roomBrightness,roomColor0,roomColor1,roomColor2,roomColor3);
 vec3 rgb=clamp(tint,0.,1.)*va*(1.-s.a)+s.rgb;
 float a=1.-(1.-va)*(1.-s.a);
 float d=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 gl_FragColor=vec4(clamp(rgb+d*a,0.,a),a);
}
'''
# Avoid clipping emitted light to alpha (premultiplied compositing requires alpha >= max rgb).
present=present.replace('float alpha=min(.59,strength*.88+vignette);','float alpha=min(.66,strength+vignette);')
(P/'present_full.glsl').write_text(present)
fxaa=(P/'fxaa.glsl').read_text();fxaa=fxaa.replace('float lum(vec3 c)', '''uniform vec2 sourceUv;uniform float roomMode,roomTime,roomGain,roomBrightness;
uniform vec3 roomColor0,roomColor1,roomColor2,roomColor3;
'''+room.replace('float alpha=min(.59,strength*.88+vignette);','float alpha=min(.66,strength+vignette);')+'\nfloat lum(vec3 c)')
fxaa=fxaa.replace('return c+(1.-c)*g*.65;', '''vec3 base=c+(1.-c)*g*.65;vec4 s=roomLight(uv,sourceUv,roomMode,roomTime,roomGain,roomBrightness,roomColor0,roomColor1,roomColor2,roomColor3);float d=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;return clamp(base*(1.-s.a)+s.rgb+d*s.a,0.,1.);''')
(P/'fxaa_full.glsl').write_text(fxaa)
