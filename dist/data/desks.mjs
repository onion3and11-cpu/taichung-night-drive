// Freight desks, one per larger town. Nothing may stand on top of them.
import {TOWNS} from './geo.mjs';
const home={id:'taichung',name:'臺中',x:-110,z:114.6,main:true};
const desk=t=>{const r=t.roads.filter(r=>r.axis==='x').sort((a,b)=>b.width-a.width)[0],c=t.roads.filter(r=>r.axis==='z').map(q=>q.fixed).sort((a,b)=>a-b),k=c.map((x,i)=>i?[(x+c[i-1])/2,x-c[i-1]]:[t.bounds.minX+30,0]).filter(q=>q[1]).sort((a,b)=>Math.abs(a[0]-t.x)-Math.abs(b[0]-t.x))[0];return{id:t.id,name:t.name,x:(k?k[0]:t.x)+13,z:r.fixed+r.width/2+1.7}};
const MAIN=['taipei','keelung','taoyuan','hsinchu','miaoli','fengyuan','changhua','lukang','puli','douliu','chiayi','tainan','kaohsiung','pingtung','hengchun','taitung','chishang','hualien','yilan'];
export const DESKS=[home,...TOWNS.filter(t=>MAIN.includes(t.id)).map(desk)];
