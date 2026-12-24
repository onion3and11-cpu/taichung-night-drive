import * as T from '../three.module.js';
import {lift,SHORE,SEA} from '../data/west.mjs';
import {HEIGHT,LW,LH,LS,LX,LZ} from '../data/land.mjs';
// The land rises only in the picture. Every standard material moves its points up by the height of the land beneath them,
// so roads, houses, cars and shadows follow the hill while driving, walking and aiming stay on one flat plane.
// The height map is read point by point, exactly as rise() does, so pictures and rules always agree.
const map=new T.DataTexture(HEIGHT,LW,LH,T.RedFormat,T.FloatType);map.needsUpdate=true;map.clone=()=>map;
export const landMap={value:map};
export const LIFT_GLSL=`uniform highp sampler2D landMap;
float landLift(vec2 p){if(p.x>-1720.&&p.x<98.&&p.y>-496.&&p.y<310.)return 0.;
 if(p.x<-4640.&&p.y>-1150.&&p.y<900.)return p.x<${SHORE.toFixed(1)}?${SEA.toFixed(2)}*smoothstep(0.,1.,(${SHORE.toFixed(1)}-p.x)/(6.+104.*(1.-smoothstep(-330.,-250.,p.y)))):0.;
 vec2 u=(p-vec2(${LX.toFixed(1)},${LZ.toFixed(1)}))/${LS.toFixed(1)};if(u.x<0.||u.y<0.||u.x>=${(LW-1).toFixed(1)}||u.y>=${(LH-1).toFixed(1)})return ${SEA.toFixed(2)};
 ivec2 i=ivec2(u);vec2 f=u-vec2(i);
 return mix(mix(texelFetch(landMap,i,0).r,texelFetch(landMap,i+ivec2(1,0),0).r,f.x),mix(texelFetch(landMap,i+ivec2(0,1),0).r,texelFetch(landMap,i+ivec2(1,1),0).r,f.x),f.y);}
`;
let done=false;
export function installLift(){if(done)return;done=true;const C=T.ShaderChunk;for(const k of Object.keys(T.ShaderLib))T.ShaderLib[k].uniforms.landMap=landMap;
 C.common+='\n#ifndef NO_LIFT\n'+LIFT_GLSL+'#endif\n';
 C.project_vertex=C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;','#ifndef NO_LIFT\n float landH=landLift((modelMatrix*mvPosition).xz);\n#endif\n mvPosition = modelViewMatrix * mvPosition;\n#ifndef NO_LIFT\n mvPosition.xyz+=viewMatrix[1].xyz*landH;\n#endif');
 C.worldpos_vertex=C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;','worldPosition = modelMatrix * worldPosition;\n#ifndef NO_LIFT\n worldPosition.y+=landLift(worldPosition.xz);\n#endif');
 if(!C.project_vertex.includes('landH')||!C.worldpos_vertex.includes('landLift'))throw Error('Lift could not be installed');
 // What is drawn higher must also be culled higher.
 const F=T.Frustum.prototype,old=F.intersectsSphere,s=new T.Sphere();F.intersectsSphere=function(q){const c=q.center;if(c.x-q.radius>-1720&&c.x+q.radius<98&&c.z-q.radius>-496&&c.z+q.radius<310||q.radius>4000)return old.call(this,q);s.center.copy(c);s.center.y+=lift(c.x,c.z);s.radius=q.radius*1.12+Math.min(150,q.radius*.35)+1;return old.call(this,s)}}
// The camera is placed on the flat plane first, then carried up with the land, keeping its aim at a point ahead.
const dir=new T.Vector3(),at=new T.Vector3();
export function liftCamera(camera,reach=9){const p=camera.position;if(p.x>-1700&&p.x<80&&p.z>-480&&p.z<300){camera.userData.lift=0;return 0}camera.getWorldDirection(dir);at.copy(p).addScaledVector(dir,reach);const h=lift(p.x,p.z);p.y+=h;at.y+=lift(at.x,at.z);camera.lookAt(at);camera.userData.lift=h;return h}
export {lift};
