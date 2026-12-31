import {MODELS} from './Models.mjs';
import {centre} from '../data/hulls.mjs';
import {EYE} from '../data/arms.mjs';
// Shooting at what flies, for every weapon there is: which aircraft may be shot at, whether crosshair and barrel both see it, how a seeker
// takes hold of it, and what a round does that passes close by. One set of rules, so that no two weapons disagree about them.
const unit=v=>{const l=Math.hypot(v.x,v.y,v.z)||1;return{x:v.x/l,y:v.y/l,z:v.z/l}};
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))));
// In the air, in one piece, and not a boat, an exhibit or a parked machine.
export const flying=e=>!!(e?.craft&&MODELS[e.model]?.air&&(e.h||0)>2&&e.active!==false&&e.hp>0&&!e.falling&&!e.burnt&&!e.display);
// The police helicopter, and whoever has been marked as an enemy and has somebody at the controls. Never one's own, a friend's, an airline's
// or the picture of another player's aircraft.
export const hostile=(g,e)=>e===g.street?.chopper?.v||!e.remote&&!e.friend&&!e.owned&&e.id!==g.player.vehicle&&(e.crew>0||!!e.driver||e.hostile===true&&!!e.occupied);
export const foe=(g,e,self=null)=>e!==self&&flying(e)&&hostile(g,e);
export function*foes(g,self=null){const t=g.street?.chopper?.v;if(t&&foe(g,t,self))yield t;for(const e of g.vehicles)if(e.craft&&foe(g,e,self))yield e}
export const middle=(g,e)=>(g.groundAt?.(e.x,e.z)||0)+(e.h||e.deck||0)+centre(e);
// Metres a second over the ground. The helicopter and everything with wings keep it; the rest goes where it looks.
export const speedOf=e=>Number.isFinite(e.vx)&&Number.isFinite(e.vz)?{x:e.vx,z:e.vz}:{x:Math.sin(e.yaw||0)*(e.speed||0),z:Math.cos(e.yaw||0)*(e.speed||0)};
// Is there nothing solid between a point and the aircraft? By the same shapes that stop the shot itself.
export function reaches(g,from,e,self,seen=true){const c=g.getCombat(),at={x:e.x,y:middle(g,e)+(seen?c.bend(e.x,e.z):0),z:e.z},d={x:at.x-from.x,y:at.y-from.y,z:at.z-from.z},L=Math.hypot(d.x,d.y,d.z);return L<.5||c.trace(from,d,L+1.5,{ignoreVehicle:self,seen}).target===e}
// The aircraft a weapon follows. First the crosshair: it has to be close to the machine as the camera sees it. Then the barrel: within its range and
// its reach, with a clear line from the mouth itself. `axis` is given for weapons that cannot turn all the way round; pointing that at the
// target counts as well as the crosshair does. Nothing here touches the damage or bends a shot round a corner.
// With nothing to follow, `out.why` says what is missing for the one under the crosshair.
export function follow(g,v,w,from,axis=null,{keep=null,out=null}={}){
 const c=g.getCombat(),ray=c.cameraRay;if(!ray||!w.airCone)return null;let best=null,held=null;const k=g.touch?EYE.touch/EYE.mouse:1;
 for(const e of foes(g,v)){const at={x:e.x,y:middle(g,e)+c.bend(e.x,e.z),z:e.z},far=Math.hypot(at.x-from.x,at.y-from.y,at.z-from.z);if(far<3)continue;
  const aim=unit({x:at.x-from.x,y:at.y-from.y,z:at.z-from.z}),look=angle(ray.direction,unit({x:at.x-ray.origin.x,y:at.y-ray.origin.y,z:at.z-ray.origin.z})),off=axis?angle(axis,aim):0;
  const eye=look<=(w.airEye||EYE.mouse)*k,nose=!!axis&&off<=w.airCone*(g.touch?1.35:1);if(!eye&&!nose)continue;
  const up=Math.asin(aim.y);let why='';
  if(far>w.range)why='太遠了　'+Math.round(far)+' m';else if(axis&&w.tilt&&up>w.up+.02)why='超出仰角';else if(axis&&off>w.airArc)why='轉動機頭才打得到';
  // A lamp post that crosses the picture for a moment does not make one lose sight of it.
  else if(!reaches(g,from,e,v)||keep?.e!==e&&!reaches(g,ray.origin,e,v))why='被擋住了';
  const score=Math.min(look,nose?off:9)-(keep?.e===e?.04:0);if(why){if(!held||score<held.score)held={score,why,e}}else if(!best||score<best.score)best={e,at,aim,far,look,off,nose,up,score}}
 if(out)out.why=best?null:held;return best}
