// Median RGB, 40x40 interior patches, 04_palette_primary.webp (1024x1024).
// Coordinates are original image pixels. No reference image is shipped.
export const REFERENCE_SAMPLES=[[115,115,223,141,98],[310,115,4,132,118],[510,115,161,97,0],[705,115,157,53,3],[115,310,68,0,13],[310,310,29,54,86],[705,310,86,180,167],[115,510,0,57,56],[310,510,158,98,132],[510,510,121,60,17],[705,510,154,40,3],[115,705,193,143,115],[310,705,207,100,6],[705,705,29,145,141],[900,705,169,78,50],[115,900,217,255,231],[310,900,196,123,152],[510,900,63,65,1]];
function hsl([,,r,g,b]){
 r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 const s=d?d/(1-Math.abs(2*l-1)):0;
 let h=d?(max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)*60:0;
 return [(h+360)%360,s*100,l*100];
}
const refs=REFERENCE_SAMPLES.map(p=>({p,hsl:hsl(p)}));
export function referenceFor(hue){return refs.reduce((a,b)=>Math.abs((b.hsl[0]-hue+540)%360-180)<Math.abs((a.hsl[0]-hue+540)%360-180)?b:a);}
export function opticalFill(palette,lit){
 const [h,s,l]=palette,ref=referenceFor(h).hsl,t=Math.max(0,Math.min(1,lit));
 // Preserve the exact gameplay hue. Reference saturation/value are only bounded influences.
 const sat=Math.min(100,(s*.9+ref[1]*.1)*(.72+.24*t));
 const base=l*.56+Math.max(-3,Math.min(3,(ref[2]-40)*.10));
 const light=base+(l*.99-base)*t;
 return `hsl(${h} ${sat}% ${light}%)`;
}
