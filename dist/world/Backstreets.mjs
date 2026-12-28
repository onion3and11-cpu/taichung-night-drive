import {seeded,intersects} from './layout.mjs';

// The houses behind the shopfronts: close-packed blocks with narrow lanes between them, so no street ends in an empty field.
const FOOT=r=>r.axis==='x'?{x:(r.start+r.end)/2,z:r.fixed,w:r.end-r.start,d:r.width+2*r.sidewalk}:{x:r.fixed,z:(r.start+r.end)/2,w:r.width+2*r.sidewalk,d:r.end-r.start};
export const WALLS=['#d8cdb6','#c3bba8','#cfb79c','#b9a48e','#aeb6ad','#d9d3c4','#bfa793','#9fa9a4','#c8bfae'];
export function fillBlocks({bounds,roads,reserved=[],buildings,add,boxes,seed=77,tall=()=>0,edge=6}){const rng=seeded(seed),cell=48,grid=new Map(),out=[];
 const put=o=>{for(let i=Math.floor((o.x-o.w/2)/cell);i<=Math.floor((o.x+o.w/2)/cell);i++)for(let j=Math.floor((o.z-o.d/2)/cell);j<=Math.floor((o.z+o.d/2)/cell);j++){const k=i+':'+j;(grid.get(k)||grid.set(k,[]).get(k)).push(o)}},free=(o,gap)=>{for(let i=Math.floor((o.x-o.w/2-gap)/cell);i<=Math.floor((o.x+o.w/2+gap)/cell);i++)for(let j=Math.floor((o.z-o.d/2-gap)/cell);j<=Math.floor((o.z+o.d/2+gap)/cell);j++)for(const q of grid.get(i+':'+j)||[])if(intersects(o,q,q.gap??gap))return false;return true};
 for(const r of roads)put({...FOOT(r),gap:1.2});for(const r of reserved)put({...r,gap:r.gap??2});for(const b of buildings)put({x:b.x,z:b.z,w:b.w,d:b.d,gap:1.5});
 const px=13.6,pz=12.8;let n=0;for(let z=bounds.minZ+edge+pz/2;z<bounds.maxZ-edge-pz/2+1;z+=pz)for(let x=bounds.minX+edge+px/2;x<bounds.maxX-edge-px/2+1;x+=px){n++;const a=rng(),b=rng(),c=rng();if(a<.07)continue;
  // Try the full plot first, then smaller houses that still fit the odd corners.
  for(const [w,d]of[[px-1.7,pz-1.7],[px-5,pz-1.7],[px-1.7,pz-5],[px-5.5,pz-5.5]]){let done=false;for(const [ox,oz]of[[0,0],[(px-1.7-w)/2,(pz-1.7-d)/2],[-(px-1.7-w)/2,-(pz-1.7-d)/2]]){const o={x:x+ox,z:z+oz,w,d};if(!free(o,1.5))continue;const extra=tall(x,z),floors=extra&&c<extra?7+Math.floor(b*8):2+Math.floor(b*b*5),v={id:n,back:true,...o,h:.6+floors*3.05,floors,color:WALLS[Math.floor(c*97)%WALLS.length],roof:Math.floor(a*61)%5,tone:Math.floor(b*89)%5};out.push(v);put({...o,gap:1.5});add('backs',v);boxes.push({x:v.x,z:v.z,w:v.w,d:v.d,h:v.h,camera:true,layer:'building'});done=true;break}if(done)break}}
 return out}
