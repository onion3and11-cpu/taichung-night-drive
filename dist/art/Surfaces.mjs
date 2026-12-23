import * as T from '../three.module.js';
import {artTexture,leafTexture,interiorTexture,sprayTexture,SCALE} from './Textures.mjs';
import {addArtGeometry} from './Shapes.mjs';
// Box instances are stretched to any size, so surfaces sample in metres from world position.
export function worldSurface(m,texture,{scale=1,bump=.006,grime=1,road=false,gloss=1}={}){
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{artMap:{value:texture},artWet:m.userData.wet||(m.userData.wet={value:0})});
  s.vertexShader='varying vec3 vArtP;varying vec3 vArtN;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 aw=vec4(transformed,1.);vec3 an=objectNormal;
   #ifdef USE_INSTANCING
    aw=instanceMatrix*aw;mat3 aIm=mat3(instanceMatrix);an/=vec3(dot(aIm[0],aIm[0]),dot(aIm[1],aIm[1]),dot(aIm[2],aIm[2]));an=aIm*an;
   #endif
   vArtP=(modelMatrix*aw).xyz;vArtN=normalize(mat3(modelMatrix)*an);`);
  s.fragmentShader='varying vec3 vArtP;varying vec3 vArtN;uniform sampler2D artMap;uniform float artWet;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 aN=abs(vArtN);vec2 aUv=(aN.y>.6?vArtP.xz:aN.x>aN.z?vArtP.zy:vArtP.xy)*${scale.toFixed(4)};vec4 aT=texture2D(artMap,aUv);
   float macro=texture2D(artMap,aUv*.071+.37).g;diffuseColor.rgb*=aT.rgb*mix(.93,1.07,macro);
   ${grime?`if(aN.y<.5){float h=vArtP.y;diffuseColor.rgb*=mix(.74,1.,smoothstep(-.1,1.5,h+macro*.5));float run=texture2D(artMap,vec2((vArtP.x+vArtP.z)*.21,h*.012)).a;diffuseColor.rgb*=mix(1.,.86,smoothstep(.55,.95,run)*.7);}`:''}
   ${road?`float lane=texture2D(artMap,vArtP.xz*.013).g;diffuseColor.rgb*=mix(.93,1.05,smoothstep(.7,.95,lane));float puddle=smoothstep(.72,.80,texture2D(artMap,vArtP.xz*.021+.13).g);`:''}`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness*mix(${(gloss*1.06).toFixed(2)},${(gloss*.84).toFixed(2)},aT.a);${road?'roughnessFactor=mix(roughnessFactor,mix(.34,.05,puddle),artWet);diffuseColor.rgb*=mix(1.,.62,artWet);':''}`)
   .replace('#include <normal_fragment_maps>',`
   {vec2 dx=dFdx(aUv),dy=dFdy(aUv);float H=texture2D(artMap,aUv).a,fade=1.-smoothstep(14.,46.,length(vViewPosition));float bx=(texture2D(artMap,aUv+dx).a-H)*${bump.toFixed(4)}*fade,by=(texture2D(artMap,aUv+dy).a-H)*${bump.toFixed(4)}*fade;
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;vec3 g=sign(det)*(bx*r1+by*r2);normal=normalize(abs(det)*normal-g${road?'*(1.-artWet*.8)':''});}`)};
 m.customProgramCacheKey=()=>['art',scale,bump,grime,road,gloss].join();return m}
import {gearMaterial} from './Gear.mjs';
import {blockSurface} from '../world/Backstreets.mjs';
import {addModels,modelMaterial,leafMaterial} from './Models.mjs';
export function installArt(assets){if(assets.art)return;const maps=Object.fromEntries(Object.keys(SCALE).map(k=>[k,artTexture(k)])),leaf=leafTexture(),interior=interiorTexture(),wind={value:0},old=assets.material.bind(assets);assets.art={maps,leaf,interior,wind,lit:{value:.9}};addArtGeometry(assets);addModels(assets);
 const spec={solid:['plaster',.62,.0015,.86],tile:['tile',SCALE.tile,.004,.5],brick:['brick',SCALE.brick,.012,.9],plaster:['plaster',SCALE.plaster,.004,.92],stone:['stone',SCALE.stone,.005,.78],metal:['metal',SCALE.metal,.016,.6]};
 assets.material=(color,kind='solid')=>{const id=color+kind;if(assets.materials.has(id))return assets.materials.get(id);let m;
  if(spec[kind]){const[tex,scale,bump,rough]=spec[kind];m=worldSurface(new T.MeshStandardMaterial({color,roughness:rough,metalness:kind==='metal'?.25:0}),maps[tex],{scale,bump})}
  else if(kind==='block')m=blockSurface(new T.MeshStandardMaterial({color,roughness:.92}),maps.plaster,assets.art.lit);
  else if(kind==='gear')m=gearMaterial();
  else if(kind==='model'||kind==='model:paint')m=modelMaterial(kind,color);
  else if(kind==='model:leaf')m=leafMaterial(color,assets.art.spray||=sprayTexture(),wind);
  else if(kind==='glass')m=new T.MeshStandardMaterial({color,roughness:.09,metalness:.62,envMapIntensity:1.35});
  else if(kind==='paint')m=new T.MeshPhysicalMaterial({color,roughness:.42,metalness:.35,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.15});
  else if(kind==='tint')m=new T.MeshStandardMaterial({color:'#2a383f',roughness:.06,metalness:.5,envMapIntensity:1.1,transparent:true,opacity:.44,depthWrite:false});
  else if(kind==='chrome')m=new T.MeshStandardMaterial({color,roughness:.22,metalness:.95});
  else if(kind==='skin'||kind==='cloth')m=new T.MeshStandardMaterial({color,roughness:kind==='skin'?.62:.92,metalness:0});
  else if(kind==='leaf'){m=new T.MeshStandardMaterial({color,map:leaf,alphaTest:.45,side:T.DoubleSide,roughness:.8});m.onBeforeCompile=s=>{s.uniforms.wind=wind;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=0.;\n #ifdef USE_INSTANCING\n ph=instanceMatrix[3].x*.7+instanceMatrix[3].z;\n #endif\n transformed.xz+=vec2(sin(wind*1.3+ph+position.y*3.),cos(wind+ph+position.x*3.))*.022*(.5+position.y);');s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n {float near=length(vViewPosition);if(near<2.8&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=smoothstep(.7,2.8,near))discard;}');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')}}
  else if(kind==='interior'){m=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});m.userData.interior=true;m.onBeforeCompile=s=>{s.uniforms.room={value:interior};s.uniforms.power=assets.art.shop;s.vertexShader='varying vec3 vArtP;varying vec3 vArtN;varying float vSeed;varying float vLand;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vec4 aw=vec4(transformed,1.);vSeed=0.;vec3 an=normal;\n #ifdef USE_INSTANCING\n aw=instanceMatrix*aw;an=mat3(instanceMatrix)*an;vSeed=floor(fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*437.)*4.);\n #endif\n vArtP=(modelMatrix*aw).xyz;vLand=landLift(vArtP.xz);vArtN=normalize(an);');s.fragmentShader='varying vec3 vArtP;varying vec3 vArtN;varying float vSeed;varying float vLand;uniform sampler2D room;uniform float power;\n'+s.fragmentShader.replace('#include <map_fragment>','vec3 q=normalize(vArtP+vec3(0.,vLand,0.)-cameraPosition);bool side=abs(vArtN.x)>abs(vArtN.z);float across=side?vArtP.z:vArtP.x,slip=side?q.z/max(.2,abs(q.x)):q.x/max(.2,abs(q.z));vec2 ru=vec2((across+clamp(slip,-1.5,1.5)*1.1)/11.+vSeed*.25,clamp((vArtP.y-.1+q.y*.9)/3.,.02,.98));diffuseColor.rgb=texture2D(room,ru).rgb*power;')}}
  else return old(color,kind);
  assets.materials.set(id,m);return m};
 assets.art.shop={value:1};worldSurface(assets.roadMaterial,maps.asphalt,{scale:SCALE.asphalt,bump:.006,grime:0,road:true});assets.roadMaterial.normalMap=null;assets.roadMaterial.roughnessMap=null;assets.roadMaterial.metalness=0;
 assets.art.dispose=()=>{for(const t of [...Object.values(maps),leaf,interior,...(assets.art.spray?[assets.art.spray]:[])])t.dispose()}}
