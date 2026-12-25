import {LOCAL} from './goods.mjs';
// How each weapon handles. Damage, magazine and range stay in simulation.mjs.
// hip / aim: spread in radians. bloom: added by every shot, up to max, and lost again at `calm` per second.
// kick: camera jolt. climb: lasting upward drift. drift: sideways wander. zoom: field of view while aiming.
// muzzle, fore, mag: points on the model. pump: seconds after a shot at which the action is worked.
const g=(o)=>Object.freeze({hold:'long',scale:.86,hip:.016,aim:.002,bloom:.004,max:.03,calm:.09,kick:.012,climb:.002,drift:.001,push:.05,flash:1,zoom:47,shell:false,tone:[900,.10,95],...o});
export const FEEL=Object.freeze({
 pistol:g({hold:'pistol',scale:1.12,hip:.013,aim:.0015,bloom:.006,kick:.014,climb:.003,muzzle:[0,.058,.18],mag:[0,-.07,-.02],flash:.75,note:'穩定、好上手',tone:[2100,.12,150]}),
 heavyPistol:g({hold:'pistol',scale:1.1,hip:.016,aim:.002,bloom:.011,max:.04,kick:.024,climb:.007,push:.07,muzzle:[0,.07,.245],mag:[0,-.08,-.02],flash:1.05,note:'聲音低沉，兩發要停一下',tone:[1500,.17,105]}),
 revolver:g({hold:'pistol',scale:1.06,hip:.018,aim:.001,bloom:.016,max:.045,kick:.032,climb:.011,push:.09,muzzle:[0,.07,.32],mag:[.05,.03,.055],flash:1.25,note:'六發，一發頂兩發',tone:[1250,.24,82]}),
 compact:g({hold:'pistol',scale:1.16,hip:.017,aim:.003,bloom:.005,kick:.010,climb:.002,push:.04,muzzle:[0,.05,.11],mag:[0,-.05,-.015],flash:.55,note:'最安靜，路人聽不太到',quiet:true,tone:[2700,.07,190]}),
 smg:g({hip:.02,aim:.004,bloom:.0028,max:.034,kick:.008,climb:.0022,drift:.0016,push:.03,muzzle:[0,.052,.48],fore:[0,-.02,.27],mag:[0,-.12,.14],flash:.8,zoom:45,note:'連射平穩，近中距離都行',tone:[1900,.08,135]}),
 microSmg:g({scale:1,hold:'pistol',hip:.03,aim:.009,bloom:.004,max:.055,kick:.007,climb:.0028,drift:.003,push:.025,muzzle:[0,.055,.222],mag:[0,-.16,-.01],flash:.75,note:'射速最快，越打越散',tone:[2300,.06,165]}),
 rifle:g({hip:.018,aim:.002,bloom:.004,max:.036,kick:.013,climb:.0034,drift:.0014,push:.05,muzzle:[0,.046,.69],fore:[0,.012,.32],mag:[0,-.08,.17],flash:1.05,zoom:42,note:'火力夠、射程遠',tone:[1450,.15,98]}),
 carbine:g({hip:.016,aim:.0015,bloom:.0032,max:.03,kick:.010,climb:.0024,drift:.001,push:.04,muzzle:[0,.045,.5],fore:[0,-.012,.29],mag:[0,-.07,.135],flash:.9,zoom:42,note:'輕巧，移動也打得準',tone:[1700,.12,112]}),
 shotgun:g({hip:.075,aim:.035,bloom:0,kick:.034,climb:.010,push:.11,muzzle:[0,.062,.66],fore:[0,.0,.35],mag:[0,-.03,.045],flash:1.5,shell:.46,pump:.26,note:'一次拉一下，一發一發裝',tone:[820,.30,62]}),
 autoShotgun:g({hip:.085,aim:.045,bloom:0,kick:.026,climb:.008,push:.08,muzzle:[0,.062,.504],fore:[0,-.03,.32],mag:[0,-.075,.155],flash:1.35,note:'彈鼓連發，貼身最強',tone:[950,.22,72]}),
 marksman:g({hip:.03,aim:.0004,bloom:.012,max:.045,kick:.024,climb:.008,push:.07,muzzle:[0,.046,.82],fore:[0,.012,.33],mag:[0,-.05,.13],flash:1.1,zoom:25,look:.5,note:'兩倍鏡，慢慢瞄',tone:[1200,.26,88]}),
 sniper:g({hip:.05,aim:0,bloom:.02,max:.06,kick:.042,climb:.016,push:.12,muzzle:[0,.056,1.05],fore:[0,.0,.36],mag:[0,-.04,.145],flash:1.6,zoom:13,look:.24,scope:true,pump:.34,note:'高倍鏡，打完要拉栓',tone:[900,.42,58]}),
 taser:g({hold:'pistol',scale:1.15,hip:.012,aim:.002,bloom:.01,kick:.006,climb:.001,push:.02,muzzle:[0,.05,.17],mag:[0,.03,.06],flash:.2,note:'電倒三秒，不會出人命',quiet:true,tone:[3200,.05,420]}),
 doubleBarrel:g({hip:.095,aim:.05,bloom:0,kick:.046,climb:.016,push:.15,muzzle:[0,.06,.6],fore:[0,.006,.3],mag:[0,.05,.08],flash:1.8,note:'兩發，貼臉一定倒',tone:[680,.34,54]}),
 burst:g({hip:.014,aim:.0012,bloom:.003,max:.03,kick:.009,climb:.002,drift:.0008,push:.035,muzzle:[0,.05,.52],fore:[0,-.02,.2],mag:[0,-.09,-.13],flash:.95,zoom:38,burst:3,note:'按一下三發，很準',tone:[1600,.13,118]}),
 lmg:g({hip:.028,aim:.006,bloom:.0026,max:.05,kick:.011,climb:.0026,drift:.0022,push:.04,muzzle:[0,.055,.74],fore:[0,-.03,.32],mag:[-.03,-.1,.12],flash:1.2,zoom:46,heavy:true,note:'七十五發，拿著走不快',tone:[1250,.14,86]}),
 flare:g({hold:'pistol',scale:1.15,hip:.012,aim:.003,bloom:0,kick:.02,climb:.004,push:.06,muzzle:[0,.055,.19],mag:[0,.03,.06],flash:.7,note:'會燒起來，也會把人引過去',tone:[1100,.2,140]}),
 rocket:g({hip:.01,aim:.002,bloom:0,kick:.05,climb:.01,push:.12,muzzle:[0,.08,.56],fore:[0,-.05,.22],mag:[0,.08,.5],flash:1.7,zoom:40,heavy:true,note:'整條街都看得到',tone:[520,.45,46]})
});
// Carried across the back.
export const LONG=new Set(Object.keys(FEEL).filter(id=>FEEL[id].hold==='long'));
export const feelOf=id=>FEEL[id]||FEEL.pistol;
// Melee: three linked strikes; the last one is heavy. [style, damage, shove in metres]
export const STRIKES={
 fist:[['jab',.8,.25],['cross',1,.35],['upper',1.7,1.1]],bat:[['sweep',1,.7],['back',1,.7],['over',1.55,1.6]],knife:[['slash',.9,.1],['slashBack',.9,.1],['thrust',1.6,.3]],
 baton:[['sweep',1,.5],['back',1,.5],['over',1.5,.9]],pipe:[['sweep',1,.8],['back',1,.8],['over',1.6,1.7]],wrench:[['over',1,.5],['back',1,.5],['over',1.6,1]],axe:[['over',1,1],['sweep',1.1,1.3],['over',1.7,2]],
 machete:[['sweep',1,.4],['back',1,.4],['over',1.5,.7]],crowbar:[['sweep',1,.5],['back',1,.5],['over',1.5,1]],hammer:[['over',1,1.2],['sweep',1,1.5],['over',1.6,2.4]]
};
export const COMBO_WINDOW=.55;
export const NOTES={fist:'左、右、上鉤拳，第三下最重',bat:'橫掃兩下再劈，能把人打退',knife:'最快，第三下直刺',machete:'範圍大，連砍三刀',crowbar:'中等速度，好控制',hammer:'慢，但一下就倒',
 bandage:'小傷用',firstaid:'補一半',medkit:'補到滿',vest:'穿上會看得到',armor:'最耐打',drink:'20 秒內跑得更快',ammoBox:'每把槍都補彈',tea:'回血，再快跑 8 秒',snack:'剛起鍋，回血',
 torch:'開關照明，晚上看路',umbrella:'撐開後，警方要靠近才認得出你',phone:'請人把你的機車送來 · NT$60',cracker:'丟出去引開警方和混混',smoke:'躲進煙裡，誰都看不到你',
 baton:'甩開就能用，出手快',pipe:'工地撿的，夠重',wrench:'修車也修理人',axe:'門跟人都擋不住',grenade:'三秒後爆炸，自己也要躲',molotov:'落地燒成一片，八秒',flashbang:'附近的人四秒看不見',repairKit:'站在車邊或坐在車上用',binoculars:'右鍵舉起來看遠處',coffee:'30 秒內跑得更快',riceball:'趕時間就吃這個',bento:'吃完整個人都回來了',
 ...Object.fromEntries(LOCAL.map(f=>[f.id,f.county+'　'+f.note]))};
