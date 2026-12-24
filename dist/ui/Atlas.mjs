// The painted map of the island, made once from the same heights the ground is made of.
import {HEIGHT,COVER,WET,LW,LH,LS,LX,LZ} from '../data/land.mjs';
export const ATLAS={x:LX-LS/2,z:LZ-LS/2,w:LW*LS,h:LH*LS};
const PAPER=['#9fbdb9','#cfc79a','#b9bf90','#a9b487','#d8cfa6','#ece6d6','#e2d3a8','#cbb994','#b3c088','#b8bd8c','#a9c0b4','#c2b594','#cfc4a2'],DARK=['#24505f','#2f4637','#2a4333','#2b4638','#46543c','#6d726b','#5d5a45','#35403c','#33523a','#33513a','#2c5257','#474d42','#454a40'];
const made={};
export function atlas(dark=false){const key=dark?'d':'p';if(made[key])return made[key];const c=document.createElement('canvas');c.width=LW;c.height=LH;const g=c.getContext('2d');if(!g?.createImageData)return null;const im=g.createImageData(LW,LH);if(!im?.data)return null;const d=im.data,P=(dark?DARK:PAPER).map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
 for(let j=0,k=0;j<LH;j++)for(let i=0;i<LW;i++,k++){const sea=HEIGHT[k]<-.8,lake=!sea&&WET[k]>7,q=sea||lake?P[0]:P[COVER[k]||6],a=HEIGHT[Math.max(0,k-1)],b=HEIGHT[Math.min(LW*LH-1,k+1)],e=HEIGHT[Math.max(0,k-LW)],f=HEIGHT[Math.min(LW*LH-1,k+LW)];let s=1;if(!sea&&!lake)s=Math.max(.55,Math.min(1.35,1+((b-a)+(f-e))*(dark?.016:.012)));else if(sea){const near=[k-3,k+3,k-3*LW,k+3*LW].some(n=>HEIGHT[n]>-.8);if(near)s=dark?1.25:1.08}
  d[k*4]=q[0]*s;d[k*4+1]=q[1]*s;d[k*4+2]=q[2]*s;d[k*4+3]=255}
 g.putImageData(im,0,0);return made[key]=c}
