// Places where someone waits, a job sends the player, or a car is handed over: no furniture may stand there.
import {STORY,GIVERS,GARAGE,SIDE} from './story.mjs';
import {DESKS} from '../data/desks.mjs';
export const KEEP=[...DESKS,GARAGE,...Object.values(GIVERS),...Object.values(SIDE).map(s=>s.at).filter(Boolean),...STORY.flatMap(m=>m.steps.flatMap(s=>[s.at,s.t==='car'||s.t==='chase'?s:null,...(s.points||[]),...(s.list||[]).map(q=>q.at||q)]))].filter(q=>Number.isFinite(q?.x));
import {DECKS} from '../data/decks.mjs';
export const under=p=>DECKS.under(p.x,p.z,1.6);
import {SPOTS} from '../data/spots.mjs';
const AREA=Object.values(SPOTS);
export const yard=(p,r=6.4)=>AREA.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
export const kept=(p,r=1.7)=>under(p)||yard(p)||KEEP.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
