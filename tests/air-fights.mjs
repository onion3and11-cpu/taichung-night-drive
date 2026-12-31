// V9.9. Whole three-star chases with everything the police send: officers and cars on the ground, their bullets, one's own damage, one's own rounds.
// Nobody is made invulnerable and nothing is topped up. Four fights each in the tank, the armoured car and the helicopter; in at least three the police
// helicopter has to fall before the player does. --record=file writes a line for each.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rig,stand,falls,PLACES,DT,distance} from './fixtures/sky.mjs';
const record=process.argv.find(a=>a.startsWith('--record='))?.slice(9),only=process.argv.find(a=>a.startsWith('--only='))?.slice(7),rows=[];
for(const model of['tank','lynx','heli']){if(only&&only!==model)continue;let won=0;for(let k=0;k<4;k++){const[place,x,z]=PLACES[k%2],mode=k<2?'desktop':'mobile',at=model==='heli'?{x,z,yaw:0}:stand(x,z,model),R=await rig(model,{at,mode,seed:[381,77,2026,9][k],quiet:false,heat:0}),{g,p,v,K,t}=R;
  p.inv=0;p.armor=0;R.step();R.choose(model==='tank'?'coax':model==='lynx'?'gatling':'nose');g.street.setHeat(3);
  let down=null,end=null,shots=K.shots,stars=3,hits=0,hp=100;const police=new Set();for(let i=0;i<60*150&&end===null;i++){const live=R.live();
   if(live){const off=R.look();if(model==='heli')R.face();R.fire(off<.09&&!!K.track&&!K.locked)}else R.fire(false);
   // From a helicopter one watches the height; on the ground one stays put and fights it out.
   if(model==='heli'&&mode==='desktop')R.c.key('Space',(p.height||0)<34);
   const ev=R.step();for(const e of g.entities)if(e.active&&e.role==='police')police.add(e);for(const o of g.street.pursuit.cars)if(o.active)police.add(o);stars=Math.max(stars,g.specialActors.alert.level);if(t.hp<hp-1e-6&&t.active)hits++;hp=t.hp;if(falls(ev)&&down===null){down=i*DT;end='擊落'}
   if(g.dead||p.vehicle!==v.id||v.hp<=0||v.burnt)end=end||(g.outcome==='busted'?'被捕':g.dead?'倒下':'載具毀損')}
  R.fire(false);const row={vehicle:model,fight:k+1,place,mode,down:down===null?null:+down.toFixed(1),end:end||'時間到',shots:K.shots-shots,hits,stars,police:police.size,hp:Math.round(p.hp),car:Math.round(v.hp)};rows.push(row);if(down!==null)won++;console.log((down!==null?'PASS ':'---- ')+[model,'第 '+(k+1)+' 場',place,mode,down===null?end:'開場 '+down.toFixed(1)+' 秒擊落',row.shots+' 發',hits+' 中','最高 '+stars+' 星','地面警力 '+police.size,'生命 '+row.hp,'車況 '+row.car].join('　'))}
 assert(won>=3,model+' '+won+' of 4');console.log('PASS '+model+' '+won+' of 4 before going down')}
if(record)fs.writeFileSync(record,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
process.exit(0);
