// V9.9. Every weapon that can reach the sky against the three-star helicopter, at two places, as it arrives and after it has hung overhead for three
// seconds. Time counts from the trigger to the first fall. Writes a table when asked to: --record=file
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rig,stand,falls,PLACES,DT,distance,ARMS} from './fixtures/sky.mjs';
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7),record=process.argv.find(a=>a.startsWith('--record='))?.slice(9),verbose=process.argv.includes('-v');
// Vehicle, weapon, seconds at most from the trigger once it is overhead, rounds at most (missiles, shells).
const CASES=[['heli','nose',4],['tank','coax',6],['lynx','gatling',6],['flyfish','salvo',10],['lynx','sam',12,2],['heli','seeker',12,2],['tank','gun',null,2]];
const rows=[];
for(const[model,id,most,rounds]of CASES)for(const[place,x,z]of PLACES)for(const mode of['desktop','mobile'])for(const when of['arriving','overhead']){
 if(only&&only!==model&&only!==id)continue;if(mode==='mobile'&&when==='arriving')continue;
 const w=ARMS[model].find(w=>w.id===id),at=model==='heli'?{x,z,yaw:0}:stand(x,z,model),R=await rig(model,{at,mode}),{g,p,K,t,ch}=R;R.step();R.choose(id);
 // The big gun lifts to 35 degrees: the helicopter is looking for its owner a street or two away.
 // Over the lower roofs, whichever way those are.
 if(id==='gun'){let best=null;for(let i=0;i<24;i++)for(const D of[85,105,125]){let n=0;for(const[dx,dz]of[[0,0],[22,0],[-22,0],[0,22],[0,-22],[16,16],[-16,-16],[16,-16],[-16,16]]){const X=Math.sin(i*Math.PI/12)*D+dx,Z=Math.cos(i*Math.PI/12)*D+dz,H=38;if(R.C.trace({x:p.x,y:2.4,z:p.z},{x:X,y:H-2.4,z:Z},Math.hypot(X,H,Z),{people:false,vehicles:false}).kind==='air')n++}if(!best||n>best.n)best={n,x:p.x+Math.sin(i*Math.PI/12)*D,z:p.z+Math.cos(i*Math.PI/12)*D}}R.apart={x:best.x,z:best.z}}
 let near=0,first=null,at0=null,shots0=0,left0=0,launches=0,hits=0,hp=100,down=null,blocked=0,lost=0,over=0,frames=0,low=0;
 for(let i=0;i<60*75&&down===null;i++){
  if(ch.active){const off=R.look();if(model==='heli')R.face();near=R.live()&&distance(t,id==='gun'?R.apart:p)<45?near+DT:0;
   // The big gun has to wait until the helicopter is where it can reach.
   const up=Math.atan2(R.mid().y-2,distance(t,p)),can=id!=='gun'||up<w.up;low=can?low+DT:0;
   if(at0===null&&(when==='arriving'?R.live()&&off<.05&&distance(t,p)<(id==='gun'?200:170):near>3)&&can){at0=g.clock;shots0=K.shots}
   if(at0!==null){const on=w.how==='missile'?K.locking>=1&&K.target===t&&K.wait<=0:w.how==='shell'?!!K.track&&K.status==='就緒':true;R.fire(on&&can);frames++;if(/擋住/.test(K.note))blocked++;if(K.over>0)over++}}
  const ev=R.step();lost+=ev.filter(e=>e.type==='lock-lost').length;if(t.hp<hp-1e-6){hits++;first??=g.clock}hp=t.hp;if(falls(ev))down=g.clock}
 R.fire(false);const n=K.shots-shots0,sec=down===null?null:down-at0,row={vehicle:model,weapon:w.name,place,mode,when,trigger:at0!==null,seconds:sec===null?null:+sec.toFixed(2),shots:n,hits,lostLocks:lost,blockedSeconds:+(blocked*DT).toFixed(1),overSeconds:+(over*DT).toFixed(1),down:down!==null};rows.push(row);
 const line=[model,w.name,place,mode,when,sec===null?'未擊落':sec.toFixed(1)+' 秒',n+' 發',hits+' 中','擋住 '+row.blockedSeconds+' 秒','失鎖 '+lost].join('　');if(verbose||down===null)console.log(line);
 assert(down!==null,line);if(when==='overhead'&&most)assert(sec-blocked*DT<=most,line);if(rounds)assert(n<=rounds+(blocked?1:0),line+' rounds');
 if(!verbose)console.log('PASS '+line)}
if(record)fs.writeFileSync(record,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
process.exit(0);
