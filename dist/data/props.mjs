// Street furniture: size, and the speed (m/s) at which a vehicle sends it flying. Without `light` it stands firm.
export const PROP={tree:{w:.4,d:.4,h:4.5},scooter:{w:.65,d:1.8,h:1.15,light:2.2},utility:{w:.9,d:.6,h:1.25,light:9},planter:{w:1.9,d:.95,h:.95},bin:{w:.62,d:.62,h:1.1,light:1.2},hydrant:{w:.42,d:.42,h:.95,light:2.5},bollard:{w:.24,d:.24,h:.9,light:1.6},cone:{w:.36,d:.36,h:.75,light:.6},guardrail:{w:2.6,d:.24,h:.95,light:7},busstop:{w:2.65,d:.5,h:3.4,light:7,off:.93},lamp:{w:.22,d:.22,h:8,light:10}};
// The solid block of one piece; `yaw` turns width and depth. off: the bench of a bus stop stands beside its pole, and both are one piece.
export function propBox(p){const q=PROP[p.kind];if(!q)return null;const c=Math.abs(Math.cos(p.yaw||0)),s=Math.abs(Math.sin(p.yaw||0)),side=s>c;const o=q.off||0,b={x:p.x+Math.cos(p.yaw||0)*o,z:p.z-Math.sin(p.yaw||0)*o,w:side?q.d:q.w,d:side?q.w:q.d,h:q.h,camera:false,layer:'prop'};if(q.off)b.sight=false;if(q.h<1.7)b.sight=q.h>1.2?undefined:false;if(b.sight===undefined)delete b.sight;if(q.light){b.light=q.light;b.prop=p}p.box=b;return b}
// Bushes give way to a car and rocks do not; both stop someone on foot.
export function wildBox({x,z,kind,s}){return kind==='rock'?[{x,z,w:1.35*s,d:1.05*s,h:.5*s,camera:false,sight:false,layer:'prop',...(s<.95?{light:3.5}:{})}]:[{x,z,w:1.45*s,d:1.35*s,h:.9*s,camera:false,sight:false,layer:'prop',light:1.5}]}
// A scooter of the row along the pavement: the same machine whether it is drawn as scenery or ridden away.
const PAINT=['#e8e4d8','#b8523a','#3f6b5c','#d9a441','#51626e','#22282b','#8fb3a8'];
export function scooterLook(p){const pick=Math.floor(Math.abs(Math.sin(p.x*5.1+p.z*2.3))*7);return{model:(pick*3+Math.round(p.x))%7===0?'racer':'scooter',color:PAINT[pick]}}
