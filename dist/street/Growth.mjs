import {clamp} from '../core.mjs';
// The player gets better at whatever they actually do. Ten levels each; level 1 changes nothing.
export const SKILLS={
 run:{name:'體能',how:'快跑',gain:l=>`跑速 +${((l-1)*1.2).toFixed(1)}%，自動回血到 ${60+(l-1)*3}`},
 power:{name:'力量',how:'近戰打中人',gain:l=>`近戰傷害 +${(l-1)*4}%`},
 aim:{name:'槍法',how:'開槍打中，爆頭加倍',gain:l=>`準星散開 -${(l-1)*5}%，換彈快 ${((l-1)*2.5).toFixed(1)}%`},
 drive:{name:'駕駛',how:'開快車',gain:l=>`自己的車受損 -${(l-1)*4}%`}
};
export const MAX_LEVEL=10;
export const need=level=>level<=1?0:Math.round(130*(level-1)**1.65);
export class Growth{
 constructor(game,saved){this.game=game;this.xp={};for(const k of Object.keys(SKILLS)){const v=saved?.[k];this.xp[k]=Number.isFinite(v)?clamp(v,0,need(MAX_LEVEL)):0}}
 serialize(){return Object.fromEntries(Object.entries(this.xp).map(([k,v])=>[k,Math.round(v)]))}
 level(k){let l=1;while(l<MAX_LEVEL&&this.xp[k]>=need(l+1))l++;return l}
 progress(k){const l=this.level(k);return l>=MAX_LEVEL?1:(this.xp[k]-need(l))/(need(l+1)-need(l))}
 add(k,n){if(!(n>0))return;const before=this.level(k);this.xp[k]=Math.min(need(MAX_LEVEL),this.xp[k]+n);const now=this.level(k);if(now>before){this.game.emit('level-up',SKILLS[k].name+'升到 '+now+' 級 · '+SKILLS[k].gain(now));this.game.emit('save','')}}
 get speed(){return 1+(this.level('run')-1)*.012}
 get regen(){return 60+(this.level('run')-1)*3}
 get power(){return 1+(this.level('power')-1)*.04}
 get spread(){return 1-(this.level('aim')-1)*.05}
 get reload(){return 1-(this.level('aim')-1)*.025}
 get dent(){return 1-(this.level('drive')-1)*.04}
 step(dt){const p=this.game.player,v=Math.abs(p.speed);if(p.vehicle){if(v>8)this.add('drive',v*dt*.32)}else if(v>5)this.add('run',v*dt)}
}