const TIN=['#5f8f7b','#93604c','#4f7390','#8f938b','#a9843f'];
export function buildBack(b,v,level){const fine=b.assets.art&&level===0,kind=b.assets.art?'block':'solid';b.box(v.x,v.h/2-.15,v.z,v.w,v.h+.3,v.d,v.color,kind);if(level===2&&v.floors<6)return;
 b.box(v.x,v.h+.34,v.z,v.w+.12,.42,v.d+.12,'#c5bdab','stone');if(level===2)return;
 // Tin rooms on the roof, tanks and a stair head: the usual skyline of an old quarter.
 if(v.roof<2){const w=v.w*(v.roof?.62:.92),d=v.d*(v.roof?.9:.6),x=v.x+(v.roof?-.18:0)*v.w,h=2.5;b.box(x,v.h+.5+h/2,v.z,w,h,d,TIN[v.tone],'metal');b.box(x,v.h+.56+h,v.z,w+.7,.14,d+.7,TIN[(v.tone+3)%5],'metal')}
 else if(v.roof===2)b.box(v.x+v.w*.25,v.h+1.6,v.z-v.d*.22,3,2.5,2.8,v.color,'plaster');
 if(v.roof!==0){const s=v.id%2?1:-1;if(fine&&b.assets.fineModels)b.part('bl:tank:body',v.x+s*v.w*.28,v.h+.4,v.z+v.d*.26,1,1,1,'#ffffff','model',v.id);else b.cylinder(v.x+s*v.w*.28,v.h+1.45,v.z+v.d*.26,1.5,2,1.5,'#b9c4c0','metal')}
 if(level===0&&v.id%3===0){b.cylinder(v.x-v.w*.3,v.h+2.2,v.z-v.d*.3,.06,4,.06,'#aab1a5');b.box(v.x-v.w*.3,v.h+3.4,v.z-v.d*.3,1.9,.04,.04,'#aab1a5')}
 if(fine&&b.assets.fineModels)dress(b,v)}
// What collects on a side wall over forty years: cooling units, drains, a tin hood, the electricity meter. All of it above head height or flat on the wall.
function dress(b,v){for(const k of[v.id%4,(v.id+1)%4]){const yaw=k*Math.PI/2,nx=Math.round(Math.sin(yaw)),nz=Math.round(Math.cos(yaw)),w=nx?v.d:v.w,d=nx?v.w:v.d;if(w<5)continue;const at=(u,o)=>[v.x+u*nz+nx*(d/2+o),v.z-u*nx+nz*(d/2+o)],put=(u,y,o,ww,hh,dd,c,kind='metal')=>{const[x,z]=at(u,o);b.box(x,y,z,ww,hh,dd,c,kind,yaw)},r=n=>{const q=Math.sin(v.id*12.9+k*4.7+n*7.3)*43758.5;return q-Math.floor(q)};
  for(let i=0;i<Math.min(4,v.floors);i++)if(r(i)<.72){const[x,z]=at((r(i+9)-.5)*(w-2.2),.02);b.part('bl:ac:body',x,2.95+i*3.05,z,1,1,1,r(i+4)>.5?'#ffffff':'#efe8d8','model',yaw)}
  const p=w/2-.3-r(20)*.5;put(p,v.h/2+1,.07,.1,v.h-2,.1,['#8e9b90','#a7afa0','#8f8a78'][v.id%3]);put(p-.16,v.h/2+1.3,.05,.06,v.h-2.8,.06,'#6f7a72');
  put(-w/2+.75,1.86,.06,.42,.56,.12,'#9aa59b');put(-w/2+.75,1.92,.125,.24,.2,.02,'#2d3a3c','glass');
  if(r(30)<.6){const u=(r(31)-.5)*(w-4.4);put(u,2.92,.42,2.9,.05,.9,['#5f8f7b','#93604c','#4f7390','#8f938b'][v.id%4]);put(u,2.84,.85,2.9,.14,.04,'#7c857c')}}}
