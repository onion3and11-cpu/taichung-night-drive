import {Builder} from '../world/Geometry.mjs';
import {cashpoint} from './StoreView.mjs';
import {ATMS,BANK_SIGN} from '../data/bank.mjs';
// The machines on the pavement. One is put up when somebody comes within sight of it and taken down again when he has gone.
export class BankView{
 constructor(scene,assets,game){Object.assign(this,{scene,assets,game});this.up=new Map();this.time=0}
 build(a){const b=new Builder(this.assets),s=Math.sin(a.yaw),c=Math.cos(a.yaw),on=(x,z)=>({x:a.x+x*c+z*s,z:a.z-x*s+z*c});b.baseY=this.game.groundAt?.(a.stand.x,a.stand.z)||0;cashpoint({box:(x,y,z,w,h,l,col,k='cloth')=>{const p=on(x,z);b.box(p.x,y,p.z,w,h,l,col,k,a.yaw)}});{const p=on(0,.306);b.label(BANK_SIGN,p.x,1.86,p.z,.86,a.yaw,.25)}const g=b.finish();this.scene.add(g);return g}
 drop(id){const g=this.up.get(id);g.traverse(o=>{if(o.isInstancedMesh)o.dispose()});g.removeFromParent();this.up.delete(id)}
 update(p,dt){this.time-=dt;if(this.time>0)return;this.time=.5;for(const a of ATMS){const d=Math.hypot(a.x-p.x,a.z-p.z),on=this.up.has(a.id);if(!on&&d<150)this.up.set(a.id,this.build(a));else if(on&&d>190)this.drop(a.id)}}
 dispose(){for(const id of[...this.up.keys()])this.drop(id)}
}
