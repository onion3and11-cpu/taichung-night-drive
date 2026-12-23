import {clamp} from '../core.mjs';
import {METRO_STATIONS} from '../data/metro.mjs';
// Finite tracks. Saved elapsed time determines the scenery and every station stop.
export const STATION_SPACING=240,LOCAL_RUN=10,LOCAL_DWELL=3;
const greenKinds=['fields','avenue','avenue','avenue','avenue','avenue','avenue','commercial','commercial','park','park','avenue','avenue','fields','fields','oldtown','viaduct'];
export const TRANSIT_SEGMENTS={
 green:METRO_STATIONS.slice(0,-1).map((s,i)=>({id:'green-'+i,label:s.name+' → '+METRO_STATIONS[i+1].name+' · '+(greenKinds[i]==='park'?'公園綠帶':greenKinds[i]==='fields'?'住宅與開闊地景':'高架城市街景'),kind:greenKinds[i]})),
 regional:[{id:'fengyuan-songzhu',label:'豐原 → 松竹 · 住宅與田野',kind:'fields'},{id:'songzhu-taichung',label:'松竹 → 臺中 · 高架鐵路街景',kind:'avenue'},{id:'taichung-daqing',label:'臺中 → 大慶 · 鐵路沿線街屋',kind:'oldtown'},{id:'daqing-xinwuri',label:'大慶 → 新烏日 · 轉乘高架街廓',kind:'viaduct'},{id:'xinwuri-changhua',label:'新烏日 → 彰化 · 水岸與鐵道倉庫',kind:'river'}]
};
export const stationTrackPosition=s=>s.order*STATION_SPACING;
const ease=u=>{u=clamp(u,0,1);const ramp=.16;return u<ramp?u*u/(2*ramp*(1-ramp)):u>1-ramp?1-(1-u)**2/(2*ramp*(1-ramp)):(u-ramp/2)/(1-ramp)};
export const travelFraction=(elapsed,duration)=>ease((elapsed-4.5)/(duration+1.2));
export function travelMotion(t,from,to){const start=stationTrackPosition(from),end=stationTrackPosition(to),direction=Math.sign(end-start),n=Math.abs(to.order-from.order);
 if(from.line!=='green')return{position:start+(end-start)*travelFraction(t.elapsed,t.duration),stopOrder:null,stopElapsed:0};
 const time=Math.max(0,t.elapsed-4.5),leg=Math.min(n-1,Math.floor(time/(LOCAL_RUN+LOCAL_DWELL))),local=time-leg*(LOCAL_RUN+LOCAL_DWELL),atStop=leg<n-1&&local>=LOCAL_RUN;
 return{position:start+direction*STATION_SPACING*(leg+ease(local/LOCAL_RUN)),stopOrder:atStop?from.order+direction*(leg+1):null,stopElapsed:atStop?local-LOCAL_RUN:0};
}
export function journeyFrame(metro){const t=metro.trip;if(!t)return null;const from=metro.station(t.from),to=metro.station(t.to),line=metro.lineFor(from).id,start=stationTrackPosition(from),end=stationTrackPosition(to),direction=Math.sign(end-start),motion=travelMotion(t,from,to),position=motion.position,fraction=clamp((position-start)/(end-start),0,1),stations=metro.stations.filter(s=>metro.lineFor(s).id===line),nearest=stations.reduce((best,s)=>!best||Math.abs(stationTrackPosition(s)-position)<Math.abs(stationTrackPosition(best)-position)?s:best,null),profiles=TRANSIT_SEGMENTS[line],index=clamp(Math.floor(position/STATION_SPACING),0,profiles.length-1),segment=profiles[index],stop=motion.stopOrder===null?null:stations.find(s=>s.order===motion.stopOrder);
 let label=direction>0?segment.label:segment.label.replace(/^(.+?) → (.+?) ·/, '$2 → $1 ·'),stage=segment.id;
 if(metro.phase==='boarding'||metro.phase==='closing'){stage='departure';label=from.name+' · 月台上車'}
 else if(metro.phase==='arrived'){stage='arrived';label=to.name+' · 已停靠，請下車'}
 else if(stop){stage='stop-'+stop.id;label='停靠 '+stop.name+(stop.transfer?' · 可轉乘臺鐵':'')}
 else if(Math.abs(end-position)<52){stage='approach';label='進站 · '+to.name}
 else if(Math.abs(start-position)<52){stage='departing';label='離站 · '+from.name}
 else if(nearest&&Math.abs(stationTrackPosition(nearest)-position)<48){stage='passing-'+nearest.id;label=(line==='green'?'進出站 · ':'途經 · ')+nearest.name}
 return{line,from,to,start,end,direction,fraction,position,stage,label,segment,stop,stopElapsed:motion.stopElapsed,platformSide:-direction};
}
