import * as T from '../three.module.js';
import {HEIGHT,COVER,WET,LW,LH,LS,LX,LZ,SEA,rise} from '../data/land.mjs';
import {ROUTES,LINES} from '../data/routes.mjs';
import {LANES} from '../data/sights.mjs';
import {LIFT_GLSL,landMap} from './Lift.mjs';
import {worldSurface} from '../art/Surfaces.mjs';
// The ground of the whole island: five square rings of growing coarseness that travel with the player and read the height map.
export const WAVE={value:0};
const HALF=32,LEVELS=6,BASE=12;
//             sea        plain      woods      high woods alpine     summit     beach      town       tea        palms      ponds      cliff      gravel
const COLOR=['#2f3b3a','#6f7c42','#3f5a34','#36503a','#626b3c','#8b8a82','#b8a887','#878a7e','#56803f','#4f6b3a','#5c6f6a','#77766c','#8f8b80'],FIELD=[0,1,0,0,0,0,0,0,.0,.0,.25,0,0],GRASS=[0,1,1,1,1,.25,0,0,1,1,.4,.2,.1];
export const paintLand=(()=>{let made=null;return()=>{if(made)return made;const N=LW*LH,tint=new Uint8Array(N*4),kind=new Uint8Array(N*4),c=COLOR.map(h=>new T.Color(h).convertLinearToSRGB()).map(q=>[q.r*255,q.g*255,q.b*255]);
 for(let k=0;k<N;k++){const t=COVER[k],h=(k*7919%101)/101-.5,q=c[t],g=1+h*.10;tint[k*4]=q[0]*g;tint[k*4+1]=q[1]*g;tint[k*4+2]=q[2]*g;kind[k*4]=FIELD[t]*255;kind[k*4+1]=GRASS[t]*255;kind[k*4+2]=t?WET[k]*17:0;kind[k*4+3]=t===8?255:t===2||t===3?90:0}
 // Next to asphalt the ground sinks a little, so that it can never show through the road.
 const mark=(P,half)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/12);for(let s=0;s<=n;s++){const u=(a.x+(b.x-a.x)*s/n-LX)/LS,v=(a.z+(b.z-a.z)*s/n-LZ)/LS,r=half/LS+.75;for(let j=Math.max(0,Math.ceil(v-r));j<=Math.min(LH-1,v+r);j++)for(let i2=Math.max(0,Math.ceil(u-r));i2<=Math.min(LW-1,u+r);i2++)tint[(j*LW+i2)*4+3]=255}}};
 for(const r of ROUTES)mark(r.points,r.width/2);for(const r of LANES)mark(r.points,r.width/2);
 const tex=(d,srgb)=>{const t=new T.DataTexture(d,LW,LH,T.RGBAFormat);if(srgb)t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t};return made={tint:tex(tint,true),kind:tex(kind),raw:tint}}})();
function patch(){const p=[],ix=[],n=HALF*2+1;for(let j=0;j<n;j++)for(let i=0;i<n;i++)p.push(i-HALF,0,j-HALF);const add=(i,j)=>{const a=j*n+i;(i+j)%2?ix.push(a,a+n,a+1,a+1,a+n,a+n+1):ix.push(a,a+n,a+n+1,a,a+n+1,a+1)};for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++)add(i,j);
 const whole=new T.BufferGeometry(),nor=new Float32Array(p.length);for(let i=1;i<nor.length;i+=3)nor[i]=1;const P=new T.Float32BufferAttribute(p,3),N=new T.BufferAttribute(nor,3),U=new T.BufferAttribute(new Float32Array(p.length/3*2),2);whole.setAttribute('position',P);whole.setAttribute('normal',N);whole.setAttribute('uv',U);whole.setIndex(ix);
 // Coarser rings leave out the middle, except for the cells a moving inner ring can uncover.
 const ring=new T.BufferGeometry(),ir=[];for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=Math.max(Math.abs(i+.5-HALF),Math.abs(j+.5-HALF));if(a>HALF/2-1.2){const b=j*n+i;(i+j)%2?ir.push(b,b+n,b+1,b+1,b+n,b+n+1):ir.push(b,b+n,b+n+1,b,b+n+1,b+1)}}ring.setAttribute('position',P);ring.setAttribute('normal',N);ring.setAttribute('uv',U);ring.setIndex(ir);return{whole,ring}}
