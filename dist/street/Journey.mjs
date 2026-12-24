import {TOWNS} from '../data/geo.mjs';
import {SIGHTS,COUNTIES} from '../data/sights.mjs';
import {distance} from '../core.mjs';
import {MODELS} from './Models.mjs';
// Going round the island: one stamp per county, parcels between towns, sky lanterns and hot springs.
const REWARD={5:2000,10:5000,15:10000,22:30000},home={id:'taichung',name:'臺中',x:-110,z:114.6,main:true};
const desk=t=>{const r=t.roads.filter(r=>r.axis==='x').sort((a,b)=>b.width-a.width)[0],c=t.roads.filter(r=>r.axis==='z').map(q=>q.fixed).sort((a,b)=>a-b),k=c.map((x,i)=>i?[(x+c[i-1])/2,x-c[i-1]]:[t.bounds.minX+30,0]).filter(q=>q[1]).sort((a,b)=>Math.abs(a[0]-t.x)-Math.abs(b[0]-t.x))[0];return{id:t.id,name:t.name,x:(k?k[0]:t.x)+13,z:r.fixed+r.width/2+1.7}};
const MAIN=['taipei','keelung','taoyuan','hsinchu','miaoli','fengyuan','changhua','lukang','puli','douliu','chiayi','tainan','kaohsiung','pingtung','hengchun','taitung','chishang','hualien','yilan'];
export const DESKS=[home,...TOWNS.filter(t=>MAIN.includes(t.id)).map(desk)];
export class Journey{
 constructor(game,saved){this.game=game;this.hauls=Number.isFinite(saved?.hauls)?Math.max(0,Math.floor(saved.hauls)):0;this.lanterns=[];this.paid=Number.isFinite(saved?.paid)?saved.paid:0}
 serialize(){return{hauls:this.hauls,paid:this.paid}}
 get counties(){const seen=this.game.player.visited,out=new Set(SIGHTS.filter(s=>seen.includes(s.name)).map(s=>s.county));if(this.game.config.home?.landmarks?.some(l=>seen.includes(l.name)))out.add('臺中市');return out}
 stamp(l){const g=this.game,n=this.counties.size,all=COUNTIES.length;g.emit('cash',l.county+'印記 · '+l.name+'　'+n+' / '+all,{});for(const k of Object.keys(REWARD).map(Number))if(n>=k&&this.paid<k){this.paid=k;g.player.money+=REWARD[k];g.emit('mission-pass','',{title:k===all?'環島完成':'環島 '+k+' 縣市',reward:REWARD[k],note:n+' 個縣市蓋過章'})}}
 act(l){const g=this.game,p=g.player;if(l.act==='spring'){p.hp=100;p.stamina=100;p.boost=Math.max(p.boost||0,45);g.emit('toast','泡了一會兒。體力全滿，接下來一段路跑得更快。');return true}
  if(l.act==='lantern'){if(this.lanterns.length>18)this.lanterns.shift();const s=Math.sin(p.yaw),c=Math.cos(p.yaw);this.lanterns.push({x:p.x+s*1.3,z:p.z+c*1.3,h:1.4,t:0,w:g.random()*6.28});g.emit('toast',['願望寫好了，放手。','「大家都平安」，字很醜，飛得很直。','「不要再下雨」，十分的人都笑了。','天燈越來越小，最後和星星分不清楚。'][this.lanterns.length%4]);g.emit('lantern','');return true}return false}
 // One desk is shown at a time: the one in the town you are in.
 offer(){const p=this.game.player,d=DESKS.map(q=>({q,d:distance(q,p)})).sort((a,b)=>a.d-b.d)[0];return d.d<620?{kind:'haul',x:d.q.x,z:d.q.z,desk:d.q.id,mark:'包',color:'#e7b27a',name:d.q.name+'貨運站'}:null}
 job(from){const g=this.game,list=DESKS.filter(d=>d.id!==from.id).map(d=>({d,L:distance(d,from)*1.28})).filter(o=>o.L>900).sort((a,b)=>a.L-b.L),pool=list.slice(0,Math.min(list.length,4+this.hauls*2)),o=pool[Math.floor(g.random()*pool.length)],time=Math.round(45+o.L/13.5),pay=Math.round((400+o.L*.62)/10)*10;
  return{id:'haul',title:'長途貨運：'+from.name+' → '+o.d.name,steps:[{t:'say',lines:[['ye',['這箱是'+o.d.name+'要的。開快速道路，別開小路。',o.d.name+'那邊一直打來問。油錢我出。','裡面是冷的，'+o.d.name+'那邊等著開店。','不要問箱子裡是什麼。'+o.d.name+'，準時就好。'][this.hauls%4]]]},{t:'go',at:{x:o.d.x,z:o.d.z-3},r:11,stop:true,time,name:o.d.name+'貨運站',text:'把貨送到'+o.d.name}],reward:a=>pay+Math.round((a.left||0)*7)}}
 step(dt){for(const l of this.lanterns){l.t+=dt;l.h+=dt*(1.1+Math.min(2.2,l.t*.12));l.x+=dt*(.35+.5*Math.sin(l.t*.21+l.w));l.z+=dt*.45*Math.cos(l.t*.17+l.w)}if(this.lanterns.length&&this.lanterns[0].t>150)this.lanterns.shift()}
 html(){const got=this.counties;return`<section class="passport"><h3>環島護照 <small>${got.size} / ${COUNTIES.length} 縣市</small></h3><p>到每個縣市找到景點，走近小光圈按互動，就蓋一個章。蓋滿 5、10、15、22 個都有獎金。</p><div class="stamps">${COUNTIES.map(c=>`<span class="${got.has(c)?'got':''}">${c.replace(/[市縣]$/,'')}</span>`).join('')}</div></section>`}
}
