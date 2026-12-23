import {clamp} from '../core.mjs';

// These are game balance values, not a biological model of injury.
export const ROLE_NAMES={civilian:'市民',police:'巡邏警員',team:'夜行九局隊',guard:'夜班保全'};
export function bodyProfile(weight=75){
 const kg=clamp(Number.isFinite(weight)?weight:75,50,145),width=clamp(.78+(kg-50)*.009,.78,1.64);
 return{weight:kg,maxHp:Math.round(kg*1.5),bodyWidth:width,bodyDepth:.86+(width-.78)*.62};
}
export function assignBody(actor,weight){Object.assign(actor,bodyProfile(weight));actor.hp=actor.maxHp;return actor}
export function headShape(actor,ground=0){if(actor.tall){const k=actor.tall,low=actor.state==='COWER';return{center:{x:actor.x,y:ground+(actor.height||0)+(low?1.08:1.69)*k,z:actor.z},radius:{x:.135*k,y:.165*k,z:.14*k}}}const run=clamp(((actor.speed||0)-3)/5.4,0,1);return{center:{x:actor.x,y:ground+(actor.height||0)+1.685-run*.04,z:actor.z},radius:{x:.19*(actor.bodyWidth||1),y:.215,z:.18*(actor.bodyDepth||1)}}}
export function actorName(actor){return actor.person?.title||ROLE_NAMES[actor.role]||ROLE_NAMES.civilian}
