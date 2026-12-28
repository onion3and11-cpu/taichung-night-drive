import {angleDelta,visibleLine,clearSight} from '../core.mjs';
// What the police can see. The game and the small map read the same numbers, so the blue cones on the map are the truth.
export const SIGHT={car:{range:46,half:.5,under:24},foot:{range:30,half:.55,under:15},near:3.5,grace:2.5,ring:62};
const feet=o=>o.height??o.deck??o.h??0;
// Does the line from one to the other pass through a road deck, a stair or an upper floor?
function through(D,a,b){const n=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.7)),T=.14;let y=a.y;for(let i=1;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,v=a.y+(b.y-a.y)*t;if(v>y?D.floor(x,z,v,0)>y+T:D.floor(x,z,y,0)>v+T)return true;y=v}return false}
// Can this patrol car or officer see the player now? Ahead only, except for what moves right beside them.
export function spots(game,o,kind=o.kind==='ped'?'foot':'car'){const p=game.player,S=SIGHT[kind],dx=p.x-o.x,dz=p.z-o.z,flat=Math.hypot(dx,dz);
 const range=game.combat?.umbrella&&p.weapon==='umbrella'&&!p.vehicle?S.under:S.range;if(flat>range)return false;
 const a=o.deck||0,b=feet(p),up=b-a;if(Math.hypot(flat,up)>range)return false;
 if(flat>=SIGHT.near&&Math.abs(angleDelta(o.yaw||0,Math.atan2(dx,dz)))>S.half)return false;
 if(game.street?.gadgets.hidden(o,p))return false;
 // A road or a floor between the two hides one from the other.
 const eye={x:o.x,y:a+1.45,z:o.z},at={x:p.x,y:b+1.15,z:p.z},decks=game.boxes.decks;
 if(Math.abs(up)>1.6&&decks?.floor&&through(decks,eye,at))return false;
 return a>1.5||b>1.5?clearSight(eye,at,game.boxes):visibleLine(o,p,game.boxes)}
// Everyone on the radio hears where the player was seen.
export function note(game){const p=game.player,a=game.specialActors.alert;a.lastSeen=game.clock;a.lastKnown={x:p.x,z:p.z,deck:p.deck||0};a.heading={x:Math.sin(p.yaw)*p.speed,z:Math.cos(p.yaw)*p.speed}}
// Where they would guess the player is by now: the last place, carried on the way he was going, for as long as the trail is warm.
export function guess(game){const a=game.specialActors.alert,k=a.lastKnown;if(!k)return null;const t=Math.min(SIGHT.grace,Math.max(0,game.clock-a.lastSeen)),h=a.heading;return h&&a.lastSeen>=a.lastReport&&t<SIGHT.grace?{x:k.x+h.x*t,z:k.z+h.z*t,deck:k.deck||0}:k}
// Nobody has seen or reported the player for a moment: from here on they look, and do not know.
export const lost=game=>{const a=game.specialActors.alert;return a.level>0&&game.clock-Math.max(a.lastSeen,a.lastReport)>SIGHT.grace};
