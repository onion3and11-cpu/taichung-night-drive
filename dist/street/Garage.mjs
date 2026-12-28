import {MODELS,modelOf,tuned} from './Models.mjs';
import {workshopAt} from '../data/workshops.mjs';
import {distance,clamp} from '../core.mjs';
// Work done at a workshop (data/workshops.mjs). Everything stays with the vehicle it was fitted to.
export const PAINT=[['#c23a35','朱砂紅'],['#e8b23a','蜂蜜黃'],['#24493d','鐵路綠'],['#2f5f86','港口藍'],['#7a5fa0','霓虹紫'],['#d7d8d2','月台白'],['#15191c','夜行黑'],['#d9773f','夕陽橘'],['#c98f9f','粉圓粉'],['#5f7a4a','山路綠']];
export const PARTS={engine:{name:'引擎',levels:3,cost:[900,2200,4800],note:l=>l?'極速 +'+l*6+'%　加速 +'+l*14+'%':'原廠'},tyre:{name:'輪胎與煞車',levels:3,cost:[600,1400,3000],note:l=>l?'抓地 +'+l*7+'%　煞車 +'+l*12+'%':'原廠'},armor:{name:'防撞鋼板',levels:3,cost:[800,1900,4200],note:l=>l?'耐撞 +'+l*30+'%':'原廠'},nitro:{name:'氮氣',levels:1,cost:[3500],note:l=>l?'按住 Shift／氮氣鈕 噴射':'沒有安裝'}};
export const PAINT_COST=300;
export const cleanMods=m=>{if(!m||typeof m!=='object')return undefined;const o={};for(const k of Object.keys(PARTS)){const v=Math.floor(Number(m[k])||0);if(v>0)o[k]=clamp(v,0,PARTS[k].levels)}return Object.keys(o).length?o:undefined};
export class Garage{
 constructor(game){this.game=game}
 get shop(){return workshopAt(this.game.player)}
 car(){const g=this.game,v=g.activeVehicle();return v&&!v.craft&&this.shop?v:null}
 // Whose it is decides whether the work is there tomorrow: one's own stays, one taken off the street is gone once one is far away.
 keeps(v){return['bike0','car0','mine0'].includes(v.id)}
 // A vehicle that belongs to a job is handed over as it is.
 lent(v){return!!v.story||Object.values(this.game.street.missions.active?.cars||{}).includes(v)}
 // What the next step would change, in figures.
 preview(v,k){const m=modelOf(v),a=tuned(v),b=tuned({type:v.type,model:v.model,mods:{...v.mods,[k]:(v.mods?.[k]||0)+1}}),km=x=>Math.round(x*3.6),pc=(x,y)=>Math.round((x/y-1)*100);return k==='engine'?'極速 '+km(a.max)+' → '+km(b.max)+' km/h　加速 +'+pc(a.accel,m.accel)+'% → +'+pc(b.accel,m.accel)+'%':k==='tyre'?'煞車 +'+pc(a.brake,m.brake)+'% → +'+pc(b.brake,m.brake)+'%　抓地 +'+pc(a.steer,m.steer)+'% → +'+pc(b.steer,m.steer)+'%':k==='armor'?'耐撞 +'+pc(a.tough,m.tough)+'% → +'+pc(b.tough,m.tough)+'%':'按住 Shift／氮氣鈕，極速 +24%'}
 price(k){const v=this.car(),l=v?.mods?.[k]||0;return PARTS[k].cost[l]??null}
 pay(n){const g=this.game,p=g.player;if(p.money<n){g.emit('toast','還差 NT$'+(n-p.money).toLocaleString()+'。');return false}p.money-=n;return true}
 paint(color){const v=this.car();if(!v||this.lent(v)||!PAINT.some(p=>p[0]===color)||v.color===color||!this.pay(PAINT_COST))return false;v.color=color;this.game.emit('spray','');this.game.emit('save','');return true}
 fit(k){const v=this.car(),cost=v&&PARTS[k]&&!this.lent(v)?this.price(k):null;if(cost===null||!this.pay(cost))return false;v.mods={...v.mods,[k]:(v.mods?.[k]||0)+1};v.tune=null;if(k==='nitro')v.n=1;this.game.emit('wrench','');this.game.emit('save','');return true}
 repair(){const v=this.car();if(!v||v.hp>=99.5||!this.pay(80))return false;v.hp=100;v.brokenReported=false;v.burn=undefined;this.game.emit('wrench','');this.game.emit('save','');return true}
}
