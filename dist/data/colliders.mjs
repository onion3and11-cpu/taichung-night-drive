// Solid parts of the big models. Outlines come from the triangles themselves (footprints.mjs), so what is seen is what stops you.
import {FOOT} from './footprints.mjs';
const posts=(xs,w=1.1,h=9,z=0)=>xs.map(x=>[x,z,w,w,h]);
// Written by hand only where no outline was worked out.
export const SOLID={balloon:[[0,0,2.4,2.4,3]],skylantern:[],gate_blue:posts([-13,-7.8,-2.6,2.6,7.8,13])};
const partsOf=m=>FOOT['tw:'+m]?.s||FOOT['bl:'+m]?.s||SOLID[m]||[];
// One rectangle at any angle. Off the axes it becomes a row of small squares that follow the slant.
export function turned(cx,cz,w,d,yaw,out=[]){const q=yaw/(Math.PI/2),r=Math.round(q);if(Math.abs(q-r)<.03){out.push(r&1?[cx,cz,d,w]:[cx,cz,w,d]);return out}
 const c=Math.cos(yaw),n=Math.sin(yaw),g=Math.max(.3,Math.min(w,d,2.5)),nx=Math.max(1,Math.round(w/g)),nz=Math.max(1,Math.round(d/g)),a=w/nx,b=d/nz,W=(Math.abs(a*c)+Math.abs(b*n))*.86,D=(Math.abs(a*n)+Math.abs(b*c))*.86;
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=(i+.5)*a-w/2,z=(j+.5)*b-d/2;out.push([cx+x*c+z*n,cz-x*n+z*c,W,D])}return out}
export function solids(m,x,z,yaw=0,s=1,base=0){const c=Math.cos(yaw),n=Math.sin(yaw),out=[];for(const[a,b,w,d,h]of partsOf(m))for(const[X,Z,W,D]of turned(x+(a*c+b*n)*s,z+(-a*n+b*c)*s,w*s,d*s,yaw))out.push({x:X,z:Z,w:W,d:D,h:h*s,...(base?{y:base}:{}),camera:h>3&&w>1&&d>1,...(h<1.7?{sight:false}:{}),layer:'landmark'});return out}
// Steps, courtyards and low platforms: the height one stands at, in the model's own frame.
const grids=new Map();function gridOf(m){if(grids.has(m))return grids.get(m);const g=FOOT['tw:'+m]?.g;let out=null;if(g){const[ox,oz,W,H,r]=g,v=new Uint8Array(W*H);let k=0;for(let i=0;i<r.length;i+=2){v.fill(r[i+1],k,k+r[i]);k+=r[i]}out={ox,oz,W,H,v}}grids.set(m,out);return out}
export function stepAt(m,x,z){const g=gridOf(m);if(!g)return 0;const u=(x-g.ox)/.5-.5,w=(z-g.oz)/.5-.5,i=Math.floor(u),j=Math.floor(w);if(i<0||j<0||i>=g.W-1||j>=g.H-1)return 0;const f=u-i,k=w-j,V=g.v,q=j*g.W+i,a=V[q],b=V[q+1],c=V[q+g.W],d=V[q+g.W+1];return((a*(1-f)+b*f)*(1-k)+(c*(1-f)+d*f)*k)*.05}