// Windows, frames, stained walls and a few lights left on, all worked out per pixel, so a whole block costs one draw.
export function blockSurface(m,texture,lit){m.onBeforeCompile=s=>{Object.assign(s.uniforms,{artMap:{value:texture},blockLit:lit});
  s.vertexShader='varying vec3 vArtP;varying vec3 vArtN;varying vec2 vHouse;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 aw=vec4(transformed,1.);vec3 an=objectNormal;vHouse=vec2(0.);
   #ifdef USE_INSTANCING
    aw=instanceMatrix*aw;mat3 aIm=mat3(instanceMatrix);an/=vec3(dot(aIm[0],aIm[0]),dot(aIm[1],aIm[1]),dot(aIm[2],aIm[2]));an=aIm*an;
    vHouse=vec2(dot(instanceMatrix[3].xz,vec2(.37,.71)),length(aIm[1]));
   #endif
   vArtP=(modelMatrix*aw).xyz;vArtN=normalize(mat3(modelMatrix)*an);`);
  s.fragmentShader='varying vec3 vArtP;varying vec3 vArtN;varying vec2 vHouse;uniform sampler2D artMap;uniform float blockLit;float bGlow;vec3 bLamp;float bGlass;\nfloat bh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n'+s.fragmentShader.replace('#include <map_fragment>',`
   bGlow=0.;bGlass=0.;bLamp=vec3(0.);vec3 aN=abs(vArtN);bool up=aN.y>.6;vec2 wall=up?vArtP.xz:aN.x>aN.z?vArtP.zy:vArtP.xy;float close=1.-smoothstep(60.,110.,length(vViewPosition));vec4 aT=close>.01?mix(vec4(.93),texture2D(artMap,wall*.42),close):vec4(.93);float macro=texture2D(artMap,wall*.045+vHouse.x).g;
   diffuseColor.rgb*=aT.rgb*mix(.86,1.08,macro);
   if(!up){float h=vArtP.y;float run=close>.01?texture2D(artMap,vec2(wall.x*.23+vHouse.x,h*.02)).a*close:0.;diffuseColor.rgb*=mix(1.,.72,smoothstep(.5,.95,run)*.8)*mix(.7,1.,smoothstep(-.1,2.2,h));
    float W=2.7,H=3.05;vec2 c=vec2(wall.x+vHouse.x*3.,h-.75);vec2 id=floor(c/vec2(W,H)),f=fract(c/vec2(W,H));float r=bh(id+floor(vHouse.x*9.)),kind=bh(id.yy+floor(vHouse.x*5.)+7.);
    vec2 fw=fwidth(c)/vec2(W,H);float far=smoothstep(.35,1.1,max(fw.x,fw.y));float x0=.20,x1=.80,y0=.26,y1=.74;if(r>.86){x0=.38;x1=.62;y0=.44;}
    float edge=max(max(x0-f.x,f.x-x1),max(y0-f.y,f.y-y1));float win=1.-smoothstep(0.,max(fw.x,fw.y)+.004,edge),frame=(1.-smoothstep(.0,max(fw.x,fw.y)+.004,edge-.028))-win;float bars=step(.5,fract((f.x-x0)*(kind>.55?26.:4.)))*.0;
    float mull=smoothstep(.022+fw.x,.0,abs(f.x-(x0+x1)*.5))+smoothstep(.018+fw.y,.0,abs(f.y-(y1-.13)));float slab=smoothstep(.05,.0,abs(f.y-.005));
    if(h>vHouse.y-.9)win=frame=0.;
    if(id.y<0.||h<3.2&&id.y<1.){float d=step(.56,bh(vec2(id.x,3.)+floor(vHouse.x*9.)));win=0.;frame=0.;float sh=step(.12,f.x)*step(f.x,.88)*step(h,2.7)*d;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.38,.36)*(.8+.2*step(.5,fract(h*6.))),sh*.85);}
    diffuseColor.rgb*=1.-slab*.22;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.71,.64),clamp(frame,0.,1.)*.8);
    vec3 glass=mix(vec3(.055,.085,.10),vec3(.10,.13,.14),bh(id+3.));float on=step(.70,bh(id*1.7+floor(vHouse.x*13.)));vec3 lampc=mix(vec3(1.,.72,.38),vec3(.82,.93,1.),step(.78,bh(id+9.)));float blind=mix(1.,.55,step(.5,fract(f.y*22.))*step(.5,bh(id+5.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(glass,vec3(.62,.60,.54),clamp(mull,0.,1.)),win);bGlass=win*(1.-clamp(mull,0.,1.));bGlow=bGlass*on*blind*mix(.55,1.,bh(id+1.))*(1.-far*.3);bLamp=lampc;}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.16,bGlass);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=bLamp*bGlow*blockLit;')};
 m.customProgramCacheKey=()=>'block7';return m}
