// One description of wet ground, used by the road surface itself and by the reflections laid over it, so that a puddle
// is dark, smooth and mirroring in the same place. All positions are metres on the map.
export const WET_GLSL=`
 float wh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+1.),f.x),f.y);}
 float wetPool(vec2 p){return smoothstep(.42,.66,wn(p*.23)*.6+wn(p*.71+9.)*.3+wn(p*2.3)*.1);}
 // The same ground with the edge a puddle really has: flat water up to a rim, then a thin film over the stones.
 float wetGround(vec2 p){return smoothstep(.50,.59,wn(p*.23)*.56+wn(p*.71+9.)*.27+wn(p*2.3)*.12+wn(p*6.1+4.)*.05);}
 // Rings from single drops: one drop at a time in each cell, two sizes of cell. Gives the slope of the surface.
 vec2 wetRings(vec2 p,float t){vec2 g=vec2(0.);for(int k=0;k<2;k++){float s=k==0?1.7:2.9;vec2 q=p*s+float(k)*7.3,c=floor(q);float id=wh(c+float(k)*3.1),life=t*(.85+id*.5)+id*9.,n=floor(life),u=life-n;vec2 at=vec2(wh(c+n*1.7),wh(c+n*2.3+5.))*.6+.2,d=q-c-at;float r=length(d)+1e-4,ring=r-u*.52;g+=d/r*sin(ring*46.)*smoothstep(.085,0.,abs(ring))*(1.-u)*(k==0?1.:.7);}return g;}`;
// Which look is on: 1 the rain of this version, 0 the light as it was before. Shared by every shader that asks.
// `pave` is how wet the open paving is, `bead` how many drops sit on paint, and `mask` whether a screen pass will read
// from alpha what kind of ground a pixel is (1 road, .8 paving, .5 a floor under a roof, .3 earth).
export const LOOK={on:{value:1},rain:{value:0},time:{value:0},drift:{value:0},pave:{value:0},bead:{value:0},mask:{value:0},soft:{value:0}};
// A pale roof one metre under a street lamp would burn out to paper. At night the brightest diffuse light is rolled off, so that
// shapes near a lamp keep their edges; anything of ordinary brightness is left as it is.
export const SOFT_GLSL='#include <lights_fragment_end>\n if(artSoft>0.){vec3 q=reflectedLight.directDiffuse;float l=max(q.r,max(q.g,q.b));if(l>.34)reflectedLight.directDiffuse*=mix(1.,(.34+(l-.34)/(1.+(l-.34)*2.6))/l,artSoft);}';
// Light that is added must leave that mark alone.
export const added=(T,o)=>({...o,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