export const GROUPS=[['手槍',['pistol','heavyPistol','revolver','compact']],['衝鋒槍',['smg','microSmg']],['步槍',['rifle','carbine','burst','marksman','sniper']],['霰彈槍',['shotgun','autoShotgun','doubleBarrel']],['特殊',['lmg','rocket','flare','taser']],['近戰',['fist','bat','knife','machete','crowbar','hammer','baton','pipe','wrench','axe']],['投擲',['grenade','molotov','flashbang','cracker','smoke']],['急救',['bandage','firstaid','medkit']],['護甲彈藥',['vest','armor','ammoBox']],['吃的',['riceball','snack','bento']],['喝的',['tea','coffee','drink']],['各地名產',LOCAL.map(f=>f.id)],['隨身',['phone','torch','umbrella','binoculars','repairKit']]];
// The first groups are weapons; the rest belong on the second page of the wheel.
export const WEAPON_GROUPS=7;
export const SUPPLY=Object.freeze({bandage:40,firstaid:90,medkit:160,vest:120,armor:260,tea:50,snack:60,drink:35,ammoBox:240,cracker:45,smoke:120,grenade:220,molotov:140,flashbang:160,repairKit:300,coffee:45,riceball:35,bento:95});
// Bought once and kept.
export const ARMS=['baton','pipe','wrench','axe','taser','flare','doubleBarrel','burst','lmg','rocket','binoculars'];
// Order of the painted icons in art/gear.webp, eight to a row.
export const ICONS=['pistol','heavyPistol','revolver','compact','smg','microSmg','rifle','carbine','shotgun','autoShotgun','marksman','sniper','bat','knife','machete','crowbar','hammer','fist','bandage','firstaid','medkit','vest','armor','drink','ammoBox','tea','snack','torch','umbrella','phone','cracker','smoke','baton','pipe','wrench','axe','taser','doubleBarrel','burst','lmg','flare','rocket','grenade','molotov','flashbang','repairKit','binoculars','coffee','riceball','bento',...LOCAL.map(f=>f.id)];
export function icon(id,width=60){const i=Math.max(0,ICONS.indexOf(id)),h=Math.round(width*112/192);return`<i class="gi" aria-hidden="true" style="width:${width}px;height:${h}px;background-size:${width*8}px auto;background-position:-${i%8*width}px -${Math.floor(i/8)*h}px"></i>`}
