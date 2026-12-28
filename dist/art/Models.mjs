import * as T from '../three.module.js';
import {HEAD,DATA} from './modelData.mjs';
import {bytes,open} from './Unpack.mjs';
import {camoMaterial} from './WarKit.mjs';
import {LOOK,SOFT_GLSL} from './Rain.mjs';
// Models made in Blender (see blender/). Colour already holds the baked contact shading.
let raw=null;
function geometry(h,leaf=false){raw||=bytes(DATA);const m=open(raw,h),g=new T.BufferGeometry(),f=new Uint8Array(h.n*2);for(let i=0;i<h.n;i++){f[i*2]=m.extra[0][i];f[i*2+1]=m.extra[1][i]}
 g.setAttribute('position',new T.BufferAttribute(m.pos,3));g.setAttribute('normal',new T.BufferAttribute(m.nor,3));g.setAttribute('color',new T.BufferAttribute(m.col,3));g.setAttribute('finish',new T.BufferAttribute(f,2,true));
 if(leaf){const c=m.col,u=new Float32Array(h.n*2);for(let i=0;i<h.n;i++){u[i*2]=c[i*3];u[i*2+1]=c[i*3+1];c[i*3]=c[i*3+1]=c[i*3+2]}g.setAttribute('uv',new T.BufferAttribute(u,2))}
 g.setIndex(new T.BufferAttribute(m.index,1));g.computeBoundingSphere();g.computeBoundingBox();return g}
export const MODEL_KEYS=Object.keys(HEAD);
// Built on first use, so a page that never shows a model never pays for it.
export function addModels(assets){for(const k of MODEL_KEYS){let made=null;Object.defineProperty(assets.geometries,'bl:'+k,{enumerable:false,configurable:true,get:()=>made||=geometry(HEAD[k],k.endsWith(':leaf'))})}}
// Leaf cards: bright rims when the sun is behind the crown, a slow sway, and shade that deepens toward the middle.
export function leafMaterial(color,map,wind){const m=new T.MeshStandardMaterial({color,map,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:.72,envMapIntensity:.7});
 m.onBeforeCompile=s=>{s.uniforms.wind=wind;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=0.;\n #ifdef USE_INSTANCING\n ph=instanceMatrix[3].x*.7+instanceMatrix[3].z;\n #endif\n transformed.xz+=vec2(sin(wind*1.3+ph+position.y*1.7+position.x),cos(wind+ph+position.x*1.6))*.010*max(0.,position.y-.5);');
  s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n {float near=length(vViewPosition);if(near<2.8&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=smoothstep(.7,2.8,near))discard;}');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
    {vec3 Ld=directionalLights[0].direction,V=normalize(vViewPosition);float th=pow(clamp(dot(V,-Ld),0.,1.),3.)*1.3+.22*clamp(-dot(normal,Ld)+.35,0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.15,1.2,.55)*directionalLights[0].color*th*.32*vColor.r;}
   #endif`)};m.customProgramCacheKey=()=>'model-leaf';return m}
// Drops standing on wet paint. They belong to the car, not to the world, so they ride along with it.
export function beads(m){m.onBeforeCompile=s=>{s.uniforms.bead=LOOK.bead;s.vertexShader='varying vec3 vBead;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBead=position;\n #ifdef USE_INSTANCING\n vBead*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n #endif');
 s.fragmentShader='uniform float bead;varying vec3 vBead;\nfloat bh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}\nfloat drops(vec3 p){vec3 c=floor(p),d=fract(p)-.5-(vec3(bh(c),bh(c+3.1),bh(c+6.7))-.5)*.5;float r=.13+.17*bh(c+9.3);return sqrt(max(0.,1.-dot(d,d)/(r*r)))*r*step(.35,bh(c+1.9));}\n'+s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
  #ifdef USE_CLEARCOAT
  if(bead>.02){float k=bead*(1.-smoothstep(5.,13.,length(vViewPosition)));if(k>0.){float h=drops(vBead*21.)*.040;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,clearcoatNormal),r2=cross(clearcoatNormal,sx);float det=dot(sx,r1)*faceDirection;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*k;clearcoatNormal=normalize(abs(det)*clearcoatNormal-g);}}
  #endif`)};m.customProgramCacheKey=()=>'beads';return m}
export function modelMaterial(kind,color){if(kind==='model:camo')return camoMaterial(color);if(kind==='model:paint')return beads(new T.MeshPhysicalMaterial({color,vertexColors:true,roughness:.4,metalness:.35,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.15}));
 const m=new T.MeshStandardMaterial({color,vertexColors:true,roughness:1,metalness:0});
 m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 finish;varying vec2 vFinish;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFinish=finish;');s.uniforms.artSoft=LOOK.soft;s.fragmentShader='varying vec2 vFinish;uniform float artSoft;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(1.-vFinish.x*.92,.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vFinish.y;').replace('#include <lights_fragment_end>',SOFT_GLSL)};
 m.customProgramCacheKey=()=>'model2';return m}
