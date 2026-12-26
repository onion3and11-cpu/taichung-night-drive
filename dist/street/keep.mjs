// Places where someone waits, a job sends the player, or a car is handed over: no furniture may stand there.
import {STORY,GIVERS,GARAGE,SIDE} from './story.mjs';
import {DESKS} from '../data/desks.mjs';
import {HAVENS,doorstep} from '../data/havens.mjs';
export const KEEP=[...DESKS,GARAGE,...Object.values(GIVERS),...Object.values(SIDE).map(s=>s.at).filter(Boolean),...STORY.flatMap(m=>m.steps.flatMap(s=>[s.at,s.t==='car'||s.t==='chase'?s:null,...(s.points||[]),...(s.list||[]).map(q=>q.at||q)])),...HAVENS.flatMap(h=>{const q=doorstep(h);return[q,{x:q.x+Math.sin(h.yaw)*2.4,z:q.z+Math.cos(h.yaw)*2.4}]})].filter(q=>Number.isFinite(q?.x));
import {DECKS} from '../data/decks.mjs';
// Nothing overhead, and no lamp post in front of a clinic's or a police post's door.
export const under=p=>DECKS.under(p.x,p.z,1.6)||HAVENS.some(h=>{const q=doorstep(h),s=Math.sin(h.yaw),c=Math.cos(h.yaw),x=p.x-q.x,z=p.z-q.z,f=x*s+z*c;return f>-1&&f<5&&Math.abs(x*c-z*s)<1.5});
import {SPOTS} from '../data/spots.mjs';
const AREA=Object.values(SPOTS);
export const yard=(p,r=6.4)=>AREA.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
export const kept=(p,r=1.7)=>under(p)||yard(p)||KEEP.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