const GLSL_COMMON=`uniform sampler2D landTint,landKind;vec2 landUV(vec2 p){return (p-vec2(${(LX-LS/2).toFixed(1)},${(LZ-LS/2).toFixed(1)}))/vec2(${(LW*LS).toFixed(1)},${(LH*LS).toFixed(1)});}\n`;
export class Terrain{
 constructor(assets,group){this.group=new T.Group();this.group.name='Terrain';group.add(this.group);const paint=paintLand(),g=patch();this.levels=[];
  const share={landTint:{value:paint.tint},landKind:{value:paint.kind},landMap,wave:WAVE};
  for(let l=0;l<LEVELS;l++){const m=new T.MeshStandardMaterial({roughness:.96,metalness:0}),at={value:new T.Vector4(0,0,BASE*2**l,0)},hole={value:new T.Vector3(0,0,0)};if(assets.art)worldSurface(m,assets.art.maps.plaster,{scale:.062,bump:.05,grime:0});const old=m.onBeforeCompile;m.defines={...m.defines,NO_LIFT:''};
   m.onBeforeCompile=s=>{old?.call(m,s);Object.assign(s.uniforms,share,{ring:at,hole});
    s.vertexShader='uniform vec4 ring;varying vec3 vLand;\n'+GLSL_COMMON+LIFT_GLSL+`
    float landRest(vec2 p){float h=landLift(p);return h-.15-3.2*smoothstep(-.7,-1.55,h);}\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`
     vec2 wp=ring.xy+position.xz*ring.z;float e=ring.z;float wh=landRest(wp);
     {vec2 o=mod(position.xz,2.);if(abs(position.x)>31.5&&o.y>.5)wh=.5*(landRest(wp-vec2(0.,e))+landRest(wp+vec2(0.,e)));else if(abs(position.z)>31.5&&o.x>.5)wh=.5*(landRest(wp-vec2(e,0.))+landRest(wp+vec2(e,0.)));}
     float ne=max(e,12.);vec3 objectNormal=normalize(vec3(landLift(wp-vec2(ne,0.))-landLift(wp+vec2(ne,0.)),2.*ne,landLift(wp-vec2(0.,ne))-landLift(wp+vec2(0.,ne))));
     #ifdef USE_TANGENT
     vec3 objectTangent=vec3(1.,0.,0.);
     #endif`).replace('#include <begin_vertex>',`vec3 transformed=vec3(wp.x,wh-.26*texture2D(landTint,landUV(wp)).a,wp.y);vLand=vec3(wp.x,wh,wp.y);`);
    s.fragmentShader='uniform vec3 hole;uniform float wave;varying vec3 vLand;float landWater=0.;\n'+GLSL_COMMON+'float gh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(hole.z>0.&&max(abs(vLand.x-hole.x),abs(vLand.z-hole.y))<hole.z)discard;')
     .replace('#include <color_fragment>',`#include <color_fragment>
     {vec2 g=vLand.xz,lu=landUV(g+3.*vec2(sin(g.y*.21),sin(g.x*.17)));vec4 kd=texture2D(landKind,lu);vec3 skin=diffuseColor.rgb,tn=texture2D(landTint,lu).rgb*skin;float D=length(vViewPosition),near=1.-smoothstep(30.,130.,D);
      #ifdef HAS_ART
      float a=texture2D(artMap,g*.017).g,b=texture2D(artMap,g*.11+.3).a,c=texture2D(artMap,g*.9).a,big=texture2D(artMap,g*.0031+.6).g;
      #else
      float a=.5,b=.5,c=.5,big=.5;
      #endif
      vec3 grass=tn*mix(.68,1.26,smoothstep(.35,.75,a))*mix(.8,1.16,b);grass=mix(grass,grass*vec3(1.32,1.12,.62),smoothstep(.55,.85,big)*.8*(1.-kd.a*2.));grass*=mix(1.,.72+.5*c,near);
      vec3 col=mix(tn*mix(.86,1.12,b),grass,kd.g);float steep=1.-normalize(vArtN).y;col=mix(col,vec3(.33,.31,.27)*mix(.6,1.25,a)*mix(.8,1.2,b),smoothstep(.27,.46,steep)*(1.-.5*kd.g*(1.-smoothstep(.4,.6,steep))));
      float snow=smoothstep(268.,312.,vLand.y+a*46.-b*14.)*(1.-smoothstep(.45,.8,steep));col=mix(col,vec3(.62,.66,.70)*mix(.85,1.1,b),snow*.92);
      vec2 plot=vec2(84.,58.),id=floor(g/plot),f=fract(g/plot);float r=gh(id),row=.5+.5*sin((r>.5?g.x:g.y)*4.2);float keep=smoothstep(.0,.03,f.x)*smoothstep(1.,.97,f.x)*smoothstep(.0,.04,f.y)*smoothstep(1.,.96,f.y);
      vec3 mud=vec3(.16,.15,.10)*mix(.8,1.15,b),rice=vec3(.13,.22,.045)*mix(.75,1.3,c),gold=vec3(.33,.27,.09)*mix(.85,1.15,c),crop=r<.45?mix(mud,rice,.45+.5*row):r<.62?gold:r<.80?mix(vec3(.05,.09,.09),rice,.25+.35*row):mix(mud,rice*.8,.6);float fr=smoothstep(60.,190.,D);crop=mix(crop,r<.45?mix(mud,rice,.72):r<.62?gold:r<.8?vec3(.07,.12,.08):mix(mud,rice,.5),fr);
      col=mix(col,crop,kd.r*keep*step(1.2,mod(id.x*3.+id.y*5.,7.)));
      float terrace=.5+.5*sin(vLand.y*2.6);col=mix(col,mix(vec3(.10,.21,.05),vec3(.20,.17,.09),smoothstep(.75,.95,terrace)*(1.-fr)),step(.7,kd.a)*.85);
      float pond=smoothstep(.2,.3,kd.r)*step(kd.r,.5)*keep;landWater=max(smoothstep(.40,.52,kd.b),pond*.9);diffuseColor.rgb=mix(col,vec3(.028,.062,.062),landWater);}`)
     .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n if(landWater>.01){vec2 p=vLand.xz;vec2 w=vec2(sin(p.x*.9+wave*1.3+sin(p.y*.4)),cos(p.y*.8-wave*1.1+sin(p.x*.3)))*.035/(1.+length(vViewPosition)*.02);normal=normalize(mix(normal,normalize((viewMatrix*vec4(w.x,1.,w.y,0.)).xyz),landWater));}')
     .replace('float roughnessFactor = roughness;','float roughnessFactor=mix(roughness,.10,landWater);')
     .replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=mix(.3,1.,landWater);')};
   if(assets.art)m.defines.HAS_ART='';m.customProgramCacheKey=()=>'terrain1';const mesh=new T.Mesh(l?g.ring:g.whole,m);mesh.frustumCulled=false;mesh.receiveShadow=l<2;mesh.renderOrder=-1;mesh.userData.land=true;this.group.add(mesh);this.levels.push({mesh,at:at.value,hole:hole.value})}
  this.sea=sea(this.group,share)}
 update(p,far=6000){let last=null;this.levels.forEach((L,l)=>{const c=BASE*2**l,s=c*2,x=Math.round(p.x/s)*s,z=Math.round(p.z/s)*s;L.at.set(x,z,c,0);if(last)L.hole.set(last.x,last.z,last.r);last={x,z,r:c*HALF};L.mesh.visible=l<2||c*HALF*.5<far});this.sea.position.set(Math.round(p.x/64)*64,SEA,Math.round(p.z/64)*64)}
}
function sea(group,share){const mat=new T.MeshStandardMaterial({color:'#12323a',roughness:.14,metalness:.25,envMapIntensity:.85,transparent:true,opacity:.97});mat.defines={NO_LIFT:''};
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,share);s.vertexShader='varying vec3 vSea;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vSea=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='uniform float wave;varying vec3 vSea;\nfloat foam=0.,shallow=0.;\n'+LIFT_GLSL+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
  {vec2 g=vec2(0.),p=vSea.xz;float k=.16,a=.052,D=length(vViewPosition),fade=1./(1.+D*.022),crest=0.;for(int i=0;i<8;i++){float an=float(i)*1.37+2.6;vec2 u=vec2(cos(an),sin(an));float ph=dot(p,u)*k+wave*(1.1+.42*float(i))+sin(dot(p.yx,u)*k*.4+float(i))*1.5;g+=u*cos(ph)*a*(float(i)<4.?1.:fade*2.);crest+=sin(ph)*a;k*=1.62;a*=.84;}normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*mix(1.,.10,smoothstep(40.,420.,D)));
   float h=D<900.?landLift(p):-1.6,quay=step(p.x,-4640.)*step(-1150.,p.y)*step(p.y,900.)*step(-250.,p.y);shallow=smoothstep(-1.58,-.75,h)*(1.-quay);float line=sin(h*17.+wave*.7+sin(p.y*.05+p.x*.04)*1.4+sin(p.y*.13)*.6);foam=shallow*smoothstep(.62,.97,line)*.75+smoothstep(.20,.34,crest)*.28*fade;}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.04,.26,.27),shallow*.75),vec3(.62,.68,.68),foam);diffuseColor.a=mix(diffuseColor.a,.55,smoothstep(.55,1.,shallow));').replace('float roughnessFactor = roughness;','float roughnessFactor=mix(roughness,.7,foam);')};mat.customProgramCacheKey=()=>'sea3';
 const m=new T.Mesh(new T.PlaneGeometry(26000,26000,1,1).rotateX(-Math.PI/2),mat);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=1;m.userData.ownedGeometry=m.userData.ownedMaterial=true;group.add(m);return m}
