import {distance,clamp,angleDelta,clearSight} from '../core.mjs';
import {ARMS,MOUNT,armsOf} from '../data/arms.mjs';
import {centre} from '../data/hulls.mjs';
// Weapons that belong to a vehicle rather than to the bag. Guns need no ammunition but get hot: held down for a few seconds
// they stop by themselves, and only fire again once they have cooled off. Big ones reload; rockets and missiles come back by themselves.
export const NOSES=Object.fromEntries(['heli','jet'].map(m=>[m,ARMS[m][0]]));
export const HOT=1,COOL=.30,PER_SHOT=1/46,PER_SECOND=.36,REST=.22;
// A rack of rockets that is not empty is topped up after this many quiet seconds.
export const PAUSE=5;
const num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):a;
const unit=v=>{const l=Math.hypot(v.x,v.y,v.z)||1;return{x:v.x/l,y:v.y/l,z:v.z/l}};
const G_ROCKET=16,G_WATER=9.6;
export class Cannon{
 constructor(game){this.game=game;this.on=false;this.index=0;this.wait=0;this.since=9;this.craft=null;this.shots=0;this.sight=null;this.spool=0;this.target=null;this.locking=0;this.held=false;this.note='';this.lost=0;this.free=-9;this.waiting=false}
 get list(){return armsOf(this.game.activeVehicle())}
 // The weapon in use, or the first one when the hand weapon is up.
 get nose(){const l=this.list;return l?l[Math.min(this.index,l.length-1)]:null}
 get active(){return this.on&&!!this.nose}
 // On a mount of its own, so it points where one looks and not where the vehicle does.
 get turning(){return this.active&&!!this.nose.slew}
 // What pressing the key would bring up next: a weapon of the vehicle, or null for the one in the hand.
 get next(){const l=this.list;return!l?null:!this.on?l[0]:l[this.index+1]||null}
 // Without an argument: the next weapon, and after the last one the hand weapon again.
 switch(on){const g=this.game,l=this.list;if(!l||g.dead){if(g.player.vehicle)g.emit('toast','這台沒有內建武器。');return false}if(on===undefined){if(!this.on){this.on=true;this.index=0}else if(this.index+1<l.length)this.index++;else{this.on=false;this.index=0}}else{this.on=!!on;this.index=0}
  this.wait=.15;this.spool=0;this.drop();this.held=true;g.emit('toast',this.on?this.about(this.nose):'換回手持武器');g.emit('rustle','');return true}
 about(w){const T=this.game.touch,fire=T?'按「射擊」':'左鍵';return w.name+'　'+(w.how==='gun'?'不用帶子彈，打太久會過熱':w.how==='shell'?fire+'開砲，會自動裝填':w.how==='salvo'?'按住'+(T?'「射擊」':'左鍵')+'連發，打完自動補':w.how==='missile'?'機頭對準目標，鎖定後'+fire+'發射。沒有目標時連按兩次直射':'按住'+(T?'「射擊」':'左鍵')+'噴水，可以滅火')}
 drop(why){if(why&&this.target){this.note=why;this.noteUntil=this.game.clock+1.6;this.game.emit('lock-lost','');this.game.getCombat().message(why)}this.target=null;this.locking=0;this.lost=0;this.waiting=false}
 // Rounds left in a rack, kept with the vehicle so that getting out does not refill it.
 rack(v,w){const m=v.racks||(v.racks={});return m[w.id]||(m[w.id]={left:w.count??1,at:0})}
 get left(){const w=this.nose,v=this.game.activeVehicle();return w&&w.count?this.rack(v,w).left:null}
 // How hot a gun is belongs to the gun as well: climbing over into the next vehicle does not take it along. It cools whether or not anyone looks.
 barrel(v,w){const m=v.guns||(v.guns={});return m[w.id]||(m[w.id]={heat:0,locked:false,shot:-9,seen:this.game.clock})}
 cool(v,w){const b=this.barrel(v,w),now=this.game.clock,from=Math.max(b.seen,b.shot+REST);if(now>from)b.heat=Math.max(0,b.heat-(now-from)*PER_SECOND);b.seen=now;if(b.locked&&b.heat<=COOL){b.locked=false;return true}return false}
 get gun(){const v=this.game.activeVehicle(),w=this.nose||NOSES[v?.model];return v&&w?.how==='gun'?this.barrel(v,w):null}
 get heat(){return this.gun?.heat||0}
 set heat(x){if(this.gun)this.gun.heat=x}
 get locked(){return!!this.gun?.locked}
 set locked(x){if(this.gun)this.gun.locked=x}
 // ---- for the saved game: what is left, and how many seconds until there is more. Never a time of day: the clock starts again.
 pack(v){const l=v&&armsOf(v),now=this.game.clock,r={},h={},n=x=>Math.round(x*100)/100;if(!l)return undefined;for(const w of l){if(w.how==='gun'){const b=v.guns?.[w.id];if(!b)continue;this.cool(v,w);if(b.heat>.01||b.locked)h[w.id]=[n(b.heat),b.locked?1:0,n(Math.max(0,REST-(now-b.shot)))]}else{const q=v.racks?.[w.id];if(!q)continue;const full=w.count||1,left=w.count?q.left:1,wait=Math.max(0,w.how==='salvo'&&left?PAUSE-(now-(q.last??-99)):(q.at||0)-now);if(left<full||wait>.05)r[w.id]=[left,n(wait)]}}return Object.keys(r).length||Object.keys(h).length?{model:v.model,r,h}:undefined}
 // Nothing here is trusted: a number of rounds that cannot be, or a wait longer than any reload, falls back to what the weapon allows.
 unpack(v,saved){const l=armsOf(v),now=this.game.clock;v.racks=undefined;v.guns=undefined;if(!l||!saved||typeof saved!=='object'||saved.model!==v.model)return;for(const w of l){if(w.how==='gun'){const q=saved.h?.[w.id];if(!Array.isArray(q)||!Number.isFinite(q[0]))continue;const heat=clamp(q[0],0,HOT);v.guns={...v.guns,[w.id]:{heat,locked:!!q[1]&&heat>COOL,shot:now-REST+num(q[2],0,REST),seen:now}}}else if(w.how!=='water'){const q=saved.r?.[w.id];if(!Array.isArray(q)||!Number.isFinite(q[0]))continue;const full=w.count||1,left=clamp(Math.floor(q[0]),0,full),most=w.how==='salvo'?left?PAUSE:w.reload:w.reload||w.every,wait=Number.isFinite(q[1])?clamp(q[1],0,most):most;v.racks={...v.racks,[w.id]:{left:w.count?left:1,at:now+(w.how==='salvo'&&left?0:wait),last:w.how==='salvo'&&left?now-PAUSE+wait:now-99}}}}}
 // Short status for the screen.
 get status(){const w=this.nose,v=this.game.activeVehicle();if(!w)return'';const r=this.rack(v,w),t=Math.max(0,r.at-this.game.clock);return w.how==='gun'?this.locked?'過熱':'熱度 '+Math.round(this.heat*100)+'%':w.how==='water'?'水壓正常':w.how==='shell'?t>.05?'裝填 '+t.toFixed(1)+' 秒':'就緒':w.how==='salvo'?r.left?r.left+' / '+w.count:'裝填 '+t.toFixed(0)+' 秒':r.left+' / '+w.count+(this.target&&this.locking>=1?'　已鎖定':this.target?'　鎖定中':'')}
 // How full the column beside the sight is: heat, or how far the reload has come.
 get column(){const w=this.nose,v=this.game.activeVehicle();if(!w)return 0;if(w.how==='gun')return this.heat;const r=this.rack(v,w),t=Math.max(0,r.at-this.game.clock);return w.how==='shell'?1-Math.min(1,t/w.every):w.how==='water'?1:r.left?r.left/w.count:1-Math.min(1,t/w.reload)}
 // ---- where it points ------------------------------------------------------------------
 // From a point on the barrel (seen from the hinge) to the world, and the way the barrel looks.
 mouth(v,w,at=w.bore){const g=this.game,p=g.player,M=MOUNT[v.model],l=(w.own?v.coaxLift:v.gunLift)||0,sl=Math.sin(l),cl=Math.cos(l),t=v.turret||0,st=Math.sin(t),ct=Math.cos(t),s=Math.sin(p.yaw),c=Math.cos(p.yaw),y=at[1]*cl+at[2]*sl+M.pin[1]+M.ring[1],z1=at[2]*cl-at[1]*sl+M.pin[2],x1=at[0]+M.pin[0],x=ct*x1+st*z1+M.ring[0],z=-st*x1+ct*z1+M.ring[2],base=(g.groundAt?.(p.x,p.z)||0)*(p.deck>.02?0:1)+(p.height||0);
  return{x:p.x+c*x+s*z,y:base+y,z:p.z-s*x+c*z,d:{x:Math.sin(p.yaw+t)*cl,y:sl,z:Math.cos(p.yaw+t)*cl}}}
 // Turn the mount and lift the barrel towards a point. Returns how far off it still is.
 lay(dt,v,w,at){const g=this.game,p=g.player,o=this.mouth(v,w,[0,0,0]),yaw=v.turret||0,dx=at.x-p.x,dz=at.z-p.z,D=Math.hypot(at.x-o.x,at.z-o.z);
  // Held steady against the turning of the hull underneath.
  if(v.hullYaw!==undefined)v.turret=angleDelta(0,yaw-angleDelta(v.hullYaw,p.yaw)*(Math.abs(angleDelta(v.hullYaw,p.yaw))<.3?1:0));v.hullYaw=p.yaw;
  const M=MOUNT[v.model].ring,s=Math.sin(p.yaw),c=Math.cos(p.yaw),rx=p.x+s*M[2],rz=p.z+c*M[2],near=Math.hypot(dx,dz)<5,want=near&&g.getCombat().cameraRay?Math.atan2(g.getCombat().cameraRay.direction.x,g.getCombat().cameraRay.direction.z):Math.atan2(at.x-rx,at.z-rz),off=angleDelta(p.yaw+(v.turret||0),want),turn=w.slew*dt;v.turret=angleDelta(0,(v.turret||0)+clamp(off,-turn,turn));
  let lift;if(w.how==='salvo')lift=w.pitch;else if(w.how==='water'){const V=w.speed*w.speed,h=at.y-o.y,q=V*V-G_WATER*(G_WATER*D*D+2*h*V);lift=q>0?Math.atan((V-Math.sqrt(q))/(G_WATER*Math.max(.5,D))):.7}else lift=Math.atan2(at.y-o.y,Math.max(1,D));const over=w.how==='salvo'?0:lift>w.up+.035?1:lift<w.down-.035?-1:0;this.over=over;lift=clamp(lift,w.down,w.up);const rate=w.slew*.75*dt;
  // The machine gun beside a big gun goes higher than that; the big one follows as far as it can.
  if(w.own){v.coaxLift=(v.coaxLift||0)+clamp(lift-(v.coaxLift||0),-rate*1.6,rate*1.6);const big=Math.min(lift,ARMS[v.model][0].up);v.gunLift=(v.gunLift||0)+clamp(big-(v.gunLift||0),-rate,rate)}else{v.gunLift=(v.gunLift||0)+clamp(lift-(v.gunLift||0),-rate,rate);v.coaxLift=v.gunLift}
  this.lag=Math.abs(angleDelta(p.yaw+v.turret,want));return this.lag}
 // Nothing is being aimed: the mount comes back to straight ahead.
 rest(dt,v){const l=armsOf(v);if(!l||!MOUNT[v.model]||!v.turret&&!v.gunLift)return;const k=.9*dt;v.turret=(v.turret||0)-clamp(v.turret||0,-k,k);v.gunLift=(v.gunLift||0)-clamp(v.gunLift||0,-k,k);v.coaxLift=v.gunLift;v.hullYaw=undefined}
 // Where a salvo comes down: the ground under the crosshair, not nearer than is safe and not further than it flies.
 mark(v,w){const g=this.game,p=g.player,ray=g.getCombat().cameraRay,floor=(x,z)=>(g.groundAt?.(x,z)||0);let at=g.street.mounted.aim(v,w.range+40),D=Math.hypot(at.x-p.x,at.z-p.z),yaw=D>3?Math.atan2(at.x-p.x,at.z-p.z):ray?Math.atan2(ray.direction.x,ray.direction.z):p.yaw;
  // Looking over the horizon counts as far away, in proportion.
  if(ray&&ray.direction.y>-.004)D=w.range;D=clamp(D,w.near,w.range);const x=p.x+Math.sin(yaw)*D,z=p.z+Math.cos(yaw)*D;return{x,y:Math.max(floor(x,z),D>w.near+1&&D<w.range-1?(at.plan||at).y:0),z,D}}
 // From the muzzle along the nose. The helicopter's barrel also follows the eyes up and down; left and right the whole craft has to turn.
 line(v,w=this.nose||NOSES[v.model]){const g=this.game,p=g.player,n=w,s=Math.sin(p.yaw),c=Math.cos(p.yaw),base=(g.groundAt?.(p.x,p.z)||0)+(p.height||0),ray=g.getCombat().cameraRay?.direction,air=(p.height||0)>1.2,look=n.tilt?ray?Math.atan2(ray.y,Math.hypot(ray.x,ray.z)):0:(v.pitch||0);
  this.over=n.tilt?look>n.up+.035?1:look<(air?n.down:-.04)-.035?-1:0:0;const pitch=n.tilt?clamp(look,air?n.down:-.04,n.up):clamp(look,-.9,.9),lean=n.tilt?-(v.lean||0)*n.z*.35:0,from={x:p.x+c*n.x+s*n.z,y:base+n.y+lean+(n.tilt?0:Math.sin(pitch)*n.z),z:p.z-s*n.x+c*n.z};
  let d={x:s*Math.cos(pitch),y:Math.sin(pitch),z:c*Math.cos(pitch)};if(n.how==='missile')return{from,d,range:n.range};
  // A target very close to the line pulls it the last degree or two.
  let best=null;const touch=g.touch?.085:.05;for(const{e,y}of this.foes(v)){const q={x:e.x-from.x,y:y+g.getCombat().bend(e.x,e.z)-from.y,z:e.z-from.z},L=Math.hypot(q.x,q.y,q.z);if(L<4||L>n.range)continue;const a=Math.acos(clamp((q.x*d.x+q.y*d.y+q.z*d.z)/L,-1,1));if(a<touch+.6/L&&(!best||a<best.a)&&clearSight(from,{x:e.x,y,z:e.z},g.boxes,true))best={a,d:{x:q.x/L,y:q.y/L,z:q.z/L}}}
  if(best)d=best.d;return{from,d,range:n.range}}
 high(e){const g=this.game;return(g.groundAt?.(e.x,e.z)||0)+(e.h||e.deck||0)+(e.kind?1.05:centre(e))}
 *foes(v){const g=this.game,level=g.specialActors?.alert.level||0;for(const e of g.entities)if(e.active&&e.hp>0&&(e.role==='police'&&level||e.role==='team'&&(e.aggro>0||e.mission)))yield{e,y:this.high(e)};for(const o of g.vehicles)if(o!==v&&o.active!==false&&!o.burnt&&(o.crew>0||o.driver))yield{e:o,y:this.high(o)};if(g.street.chopper?.active)yield{e:g.street.chopper.v,y:this.high(g.street.chopper.v)}}
 // ---- missiles: a target ahead is held for a moment, then followed ---------------------------------
 // The nose decides what can be locked; which of several, the eyes: whatever is nearest to the middle of the picture. The button for
 // aiming (right mouse) passes on to the next one.
 seek(dt,v,w,a,next=false){const g=this.game,c=g.getCombat(),eye=c.cameraRay?.direction||a.d,cone=w.cone*(g.touch?1.35:1),angle=(e,d=a.d)=>{const q={x:e.x-a.from.x,y:this.high(e)+c.bend(e.x,e.z)-a.from.y,z:e.z-a.from.z},L=Math.hypot(q.x,q.y,q.z);return L<14||L>w.range?9:Math.acos(clamp((q.x*d.x+q.y*d.y+q.z*d.z)/L,-1,1))},clear=e=>clearSight(a.from,{x:e.x,y:this.high(e)+.6,z:e.z},g.boxes,true),gone=e=>e.active===false||e.burnt||e.hp<=0;
  if(this.target){if(gone(this.target))this.drop();else if(angle(this.target)>cone*1.35)this.drop('目標離開機頭前方，失去鎖定');else if((this.peek=(this.peek||0)-dt)<=0){this.peek=.15;this.lost=clear(this.target)?0:(this.lost||0)+.15;if(this.lost>.55)this.drop('目標被擋住，失去鎖定')}}
  const skip=next?this.target:null;if(next&&this.target){this.target=null;this.locking=0;this.look=0}
  this.look=(this.look||0)-dt;if(!this.target&&this.look<=0){this.look=.12;let best=null;const level=g.specialActors?.alert.level||0;for(const e of[...g.vehicles,...(g.street.chopper?.active?[g.street.chopper.v]:[])]){if(e===v||gone(e)||e.flat||e.id===undefined&&e!==g.street.chopper?.v||e.model==='bicycle')continue;const q=angle(e);if(q>cone)continue;const hostile=e===g.street.chopper?.v||e.driver||e.crew>0&&level,look=Math.min(1.2,angle(e,eye)),s=look+q*.25-(hostile?.12:0)-(Math.abs(e.speed)>2?.03:0)+(e.owned?.15:0)+(e===skip?3:0);if(!best||s<best.s)best={e,s}}
   if(best&&clear(best.e)){this.target=best.e;this.locking=0;g.emit('locking','')}}
  if(this.target){const was=this.locking;this.locking=Math.min(1,this.locking+dt/w.lock);if(was<1&&this.locking>=1)g.emit('locked-on','')}}
 // ---- every frame. Says whether the trigger was its business. --------------------------------------
 step(dt,v,input){const g=this.game;this.wait=Math.max(0,this.wait-dt);this.since+=dt;
  const l=armsOf(v),id=l?v.id:null;for(const w of l||[])if(w.how==='gun'&&this.cool(v,w)&&this.active&&w===this.nose)g.emit('checkpoint','');if(id!==this.craft){this.craft=id;this.since=9;this.index=0;this.on=!!l?.[0].first;this.sight=null;this.spool=0;this.drop();this.held=true;if(id){v.hullYaw=undefined;g.emit('toast',this.on?this.about(l[0])+(l.length>1?g.touch?'。點「換'+l[1].label+'」換武器':'。K 換成'+l[1].label:''):l[0].name+(g.touch?'：點「'+l[0].label+'」切換':'：按 K 切換'))}}
  if(!this.active||g.dead){this.sight=null;this.spool=Math.max(0,this.spool-dt*2);if(v)this.rest(dt,v);return false}
  const w=this.nose,on=!!input.driveby,fresh=on&&!this.held,alive=!(v.hp<=0);if(!on)this.held=false;else if(fresh)this.held=true;
  const r=this.rack(v,w);if(w.how==='salvo'&&r.left<w.count&&(r.left?g.clock-(r.last??-99)>PAUSE:g.clock>=r.at)){r.left=w.count;g.emit('racked','')}if(w.how==='missile'&&r.left<w.count&&g.clock>=r.at){r.left++;r.at=g.clock+w.reload;g.emit('racked','')}
  const c=g.getCombat();let a;this.over=0;if(w.slew){const at=w.how==='salvo'?this.mark(v,w):g.street.mounted.aim(v,w.range);this.lay(dt,v,w,at);const m=this.mouth(v,w);a={from:{x:m.x,y:m.y,z:m.z},d:m.d,range:w.range,at};
   // Once it is laid on, the shot goes where the crosshair is and not beside it.
   if(w.how==='gun'||w.how==='shell'){const q=unit({x:at.x-m.x,y:at.y-m.y,z:at.z-m.z});if(q.x*m.d.x+q.y*m.d.y+q.z*m.d.z>.9975){a.d=q;const P=at.plan;if(w.how==='shell'&&P)a.fly=unit({x:P.x-m.x,y:P.y-m.y,z:P.z-m.z})}}}else a=this.line(v,w);
  if(w.how==='missile'){const next=!!input.level&&!this.nexted;this.nexted=!!input.level;this.seek(dt,v,w,a,next)}
  if(w.how==='salvo')this.sight={x:a.at.x,y:a.at.y+.3,z:a.at.z,far:a.at.D,on:false};
  else if(w.how==='water'){this.stream=this.arc(a.from,a.d,w,v);const q=this.stream;this.sight={x:q.point.x,y:q.point.y,z:q.point.z,far:distance(q.point,g.player),on:!!q.target}}
  else{const hit=c.trace(a.from,a.d,a.range,{ignoreVehicle:v,seen:true});this.sight={x:hit.point.x,y:hit.point.y,z:hit.point.z,far:hit.distance,on:!!hit.target||w.how==='missile'&&this.locking>=1,target:hit.target}}
  this.tell(v,w,r);
  if(w.spool)this.spool=clamp(this.spool+(on&&!this.locked&&alive?dt/w.spool:-dt*1.4),0,1);
  if(!on)this.waiting=false;if(!on||!alive)return true;
  if(w.how==='gun'){if(!this.locked&&this.wait<=0&&(!w.spool||this.spool>=1))this.fire(v,a);else if(this.locked&&this.wait<=0){this.wait=.5;g.emit('empty','');c.message('過熱　等它降溫')}}
  else if(w.how==='shell'){if(g.clock>=r.at&&this.wait<=0)this.shell(v,w,a,r);else if(fresh&&g.clock<r.at)c.message('裝填中')}
  else if(w.how==='salvo'){if(r.left>0&&this.wait<=0&&this.lag<.06)this.rocket(v,w,a,r);else if(!r.left&&fresh){g.emit('empty','');c.message('裝填中')}}
  else if(w.how==='missile'){
   // Too early is not lost: hold on and it leaves as soon as the lock is there. Without anything to lock on to a second press sends one straight ahead.
   if(fresh&&this.wait<=0){if(!r.left){g.emit('empty','');c.message('導彈還沒補好')}else if(this.locking>=1&&this.target)this.missile(v,w,a,r);else if(this.target){this.waiting=true;c.message('還在鎖定　按住，鎖好就發射')}else if(g.clock-this.free<1.8){this.free=g.clock;this.missile(v,w,a,r)}else{this.free=g.clock;c.message('沒有鎖定　再按一次直射');g.emit('click','')}}
   else if(this.waiting&&this.locking>=1&&this.target&&r.left>0&&this.wait<=0){this.waiting=false;this.missile(v,w,a,r)}}
  else this.water(dt,v,w,a);
  return true}
 // One line beside the sight: why the weapon does not point where one looks, or what the seeker is doing.
 tell(v,w,r){const g=this.game,R=g.getCombat().cameraRay?.direction;let t='';if(g.clock<(this.noteUntil||0))t=this.note;else if(this.over>0)t='超出仰角';else if(this.over<0)t='壓不下去';else if(w.count&&!r.left)t='補彈中 '+Math.max(1,Math.ceil(r.at-g.clock))+' 秒';else if(w.how==='missile')t=this.target?this.locking>=1?'已鎖定':'鎖定中':'沒有鎖定';else if(!w.slew&&R){const p=g.player,s=Math.sin(p.yaw),c=Math.cos(p.yaw),L=Math.hypot(R.x,R.z)||1;if((R.x*s+R.z*c)/L<.906)t='轉動機頭才打得到'}this.note=g.clock<(this.noteUntil||0)?this.note:t;return t}
 alarmed(amount,at,near=60){const g=this.game,c=g.getCombat(),p=g.player;c.alarm(p,near);g.street.lastFight=g.clock;g.specialActors?.report(g.witness(p)||g.specialActors.alert.level?amount:amount/2,at||p)}
 fire(v,a){const g=this.game,p=g.player,n=this.nose||NOSES[v.model],c=g.getCombat();this.wait=n.every;this.since=0;this.shots++;const b=this.barrel(v,n);b.shot=g.clock;b.heat+=n.hot||PER_SHOT;if(b.heat>=HOT){b.heat=HOT;b.locked=true;c.message('過熱　放開等它降溫');g.emit('steam','')}
  const quick=n.every<.05,s=.0055+b.heat*.004,d=unit({x:a.d.x+(g.random()-.5)*s,y:a.d.y+(g.random()-.5)*s,z:a.d.z+(g.random()-.5)*s}),hit=c.trace(a.from,d,a.range,{ignoreVehicle:v,seen:true});
  if(!quick||this.shots%2)c.effect('trace',a.from,hit.point,.10+Math.min(.26,hit.distance/900)).wide=n.id==='coax'?3:7;const flash=c.effect('flash',a.from,hit.point,quick?.045:.07);flash.weapon='lmg';flash.wide=n.id==='coax'?1:4;if(hit.kind!=='air'){if(!quick||this.shots%2)c.effect(hit.kind==='person'?'hit':'spark',hit.point,hit.point,.2);if(hit.kind!=='person'&&(!quick||this.shots%3===0)){c.effect('dust',hit.point,{x:-d.x,y:.9,z:-d.z},.5);if(this.shots%3===0)g.emit('impact','',{surface:hit.kind,distance:hit.distance})}}
  const e=hit.target;if(e){if(e.kind){g.damageEntity(e,n.damage*(hit.part==='head'?1.5:1),{point:hit.point,direction:d,headshot:false,heavy:true})}else{g.street.bullet(e,n.damage);c.hitUntil=g.clock+.18;c.hitDown=!(e.hp>0);c.message(c.report(e))}}
  g.street.shake=Math.max(g.street.shake,.07);c.alarm(hit.point,26);if(this.shots%(quick?9:4)===1){c.alarm(p,46);g.street.lastFight=g.clock;g.specialActors?.report(g.witness(p)||g.specialActors.alert.level||e?12:6,hit.kind==='air'?p:hit.point,!!e&&(e.kind||e.crew>0))}
  if(!quick||this.shots%2)g.emit('shot','',{weapon:n.id==='coax'?'rifle':'lmg',nose:true});return true}
 shell(v,w,a,r){const g=this.game,p=g.player,c=g.getCombat(),big=w.power>1.5;r.at=g.clock+w.every;this.since=0;this.shots++;v.recoil=1;const s=g.street.arsenal.launch('shell',a.from,a.fly||a.d,w,v);c.effect('muzzle',a.from,a.d,.1).wide=big?1.6:.7;if(big){c.effect('ring',{x:p.x,y:a.from.y-1.6,z:p.z},{x:a.d.x,y:0,z:a.d.z},.1);if(Math.abs(p.speed)<20)v.rock=1}g.street.shake=Math.max(g.street.shake,w.shake||.3);this.alarmed(20,null,big?90:60);g.emit('big-gun','',{size:big?1:.5,mine:true});return s}
 rocket(v,w,a,r){const g=this.game,at=a.at,k=1+at.D*.03,to={x:at.x+(g.random()+g.random()-1)*k*2,y:at.y,z:at.z+(g.random()+g.random()-1)*k*2},i=w.count-r.left,tube=[((i*5)%6-2.5)*.315,.60+((i*2)%3-1)*.315,2.25],m=this.mouth(v,w,tube),D=Math.max(8,Math.hypot(to.x-m.x,to.z-m.z)),L=v.gunLift||w.pitch,h=to.y-m.y,q=2*Math.cos(L)**2*(D*Math.tan(L)-h),V=q>1?Math.sqrt(G_ROCKET*D*D/q):60,yaw=Math.atan2(to.x-m.x,to.z-m.z),d={x:Math.sin(yaw)*Math.cos(L),y:Math.sin(L),z:Math.cos(yaw)*Math.cos(L)};this.wait=w.every;this.since=0;this.shots++;r.left--;r.last=g.clock;if(!r.left)r.at=g.clock+w.reload;
  g.street.arsenal.launch('rocket',m,d,{...w,speed:Math.min(V,95),drop:G_ROCKET},v);const b=this.mouth(v,w,[tube[0],tube[1],-.7]);c_(g).effect('back',b,{x:-d.x,y:-d.y*.4,z:-d.z},.1).wide=1;g.street.shake=Math.max(g.street.shake,.16);if(i%4===0)this.alarmed(14,null,80);g.emit('rocket-out','');return true}
 missile(v,w,a,r){const g=this.game,p=g.player,t=this.locking>=1?this.target:null,i=w.count-r.left,arsenal=g.street.arsenal,s=arsenal.launch('missile',arsenal.rail(v,(4-r.left)%4),a.d,{...w,speed:Math.abs(p.speed)+34},v,t);if(r.left===w.count||g.clock>=r.at)r.at=g.clock+w.reload;r.left--;this.wait=w.every;this.since=0;this.shots++;g.street.shake=Math.max(g.street.shake,.2);this.alarmed(16,null,60);g.emit('missile','',{locked:!!t});if(!t)g.getCombat().message('沒有鎖定，直直飛');return s}
 // The curve of the water, to the first thing it meets.
 arc(from,d,w,v){const c=this.game.getCombat(),q={...from},s={x:d.x*w.speed,y:d.y*w.speed,z:d.z*w.speed},h=.11;for(let t=0;t<3.2;t+=h){const n={x:s.x*h,y:s.y*h-G_WATER*h*h/2,z:s.z*h},L=Math.hypot(n.x,n.y,n.z),hit=c.trace(q,n,L,{ignoreVehicle:v});if(hit.kind!=='air')return{...hit,time:t+h*hit.distance/L,dir:unit(s)};q.x+=n.x;q.y+=n.y;q.z+=n.z;s.y-=G_WATER*h}return{kind:'air',target:null,point:q,time:3.2,dir:unit(s)}}
 water(dt,v,w,a){const g=this.game,c=g.getCombat(),q=this.stream,p=g.player;this.since=0;this.gush=(this.gush||0)-dt;if(this.gush<=0){this.gush=.033;const e=c.effect('jet',a.from,{x:a.d.x*w.speed,y:a.d.y*w.speed,z:a.d.z*w.speed},.05);e.wide=q.time;if(q.kind!=='air')c.effect('spray',q.point,q.dir,.05)}
  this.soak=(this.soak||0)-dt;if(this.soak>0)return;this.soak=.12;g.emit('water','');g.street.arsenal.soak(q.point,q.dir,v);if(q.target?.kind&&g.witness(p)&&g.clock-(this.wet??-9)>3){this.wet=g.clock;g.crime(5,p)}}
}
const c_=g=>g.getCombat();
