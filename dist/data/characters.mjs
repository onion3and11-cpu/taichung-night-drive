// Who lives in this city: bodies, clothes, temperament and fighting roles.
//
// Mean height (cm) and weight (kg) by sex and age: Health Promotion Administration, Taiwan,
// nutrition and health survey, as reported at https://www.mirrormedia.mg/external/setn_1955753
// Comfortable walking speed (m/s) by sex and age decade: Bohannon & Andrews 2011 meta-analysis,
// as tabulated at https://pmc.ncbi.nlm.nih.gov/articles/PMC7340824/table/t1
// The spread around each mean, running speeds, health points and every combat value are our own game settings.
export const BODY_TABLE={m:[[19,173.0,76.5],[45,168.9,73.6],[65,165.4,68.9],[75,163.0,66.6]],f:[[19,160.3,59.4],[45,157.2,58.9],[65,153.9,59.4],[75,151.5,57.0]]};
export const WALK_TABLE={m:[[20,1.36],[30,1.43],[40,1.43],[50,1.43],[60,1.34],[70,1.26],[80,.97]],f:[[20,1.34],[30,1.34],[40,1.39],[50,1.31],[60,1.24],[70,1.13],[80,.94]]};
const row=(table,age)=>table.reduce((a,b)=>age>=b[0]?b:a);
export const meanBody=(sex,age)=>{const[,height,weight]=row(BODY_TABLE[sex],age);return{height,weight}};
export const walkSpeed=(sex,age)=>row(WALK_TABLE[sex],age)[1];
export function seeded(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return()=>{h=(h+0x6D2B79F5)>>>0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bell=r=>(r()+r()+r()+r()-2)*1.73;
const SKIN=['#e6bd9a','#dcae88','#d3a27b','#c8946c','#b98259'],DARK=['#1b1716','#231c19','#2b211c','#17181b'],GREY=['#8f8a84','#a8a39b','#6f6a66','#c9c4ba'],DYED=['#5a3b28','#7a4f2e','#4b2b2f','#8a6a44'];
const pick=(r,a)=>a[Math.floor(r()*a.length)];
// Colour families for clothes, chosen to sit with brick, paper and jade.
const C={plain:['#e8e1d0','#d8d2c2','#f0ebdf','#2c3338','#3b4a55','#7f95a3','#6c7f5b','#a8553e','#c99a45','#59506b','#8a4a55','#47615a','#b8a58c','#cfd6d4'],work:['#e9e5da','#cfdbe3','#b9c9d6','#e6d9d2','#9fb4c4','#d9dccf'],dark:['#23292d','#2b3440','#343a3f','#3a332f','#2a3b38'],denim:['#3d5269','#2c3b4d','#5e7690','#27313c'],khaki:['#8a7d68','#a39473','#75684f','#5f5a4b'],bright:['#d9573f','#e2a83b','#3f8f86','#4d78a8','#d97a8c','#7a5fa0','#5f9a5a']};
const shoes=(r,kind)=>kind==='leather'?['leather',pick(r,['#2a1f1a','#1b1816','#5a3a26'])]:kind==='slipper'?['slipper','#2f6fa8','#ece8dc']:kind==='boot'?['boot',pick(r,['#5d4632','#2d2a27']),'#c9a75c']:kind==='heel'?['heel',pick(r,['#1f1b1c','#8a3b38','#c9b39a']),'#1a1716']:['sneaker',pick(r,['#ece7da','#2b2f33','#c9c4b6','#7d8f9a','#d8674a']),pick(r,['#f4f1e8','#e8e2d2']),pick(r,C.bright)];
const men=['crop','part','fade','buzz','comb'],women=['bob','bangs','long','wave','pony','bun'];
// Everyday people. `sex` is the share of women. `nerve` runs from 0 (freezes) to 1 (keeps filming).
export const JOBS={
 office:{name:'上班族',age:[24,58],sex:.5,nerve:.45,dress:(r,w)=>w?{top:pick(r,[['shirt',pick(r,C.work)],['blazer',pick(r,C.dark),pick(r,C.work)]]),cut:1,hips:r()<.5?['skirt',pick(r,C.dark),'#1b1f22']:['pants',pick(r,C.dark),'#1b1f22'],shoe:shoes(r,'heel'),wear:[['tote',pick(r,['#5a3a2a','#2b3034','#b79a72']),'#3a2a20']]}:{top:r()<.45?['blazer',pick(r,C.dark),pick(r,C.work),pick(r,['#7a2f2c','#2f4a6b','#3e5a45'])]:['shirt',pick(r,C.work)],cut:1,hips:['pants',pick(r,C.dark),'#1a1614'],shoe:shoes(r,'leather'),wear:r()<.6?[['sling',pick(r,['#2b2f33','#4a3426']),'#1b1d1f']]:[]}},
 student:{name:'大學生',age:[19,23],sex:.5,nerve:.85,dress:(r,w)=>({top:pick(r,[['hoodie',pick(r,C.plain),'#efe9da'],['print',pick(r,C.plain),pick(r,C.bright)],['tee',pick(r,C.plain)],['jacket',pick(r,['#c9b27a','#3b4a55','#6c7f5b']),pick(r,['#ece6d6','#2c3338'])]]),hips:w&&r()<.35?['skirt',pick(r,[...C.denim,...C.dark]),'#2b2622']:['jean',pick(r,C.denim),'#3a2a20'],short:!w&&r()<.35,shoe:shoes(r),wear:r()<.65?[['pack',pick(r,['#33413f','#2b3440','#8a4a55','#c99a45']),'#e0b25a']]:[],extra:r()<.3?[['phones',pick(r,['#e6e1d5','#2b2f33']),'#8d9599']]:[]})},
 clerk:{name:'店員',age:[20,45],sex:.6,nerve:.5,dress:(r,w)=>{const c=pick(r,['#2f6b57','#b8492f','#3b5a7a','#c98b3a']);return{top:['polo',c,'#efe8d6'],hips:['pants',pick(r,C.dark),'#1a1614'],shoe:shoes(r),hat:r()<.4?['cap',c,'#efe8d6']:null}}},
 courier:{name:'外送員',age:[20,48],sex:.2,nerve:.75,dress:(r,w)=>{const c=pick(r,['#3f8f86','#d9573f','#e2a83b']);return{top:['track',c,'#f0e9d8'],cut:1,hips:['jean',pick(r,C.dark),'#1a1614'],shoe:shoes(r),wear:[['courier',c,'#f0e9d8']],hat:r()<.5?['cap','#23292d',c]:null}}},
 auntie:{name:'買菜阿姨',age:[50,74],sex:1,nerve:.35,dress:(r)=>({hair:pick(r,['perm','perm','bob']),top:['floral',pick(r,['#a5485a','#7a5fa0','#3f6f78','#b8773a']),pick(r,['#f1dcc0','#e8c9d0','#d8e2c9'])],hips:['pants',pick(r,['#3a3440','#4a4a45','#2f3b40']),'#2b2622'],loose:1.15,shoe:r()<.5?shoes(r,'slipper'):shoes(r),wear:[['tote',pick(r,['#c9484a','#3f7f68','#4d78a8']),'#e9e2cf']],hat:r()<.3?['straw','#d9bf86',pick(r,['#b8492f','#3f7f68'])]:null})},
 uncle:{name:'公園阿伯',age:[62,84],sex:0,nerve:.3,dress:(r)=>({hair:pick(r,['bald','buzz','comb']),top:pick(r,[['tank','#efeade'],['polo',pick(r,['#8a9a7a','#7f95a3','#b59a6a']),'#e6ddc8'],['shirt',pick(r,C.work)]]),hips:['pants',pick(r,C.khaki),'#3a2a20'],short:r()<.5,loose:1.2,shoe:shoes(r,r()<.6?'slipper':'sneaker'),extra:r()<.35?[['towel','#e9e4d6']]:[],hat:r()<.4?['cap',pick(r,['#e4dcc6','#3b4a55']),'#b8492f']:null})},
 worker:{name:'工地師傅',age:[28,62],sex:.06,nerve:.55,dress:(r)=>({top:['tee',pick(r,['#39424a','#4a4a45','#6b5a4a','#d8d2c2'])],hips:['pants',pick(r,['#3b4450','#5f5a4b']),'#2b2018'],loose:1.2,shoe:shoes(r,'boot'),wear:[['hivis',pick(r,['#e0762e','#c3cf3e']),'#eef0e6']],extra:[['towel','#efeade']],tan:1})},
 cook:{name:'攤販老闆',age:[30,66],sex:.45,nerve:.4,dress:(r,w)=>({top:['tee',pick(r,['#2c3338','#e8e1d0','#a8553e'])],hips:['pants',pick(r,C.dark),'#1a1614'],shoe:shoes(r,r()<.4?'slipper':'sneaker'),wear:[['apron',pick(r,['#8f3f2c','#2f4f46','#33424f']),'#e6dcc4']],hat:r()<.45?['bucket',pick(r,['#efe8d6','#33424f'])]:null,extra:r()<.4?[['surgical','#dfe9ea']]:[]})},
 night:{name:'夜貓子',age:[21,38],sex:.5,nerve:.8,dress:(r,w)=>w?{top:pick(r,[['dress',pick(r,['#23292d','#7a2f3a','#3a4a63','#c9a07a']),'#1b1716'],['tank',pick(r,['#efeade','#23292d'])],['jacket',pick(r,['#23292d','#7d5038']),'#efe6d4']]),hips:['skirt',pick(r,[...C.dark,'#7d5038']),'#1b1716'],shoe:shoes(r,r()<.6?'heel':'boot'),dyed:.5,wear:r()<.6?[['waist',pick(r,['#1f2326','#b8492f']),'#c9a75c']]:[]}:{top:pick(r,[['jacket',pick(r,['#1f2427','#5a3a2a','#46533f']),'#e9e2d0'],['print','#1f2427',pick(r,C.bright)],['floral',pick(r,['#1f4a4c','#7a3a2c']),'#e8cfa0']]),hips:['jean',pick(r,C.dark),'#1a1614'],shoe:shoes(r,r()<.4?'boot':'sneaker'),dyed:.3,wear:r()<.4?[['waist','#1f2326','#c9a75c']]:[]}},
 tourist:{name:'外地遊客',age:[22,66],sex:.5,nerve:.9,dress:(r,w)=>({top:pick(r,[['stripe','#f0ebdf',pick(r,['#3b5a7a','#a8553e'])],['floral',pick(r,['#3f8f86','#d9573f','#4d78a8']),'#f3e6c4'],['tee',pick(r,C.plain)]]),hips:['pants',pick(r,C.khaki),'#3a2a20'],short:r()<.7,shoe:shoes(r),hat:['bucket',pick(r,['#efe8d6','#7f95a3','#c9b27a'])],wear:[['sling',pick(r,['#2b2f33','#6b4a30']),'#1b1d1f']],extra:r()<.4?[['shades','#2a2320']]:[]})},
 jogger:{name:'夜跑的人',age:[22,60],sex:.45,nerve:.6,pace:1.9,dress:(r,w)=>({top:['tank',pick(r,C.bright)],hips:['pants',pick(r,C.dark),'#1f2427'],short:true,loose:.5,shoe:shoes(r),hair:w?'pony':undefined,sock:.93})},
 nurse:{name:'下班的護理師',age:[23,52],sex:.8,nerve:.7,dress:(r,w)=>({hair:w?pick(r,['bun','pony']):undefined,top:['tee',pick(r,['#6f9fa3','#8fa9c2','#7d8fb0'])],hips:['pants',pick(r,['#6f9fa3','#5f7f95','#e9e6dc']),'#4b6468'],loose:1.1,shoe:['sneaker','#eeeae0','#f6f4ec','#6f9fa3'],extra:[['surgical','#dfe9ea']],wear:[['tote','#e4d6b8','#6f9fa3']]})}
};
// How often each kind of person is met, by place and hour.
const CROWD={day:{office:3,student:2,clerk:2,courier:2,auntie:3,uncle:2,worker:2,tourist:1.5,jogger:.7,nurse:1,night:.4,cook:.6},night:{office:1.6,student:3,clerk:1.4,courier:2.2,auntie:1,uncle:1,worker:.4,tourist:1.5,jogger:1.3,nurse:1,night:3.2,cook:1}};
export function jobFor(r,night=true){const w=CROWD[night?'night':'day'],sum=Object.values(w).reduce((a,b)=>a+b,0);let t=r()*sum;for(const[k,v]of Object.entries(w)){t-=v;if(t<=0)return k}return'office'}
const finish=l=>({tall:l.height/180,belly:0,wide:1,extra:[],wear:[],cut:.40,loose:1,sock:2,...l});
// Belly step 0-2 follows body-mass index, so clothes and collision both match the listed weight.
const shape=(height,weight)=>{const bmi=weight/(height/100)**2;return{belly:bmi<23.5?0:bmi<27?1:2,wide:Math.max(.93,Math.min(1.12,.955+(bmi-21)*.0125))}};
const legs=(d)=>d.hips[0]==='skirt'||d.hips[0]==='longskirt'||d.top?.[0]==='dress'?0:d.short?.47:1;
export function citizen(seed,job=null,night=true){const r=seeded(seed),key=job||jobFor(r,night),j=JOBS[key],woman=r()<j.sex,sex=woman?'f':'m',age=Math.round(j.age[0]+(j.age[1]-j.age[0])*r()),m=meanBody(sex,age);
 const height=Math.round((m.height+bell(r)*(woman?5.2:5.8))*10)/10,bmi=Math.max(17.8,Math.min(34,m.weight/(m.height/100)**2+bell(r)*3.1)),weight=Math.round(bmi*(height/100)**2*10)/10,d=j.dress(r,woman),old=age>=62;
 const hairColor=old||age>52&&r()<.5?pick(r,GREY):r()<(d.dyed||.12)?pick(r,DYED):pick(r,DARK);
 const look=finish({sex,face:woman?old?'g':pick(r,['f','g','f']):old?'o':pick(r,['m','m','b']),skin:pick(r,d.tan?SKIN.slice(3):SKIN),hair:d.hair||pick(r,woman?old?['perm','bob']:women:old?['comb','bald','buzz']:men),hairColor,...shape(height,weight),height,cut:d.cut??.40,loose:d.loose??1,leg:legs(d),top:d.top,hips:d.top[0]==='dress'?null:d.hips,shoe:d.shoe,wear:d.wear||[],extra:[...(d.extra||[])],hat:d.hat||null,sock:d.sock??2});
 if(['hoodie','jacket','blazer','track'].includes(look.top[0]))look.cut=1;if(look.top[0]==='tank')look.cut=0;if(look.top[0]==='dress')look.cut=.16;
 if(!look.extra.some(e=>['shades','surgical'].includes(e[0]))&&r()<.38)look.extra.push(['glasses',pick(r,['#1f2224','#5a3a26','#8d9599'])]);if(!look.extra.some(e=>e[0]==='surgical')&&r()<.14)look.extra.push(['surgical',pick(r,['#dfe9ea','#c9d9e2','#2b3034','#e8cfd2'])]);if(!woman&&age>27&&r()<.22)look.extra.push([r()<.6?'stubble':'beard',hairColor]);
 const walk=walkSpeed(sex,age),fit=age<35?1:age<50?.92:age<62?.8:age<72?.62:.48;
 return{job:key,title:j.name,sex,age,height,weight,look,walk:Math.round(walk*(j.pace||1)*100)/100,flee:Math.round((5.4*fit*(bmi>28?.88:1))*100)/100,nerve:Math.max(0,Math.min(1,j.nerve+bell(r)*.16-(age>70?.1:0))),maxHp:Math.round((38+weight*.72)*(age>=65?.85:1))}}
// The player picks who 阿夜 is and what to wear. `heroLook()` is read every frame, so a change shows at once.
export const HEROINE=finish({sex:'f',face:'f',skin:'#e0b592',hair:'pony',hairColor:'#231c19',height:167,...shape(167,56),top:['jacket','#c9643a','#ece5d6'],cut:1,hips:['jean','#27313c','#5a3a26'],leg:1,shoe:['boot','#3a2c24','#c9a75c'],wear:[['pack','#33413f','#e0b25a']]});
export const OUTFITS=[
 {name:'機車外套',wear:[['pack','#33413f','#e0b25a']],top:['jacket','#c9643a','#ece5d6'],hips:['jean','#2c3947','#5a3a26'],shoe:['sneaker','#ece5d6','#f6f2e8','#c9643a']},
 {name:'夜跑連帽',top:['hoodie','#23292d','#d9b04a'],hips:['pants','#2b3440','#1a1614'],shoe:['sneaker','#2b2f33','#f4f1e8','#d9b04a'],wear:[]},
 {name:'白襯衫',top:['shirt','#e9e5da'],cut:.62,hips:['pants','#23292d','#1a1614'],shoe:['leather','#2a1f1a'],wear:[['sling','#4a3426','#1b1d1f']]},
 {name:'綠色運動服',top:['track','#2f6b57','#efe8d6'],hips:['pants','#1f3f35','#1a1614'],shoe:['sneaker','#efe8d6','#f4f1e8','#2f6b57'],wear:[]},
 {name:'深夜西裝',top:['blazer','#2b3440','#e9e5da','#7a2f2c'],hips:['pants','#2b3440','#1a1614'],shoe:['leather','#1b1816'],wear:[]},
 {name:'夏天短袖',top:['print','#e2d6bd','#3f8f86'],cut:.40,hips:['jean','#5e7690','#3a2a20'],short:true,shoe:['sneaker','#d8674a','#f4f1e8','#efe8d6'],wear:[]},
 {name:'訂製駝色西裝',cost:5800,top:['blazer','#b08a5a','#f1ece0','#2f3b4a'],hips:['pants','#a37f52','#3a2a20'],shoe:['leather','#5a3a26'],wear:[]},
 {name:'碼頭工作服',cost:1600,top:['jacket','#3f5a72','#d9b04a'],hips:['pants','#33424f','#1a1614'],shoe:['boot','#3a2c24','#c9a75c'],wear:[['vest','#d9a441','#f1ece0']]},
 {name:'條紋海風衫',cost:980,top:['stripe','#f1ece0','#2f5f86'],cut:.55,hips:['jean','#7f94a8','#3a2a20'],shoe:['sneaker','#f1ece0','#f6f2e8','#2f5f86'],wear:[]},
 {name:'黑皮夜騎裝',cost:3900,top:['jacket','#1f2427','#8a3b2c'],hips:['pants','#1b1f22','#c9a75c'],shoe:['boot','#14181a','#8a8f92'],wear:[]}
];
const chosen={sex:'m',outfit:0,look:null,hair:null,specs:null};
// A haircut or a pair of glasses stays on whatever is worn.
export function setStyle({hair=chosen.hair,specs=chosen.specs}={}){chosen.hair=hair;chosen.specs=specs;setHero(chosen.sex,chosen.outfit)}
export const heroStyle=()=>({hair:chosen.hair,specs:chosen.specs});
export function setHero(sex,outfit=chosen.outfit){chosen.sex=sex==='f'?'f':'m';chosen.outfit=Number.isInteger(outfit)&&OUTFITS[outfit]?outfit:0;const base=chosen.sex==='f'?HEROINE:HERO,o=OUTFITS[chosen.outfit];chosen.look=chosen.outfit===0?base:{...base,top:o.top,cut:o.cut??1,hips:o.hips,leg:o.short?.47:1,shoe:o.shoe,wear:o.wear};if(chosen.outfit===0)chosen.look=base;const hair=chosen.hair?.[chosen.sex],specs=chosen.specs;if(hair||specs)chosen.look={...chosen.look,...(hair?{hair}:{}),...(specs?{extra:[...(base.extra||[]).filter(e=>e[0]!==specs[0]),specs]}:{})};return chosen}
// Another player's choice, sent as two small numbers.
const guests=new Map();
export function remoteLook(r){const key=(r.sex==='f'?'f':'m')+(OUTFITS[r.outfit]?r.outfit:0);let l=guests.get(key);if(!l){const o=OUTFITS[Number(key[1])],base=key[0]==='f'?HEROINE:HERO;l=key[1]==='0'?base:{...base,top:o.top,cut:o.cut??1,hips:o.hips,leg:o.short?.47:1,shoe:o.shoe,wear:o.wear};guests.set(key,l)}return l}
export const heroLook=()=>chosen.look||HERO;
export const heroChoice=()=>({sex:chosen.sex,outfit:chosen.outfit});
// ---- people with a name -------------------------------------------------------------------------------
export const HERO=finish({sex:'m',face:'m',skin:'#dcae88',hair:'part',hairColor:'#1b1716',height:176,belly:0,wide:1,top:['jacket','#c9643a','#ece5d6'],cut:1,hips:['jean','#2c3947','#5a3a26'],leg:1,shoe:['sneaker','#ece5d6','#f6f2e8','#c9643a'],wear:[['pack','#33413f','#e0b25a']]});
export const PEOPLE={
 you:{name:'阿夜',title:'你',age:27,height:176,weight:69,look:HERO,note:'離開三年，今晚剛回到臺中。什麼車都會開，什麼話都少講一半。'},
 xia:{name:'阿霞',title:'霞姐機車行老闆',age:47,height:161,weight:57,note:'站前修了二十六年的車。嘴上算得很清楚，帳單常常忘了給。',look:finish({sex:'f',face:'f',skin:'#d3a27b',hair:'bun',hairColor:'#6a5a52',height:161,...shape(161,57),top:['shirt','#3f6a60'],cut:.62,hips:['pants','#39434c','#2a2019'],loose:1.12,leg:1,shoe:['boot','#4d3828','#c9a75c'],wear:[['apron','#8f3f2c','#d9c7a0']],extra:[['towel','#ece4d0']]})},
 ye:{name:'老葉',title:'夜班車隊調度',age:63,height:166,weight:74,note:'三十年夜車，現在換他叫別人出車。記得每一位熟客的下車地點。',look:finish({sex:'m',face:'o',skin:'#c8946c',hair:'comb',hairColor:'#a8a39b',height:166,...shape(166,74),top:['jacket','#7a5a3c','#e6dcc4'],cut:1,hips:['pants','#4a463d','#2a2019'],loose:1.1,leg:1,shoe:['leather','#3a2619'],hat:['cap','#5b564a','#c9963a'],extra:[['glasses','#8d8068'],['stubble','#b9b4aa']]})},
 man:{name:'小蔓',title:'地下電台主持人',age:26,height:158,weight:48,note:'白天沒有人見過她。只要街上有騎樓，她就找得到地方架天線。',look:finish({sex:'f',face:'g',skin:'#e6bd9a',hair:'wave',hairColor:'#3a2338',height:158,...shape(158,48),top:['hoodie','#22282d','#d9b04a'],cut:1,hips:['skirt','#3f6f78','#1b1f22'],loose:1.25,leg:0,shoe:['boot','#1f2224','#d9b04a'],extra:[['phones','#e8dfc8','#d9b04a']],sock:.60})},
 de:{name:'阿德',title:'逢甲夜班車隊',age:24,height:174,weight:66,note:'白天修車，晚上比車。逢甲哪一格停車位空著，他比導航先知道。',look:finish({sex:'m',face:'m',skin:'#d3a27b',hair:'fade',hairColor:'#7a4f2e',height:174,...shape(174,66),top:['jacket','#4d78a8','#ece6d6'],cut:1,hips:['jean','#27313c','#3a2a20'],loose:1.05,leg:1,shoe:['sneaker','#ece7da','#f4f1e8','#4d78a8'],extra:[['phones','#2b2f33','#8fb6ff']]})},
 shen:{name:'沈董',title:'合昇開發',age:58,height:170,weight:82,note:'收過半條繼光街的房契。他說那是「更新」。',look:finish({sex:'m',face:'o',skin:'#dcae88',hair:'comb',hairColor:'#8f8a84',height:170,...shape(170,82),top:['blazer','#2a2630','#e9e5da','#6a3f7a'],cut:1,hips:['pants','#2a2630','#1a1614'],loose:1.12,leg:1,shoe:['leather','#1b1816'],extra:[['glasses','#c9a75c']]})},
 hai:{name:'海嫂',title:'梧棲漁港',age:54,height:159,weight:62,note:'每天三點起床。整個港口的船她用聲音就分得出來，包括不該出現的那幾艘。',look:finish({sex:'f',face:'f',skin:'#b98058',hair:'bun',hairColor:'#4a4340',height:159,...shape(159,62),top:['shirt','#2f6f86'],cut:.62,hips:['pants','#3b4348','#2a2019'],loose:1.18,leg:1,shoe:['boot','#1f3d4a','#e8e0cc'],wear:[['apron','#d0a13c','#8a6a2a']],hat:['cap','#e8e0cc','#2f6f86'],extra:[['towel','#d9e4e2']]})},
 coach:{name:'總教頭',title:'夜行九局隊',age:56,height:182,weight:98,note:'以前真的帶過球隊。後來發現收「加油費」比練球穩定。',look:finish({sex:'m',face:'b',skin:'#c8946c',hair:'buzz',hairColor:'#6f6a66',height:182,...shape(182,98),belly:1,top:['track','#1f3f35','#e9dfc6'],cut:1,hips:['pants','#23292d','#1a1614'],leg:1,shoe:['sneaker','#1b1f22','#e9dfc6','#2e5a48'],hat:['cap','#1f3f35','#e9dfc6'],extra:[['shades','#1a1614'],['beard','#8f8a84'],['whistle']]})}
};
// ---- fighting roles ------------------------------------------------------------------------------------
// Each role pushes one of health, range or damage to an extreme, so it asks for a different answer.
// hit: melee damage. shot: ranged damage. wind: warning before the blow. rest: pause after it.
// poise: 0 is thrown back by anything, 1 only by a third strike. helmet: soaks the first head hit.
const role=o=>Object.freeze({hp:110,speed:4.5,hit:14,shot:0,reach:2.7,wind:.55,rest:1.65,poise:0,helmet:false,armour:1,near:2.3,...o});
export const CLASSES={
 runner:role({team:'team',name:'跑壘手',hp:72,speed:6.3,hit:9,wind:.38,rest:1.05,weapon:'bat',weight:[58,70],height:[166,176],note:'跑得最快，血最少',tip:'站定等他衝過來，一棒解決'}),
 slugger:role({team:'team',name:'打擊手',hp:112,speed:4.6,hit:15,weapon:'bat',weight:[74,92],height:[170,182],note:'九局隊的主力',tip:'看到球棒往後拉就退一步'}),
 catcher:role({team:'team',name:'捕手',hp:175,speed:3.7,hit:21,wind:.74,rest:1.9,poise:.85,armour:.62,helmet:true,weapon:'crowbar',weight:[96,118],height:[172,184],note:'全身護具，打不太動',tip:'第三下重擊才推得開。先打掉面罩，再打頭'}),
 pitcher:role({team:'team',name:'投手',hp:80,speed:4.4,shot:12,hit:8,reach:18,near:9,wind:.85,rest:1.7,ranged:'ball',weight:[70,84],height:[176,188],note:'從遠處丟硬球，會保持距離',tip:'抬腿就是要投了，往旁邊閃'}),
 closer:role({team:'team',name:'救援投手',hp:88,speed:4.2,shot:7,reach:30,near:13,wind:.62,rest:1.35,ranged:'gun',gun:'pistol',weight:[66,82],height:[168,180],note:'帶槍的人',tip:'優先處理，或躲進煙裡'}),
 captain:role({team:'team',name:'隊長',hp:150,speed:4.8,hit:17,wind:.5,rest:1.4,poise:.4,weapon:'bat',aura:14,weight:[80,94],height:[176,186],note:'他在場，隊友出手更快',tip:'先打倒他，其他人就慢下來'}),
 boss:role({team:'team',name:'總教頭',hp:420,speed:4.4,shot:11,hit:22,reach:30,near:11,wind:.6,rest:1.25,poise:.7,armour:.9,ranged:'gun',gun:'heavyPistol',boss:true,weight:[98,98],height:[182,182],note:'血剩一半時會吹哨換打法',tip:'哨聲之後他會追過來，留好霰彈槍'}),
 patrol:role({team:'police',name:'巡邏警員',hp:105,speed:5.1,hit:10,shot:9,wind:.55,weapon:'torch',weight:[60,82],height:[162,180],note:'一、二級警戒時想抓你，不想開槍',tip:'被抓住前一直跑'}),
 armed:role({team:'police',name:'持槍警員',hp:108,speed:5.0,hit:10,shot:9,reach:32,near:15,wind:.6,rest:1.25,armour:.92,gun:'pistol',weight:[64,86],height:[164,182],note:'三級開始出現，穿背心',tip:'離開視線比開火有用'}),
 mobile:role({team:'police',name:'機動隊員',hp:165,speed:4.6,hit:14,shot:8,reach:34,near:14,wind:.5,rest:1.1,poise:.6,armour:.72,helmet:true,gun:'smg',weight:[74,92],height:[172,186],note:'四級以上才來，頭盔加重甲',tip:'別跟他們對射，丟煙霧罐就走'}),
 guard:role({team:'guard',name:'夜班保全',hp:95,speed:3.4,hit:0,weapon:'torch',weight:[64,88],height:[163,178],note:'看到出事會報警，然後離開',tip:'他不想惹事，你也別惹他'})
};
const TEAM={shirt:'#ebe3cf',line:'#2e5a48',pants:'#ded5c0'};
export function recruit(kind,seed){const c=CLASSES[kind],r=seeded(kind+seed),police=c.team==='police',woman=police&&r()<.32,sex=woman?'f':'m',t=r(),height=Math.round(c.height[0]+(c.height[1]-c.height[0])*t-(woman?8:0)),weight=Math.round(c.weight[0]+(c.weight[1]-c.weight[0])*(t*.6+r()*.4)-(woman?8:0)),age=kind==='boss'?56:kind==='captain'?34:Math.round(21+r()*(c.team==='guard'?35:14));
 let shapeOf=shape(height,weight),look=finish({sex,face:woman?pick(r,['f','g']):pick(r,['m','b','m']),skin:pick(r,SKIN.slice(1)),hair:woman?pick(r,['bun','pony']):pick(r,['fade','buzz','crop']),hairColor:pick(r,DARK),height,...shapeOf,belly:kind==='catcher'?1:Math.min(shapeOf.belly,c.team==='guard'?2:0),leg:1});
 if(kind==='boss')look={...PEOPLE.coach.look};
 else if(c.team==='team'){Object.assign(look,{top:['jersey',TEAM.shirt,TEAM.line],cut:.46,hips:['pants',TEAM.pants,'#1c1e1f'],loose:.8,shoe:['sneaker','#1c1e1f','#e9e2d0',TEAM.line],hat:['cap',TEAM.line,'#e9e2d0'],sock:2,leg:.70});look.sock=.70;
  if(kind==='runner')Object.assign(look,{top:['tee',TEAM.line,TEAM.shirt],hat:['cap',TEAM.shirt,TEAM.line],hips:['pants','#24302c','#e9e2d0'],leg:.47,sock:.72});
  if(kind==='catcher'){look.hat=['mask','#1f3a30','#c9a75c'];look.wear=[['catcher','#1f3a30','#c9a75c']]}
  if(kind==='pitcher')Object.assign(look,{top:['jersey','#2e5a48','#e9dfc6'],hat:['cap','#e9dfc6','#2e5a48'],cut:.72});
  if(kind==='closer')Object.assign(look,{top:['track','#22302c','#e9dfc6'],cut:1,extra:[['surgical','#22302c']]});
  if(kind==='captain')Object.assign(look,{top:['jacket','#1f3f35','#ebe3cf'],cut:1,extra:[[r()<.5?'stubble':'beard','#231c19']]})}
 else if(police){Object.assign(look,{top:['uniform','#6f93ad','#1d2733'],cut:.44,hips:['duty','#1d2733','#15191b'],shoe:['boot','#16181a','#2b2f33'],hat:['police','#1d2733']});if(kind==='armed')look.wear=[['vest','#1f2a35','#d8dccf']];if(kind==='mobile')Object.assign(look,{top:['shirt','#26313c'],cut:1,hips:['duty','#26313c','#15191b'],wear:[['heavy','#1b232b','#8d9aa2']],hat:['helmet','#1b232b','#8d9aa2']})}
 else Object.assign(look,{top:['shirt','#7a8468'],cut:1,hips:['duty','#2b2f2c','#15191b'],shoe:['leather','#1b1816'],wear:[['hivis','#c98b3a','#f0ead4']],hat:['cap','#2b2f2c','#c98b3a']});
 return{kind,title:c.name,sex,age,height,weight,look}}
// Turns a role into a living opponent. The visible body and the hit volumes share the same height and build.
export function enlist(actor,kind,seed){const c=CLASSES[kind],p=recruit(kind,seed);Object.assign(actor,{class:kind,stats:c,person:p,role:c.team,weight:p.weight,tall:p.look.tall,bodyWidth:p.look.wide,bodyDepth:p.look.wide+p.look.belly*.09,maxHp:c.hp,hp:c.hp,gun:c.gun||null,boss:!!c.boss,helmet:c.helmet,phase:1,push:null});return actor}
export function settle(actor,seed,night=true){const p=citizen(seed,null,night);Object.assign(actor,{person:p,stats:null,class:null,weight:p.weight,tall:p.look.tall,bodyWidth:p.look.wide,bodyDepth:p.look.wide+p.look.belly*.09,maxHp:p.maxHp,hp:p.maxHp,react:null,call:0,called:false});return actor}
// Special-post actors found around the city before any mission or alert.
export const POSTS={police:'patrol',guard:'guard',team:['slugger','runner','captain','slugger']};