// Where it will be when something flying at this speed gets there.
export function lead(g,from,e,speed){const c=g.getCombat(),v=speedOf(e),y=middle(g,e);let t=0;for(let i=0;i<4;i++)t=Math.hypot(e.x+v.x*t-from.x,y-from.y,e.z+v.z*t-from.z)/speed;const x=e.x+v.x*t,z=e.z+v.z*t;return{x,y:y+c.bend(x,z),z,plan:{x,y,z},time:t}}
// A round with a fuse. On its way over this step (`length` metres, or as far as what it strikes) it goes off where it is closest to an aircraft,
// if that is close enough and nothing stands between the two. Still coming closer: not yet.
export function fuse(g,s,length,hit,from){const F=s.arm.prox,V=Math.hypot(s.vx,s.vy,s.vz)||1,d={x:s.vx/V,y:s.vy/V,z:s.vz/V},end=hit&&hit.kind!=='air'?Math.min(hit.distance,length):length;let best=null;
 for(const e of foes(g,from)){const q={x:e.x-s.x,y:middle(g,e)-s.y,z:e.z-s.z},along=dot(q,d),t=Math.max(0,Math.min(end,along)),p={x:s.x+d.x*t,y:s.y+d.y*t,z:s.z+d.z*t},near=Math.hypot(e.x-p.x,middle(g,e)-p.y,e.z-p.z);if(near>F.r||along>end&&end>=length-1e-6)continue;if(best&&t>=best.t||!reaches(g,p,e,from,false))continue;best={e,t,at:p,near}}
 return best}
// So many points off an aircraft, once, whatever it is.
export function wound(g,e,points){const c=g.getCombat(),t=g.street.chopper;if(e===t?.v)t.take(points);else{e.hp=Math.max(0,e.hp-points);if(e.hp<=0)e.burn=Math.min(e.burn??9,.1);if(e.crew>0)g.crime(14,g.player)}c.hitUntil=g.clock+.25;c.hitDown=e.hp<=0;c.message(c.report(e))}
// ---- the launcher on the shoulder ---------------------------------------------------------------------------------------------------------
// Held on an aircraft for a second and a half it is guided. Anything else, and any earlier, it flies straight as it always did.
export const SHOULDER=Object.freeze({airCone:.21,range:170,lock:1.5,prox:Object.freeze({r:5,dmg:70}),turn:2.6,life:5.2});
export class Shoulder{
 constructor(game){this.game=game;this.target=null;this.locking=0;this.note='';this.lost=0}
 drop(why=''){if(this.target&&why){this.game.emit('lock-lost','');this.game.getCombat().message(why)}this.target=null;this.locking=0;this.lost=0}
 step(dt){const g=this.game,p=g.player,c=g.getCombat(),up=p.weapon==='rocket'&&!g.dead&&!g.boarding&&p.ammo>0&&g.reload<=0&&(p.vehicle?!g.street.cannon.active&&g.clock<g.street.mounted.until+.4:c.aiming||c.ready>.5);if(!up){this.drop();return}
  const y=(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.4,from={x:p.x,y,z:p.z},t=follow(g,g.activeVehicle(),SHOULDER,from,null,{keep:this.target&&{e:this.target}});
  if(!t){this.lost+=dt;if(this.target&&(this.lost>.3||!foe(g,this.target)))this.drop(foe(g,this.target)?'失去鎖定':'');return}this.lost=0;
  if(this.target!==t.e){this.target=t.e;this.locking=0;g.emit('locking','')}const was=this.locking;this.locking=Math.min(1,was+dt/SHOULDER.lock);if(was<1&&this.locking>=1)g.emit('locked-on','')}
 get ready(){return this.locking>=1?this.target:null}
}
