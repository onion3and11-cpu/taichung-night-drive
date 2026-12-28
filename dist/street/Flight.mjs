import {clamp} from '../core.mjs';
import {MODELS} from './Models.mjs';
import {armsOf} from '../data/arms.mjs';
// How the assisted way of flying differs from the original one. All of it in one place, metres and seconds.
// safe: slowest it lets a wing fly. slow: with the brakes out, high up and on the approach. cruise: where the speed settles, as part of the top speed.
export const FLY=Object.freeze({safe:26,slow:25,approach:21.5,near:18,cruise:.52,cruiseMin:32,cruiseMax:72,gain:.8,cut:1.8,ease:1.2,brakes:7,drag:.11,coast:3,wind:.04,roll:6,stop:16,clear:16,ahead:2.2,sink:1.6,flare:.30,soft:25,heliSoft:9,heliBrake:14});
export const cruiseOf=m=>clamp(m.max*FLY.cruise,FLY.cruiseMin,FLY.cruiseMax);
const $=id=>document.getElementById(id);
// Throttle, height over whatever is below, and which way it is going, beside the speed. Only for things that fly.
export class Panel{
 constructor(game){this.game=game;this.shown={}}
 put(id,text){if(this.shown[id]===text)return;this.shown[id]=text;const n=$(id);if(n)n.textContent=text}
 warning(v,m){const g=this.game,p=g.player,h=p.height-g.street.craft.floor(p,p.height,1);if(h<.1||v.hp<=0)return'';if(m.air==='wing'&&v.stall)return'⚠ 失速　加速';if(m.air==='wing'&&p.speed<23.5&&h>3)return'⚠ 快失速';if(h<40&&-(v.vy||0)>6&&-(v.vy||0)*3.2>h)return'⚠ 下降太快';return''}
 update(v){const g=this.game,p=g.player,m=v&&MODELS[v.model],fly=!!m?.air,box=$('flight'),B=document.body.dataset,kind=fly?m.air:'no';if(B.fly!==kind)B.fly=kind;const mode=g.street.craft.assist?'assist':'classic';if(B.flight!==mode)B.flight=mode;const arms=v&&armsOf(v)?'yes':'no';if(B.armed!==arms)B.armed=arms;
  box?.classList.toggle('hidden',!fly);if(!fly)return;const vy=Math.abs(v.vy||0)<.25?0:v.vy;
  this.put('flightThrottle',m.air==='wing'?'油門 '+Math.round((v.throttle||0)*100)+'%':v.rotor>.92?'旋翼 正常':'旋翼 啟動中 '+Math.round((v.rotor||0)*100)+'%');this.put('flightClimb',vy>0?'▲ '+vy.toFixed(1)+' m/s':vy<0?'▼ '+(-vy).toFixed(1)+' m/s':'— 平飛');const w=this.warning(v,m);this.put('flightWarn',w);$('flightWarn')?.classList.toggle('hidden',!w)}
}
