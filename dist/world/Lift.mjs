import * as T from '../three.module.js';
import {lift,HILL,SHORE,SEA} from '../data/west.mjs';
// The land rises only in the picture. Every standard material moves its points up by the height of the land beneath them,
// so roads, houses, cars and shadows follow the hill while driving, walking and aiming stay on one flat plane.
export const LIFT_GLSL=`float landLift(vec2 p){if(p.x>-2140.)return 0.;float w=26.*sin(p.y*.0061+.6)+14.*sin(p.y*.0173),a=1.-smoothstep(-2720.,-2200.,p.x+w),b=smoothstep(-3960.,-3420.,p.x+.8*w),top=a*b;
 float h=${HILL.toFixed(1)}*top*(1.-.72*smoothstep(400.,760.,p.y))+top*smoothstep(-420.,-250.,p.y)*(3.4*sin(p.x*.013)*sin(p.y*.011+1.)+1.2*sin(p.x*.031+p.y*.027));
 if(p.x<${SHORE.toFixed(1)})h+=${SEA.toFixed(2)}*smoothstep(0.,1.,(${SHORE.toFixed(1)}-p.x)/(6.+104.*(1.-smoothstep(-330.,-250.,p.y))));return h;}
`;
let done=false;
export function installLift(){if(done)return;done=true;const C=T.ShaderChunk;
 C.common+='\n#ifndef NO_LIFT\n'+LIFT_GLSL+'#endif\n';
 C.project_vertex=C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;','#ifndef NO_LIFT\n float landH=landLift((modelMatrix*mvPosition).xz);\n#endif\n mvPosition = modelViewMatrix * mvPosition;\n#ifndef NO_LIFT\n mvPosition.xyz+=viewMatrix[1].xyz*landH;\n#endif');
 C.worldpos_vertex=C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;','worldPosition = modelMatrix * worldPosition;\n#ifndef NO_LIFT\n worldPosition.y+=landLift(worldPosition.xz);\n#endif');
 if(!C.project_vertex.includes('landH')||!C.worldpos_vertex.includes('landLift'))throw Error('Lift could not be installed');
 // What is drawn higher must also be culled higher.
 const F=T.Frustum.prototype,old=F.intersectsSphere,s=new T.Sphere();F.intersectsSphere=function(q){const c=q.center;if(c.x-q.radius>-2140)return old.call(this,q);s.center.copy(c);const h=lift(c.x,c.z);s.center.y+=h;s.radius=q.radius+Math.min(HILL,q.radius*.2)+1;return old.call(this,s)}}
// The camera is placed on the flat plane first, then carried up with the land, keeping its aim at a point ahead.
const dir=new T.Vector3(),at=new T.Vector3();
export function liftCamera(camera,reach=9){const p=camera.position;if(p.x>-2100){camera.userData.lift=0;return 0}camera.getWorldDirection(dir);at.copy(p).addScaledVector(dir,reach);const h=lift(p.x,p.z);p.y+=h;at.y+=lift(at.x,at.z);camera.lookAt(at);camera.userData.lift=h;return h}
export {lift};
