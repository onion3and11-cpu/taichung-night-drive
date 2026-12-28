// Original fictional vehicles. Speeds are game balance, not real-world specifications.
const kmh=v=>v/3.6;
export const MODELS={
 scooter:{type:'bike',name:'巷口速克達',label:'SCOOTER',mass:.35,tough:1,max:kmh(74),reverse:kmh(8),accel:4.8,brake:9,steer:1.6},
 racer:{type:'bike',name:'夜鷹檔車',label:'NIGHTHAWK',mass:.4,tough:1,max:kmh(124),reverse:kmh(8),accel:8.2,brake:11,steer:1.55},
 sedan:{type:'car',name:'老街房車',label:'SEDAN',mass:1,tough:1,max:kmh(100),reverse:kmh(20),accel:5.6,brake:11,steer:1.3},
 taxi:{type:'car',name:'夜班計程車',label:'TAXI',mass:1,tough:1.15,max:kmh(108),reverse:kmh(20),accel:6,brake:11.5,steer:1.35},
 coupe:{type:'car',name:'赤焰跑車',label:'COUPE',mass:.95,tough:.95,max:kmh(138),reverse:kmh(22),accel:9.2,brake:14,steer:1.42},
 van:{type:'car',name:'貨運廂型車',label:'VAN',mass:1.7,tough:1.7,max:kmh(88),reverse:kmh(16),accel:4.4,brake:9.5,steer:1.1},
 jeep:{type:'car',name:'山路吉普',label:'JEEP',mass:1.35,tough:1.5,max:kmh(106),reverse:kmh(20),accel:6.4,brake:11,steer:1.32,rough:true},
 bus:{type:'car',name:'市區公車',label:'BUS',mass:4.2,tough:3,max:kmh(84),reverse:kmh(12),accel:3.2,brake:8,steer:.72,long:4.2,big:.75},
 garbage:{type:'car',name:'垃圾車',label:'TRUCK',mass:3.2,tough:2.8,max:kmh(76),reverse:kmh(12),accel:3.4,brake:8,steer:.9,long:2.5,big:.4},
 minitruck:{type:'car',name:'藍色小貨車',label:'PICKUP',mass:1.1,tough:1.1,max:kmh(94),reverse:kmh(18),accel:5,brake:10,steer:1.4,rough:true},
 escooter:{type:'bike',name:'電動機車',label:'E-SCOOTER',mass:.33,tough:.95,max:kmh(92),reverse:kmh(8),accel:7.4,brake:10,steer:1.65},
 bicycle:{type:'bike',name:'公共自行車',label:'BICYCLE',mass:.12,tough:.6,max:kmh(34),reverse:kmh(5),accel:3.4,brake:7,steer:1.9,quiet:true},
 heli:{type:'car',name:'夜鷺直升機',label:'HELI',mass:2.4,tough:1.2,max:kmh(172),reverse:kmh(50),accel:9.5,brake:10,steer:1.35,air:'heli',big:1},
 plane:{type:'car',name:'海線小飛機',label:'PLANE',mass:2,tough:1,max:kmh(246),reverse:0,accel:7.6,brake:10,steer:.8,air:'wing',big:1.2},
 boat:{type:'car',name:'西濱快艇',label:'BOAT',mass:1.6,tough:1.3,max:kmh(98),reverse:kmh(16),accel:7.2,brake:6,steer:1.05,water:'boat',big:.55},
 superbike:{type:'bike',name:'海風重機',label:'SEAWIND',mass:.45,tough:1,max:kmh(158),reverse:kmh(8),accel:11,brake:13,steer:1.42},
 atv:{type:'bike',name:'沙灘車',label:'ATV',mass:.6,tough:1.5,max:kmh(86),reverse:kmh(16),accel:6.8,brake:9,steer:1.7,rough:true},
 comet:{type:'car',name:'流星超跑',label:'COMET',mass:.95,tough:.9,max:kmh(172),reverse:kmh(24),accel:12.4,brake:16,steer:1.45},
 vintage:{type:'car',name:'復古老爺車',label:'CLASSIC',mass:1.2,tough:1.3,max:kmh(96),reverse:kmh(16),accel:4.8,brake:9,steer:1.2},
 ambulance:{type:'car',name:'救護車',label:'AMBULANCE',mass:1.9,tough:1.7,max:kmh(118),reverse:kmh(18),accel:6.4,brake:11,steer:1.2,long:2.0,big:.25,siren:true},
 firetruck:{type:'car',name:'消防車',label:'FIRE',mass:4.6,tough:3.4,max:kmh(96),reverse:kmh(12),accel:3.8,brake:8.5,steer:.8,long:3.7,big:.7,siren:true},
 dumper:{type:'car',name:'砂石車',label:'DUMPER',mass:5.2,tough:3.8,max:kmh(80),reverse:kmh(12),accel:3.0,brake:7.5,steer:.78,long:3.4,big:.7},
 tractor:{type:'car',name:'農用曳引車',label:'TRACTOR',mass:1.7,tough:2.4,max:kmh(38),reverse:kmh(10),accel:3.2,brake:7,steer:1.5,rough:true},
 jetski:{type:'car',name:'水上摩托車',label:'JETSKI',mass:.5,tough:.8,max:kmh(112),reverse:kmh(10),accel:10.5,brake:6,steer:1.5,water:'boat',big:.1},
 balloon:{type:'car',name:'鹿野熱氣球',label:'BALLOON',mass:1.2,tough:1,max:kmh(24),reverse:kmh(8),accel:1.6,brake:2,steer:.5,air:'heli',big:1.6,calm:true},
 jet:{type:'car',name:'信風噴射機',label:'JET',mass:3.4,tough:1.3,max:kmh(396),reverse:0,accel:10.5,brake:10,steer:.8,air:'wing',big:1.9},
 // A regional airliner. Its door is three metres up: steps are wheeled to it, or its own ladder comes down.
 liner:{type:'car',name:'晨嶺區間客機',label:'AIRLINER',mass:9,tough:2.4,max:kmh(430),reverse:0,accel:8.2,brake:9,steer:.55,air:'wing',big:4.1},
 trawler:{type:'car',name:'小管漁船',label:'TRAWLER',mass:4.6,tough:2.6,max:kmh(52),reverse:kmh(14),accel:2.6,brake:4,steer:.62,water:'boat',big:1.5,hull:6.2},
 yacht:{type:'car',name:'白浪遊艇',label:'YACHT',mass:3.8,tough:2,max:kmh(86),reverse:kmh(14),accel:4.4,brake:5,steer:.78,water:'boat',big:1.4,hull:5.6},
 forklift:{type:'car',name:'堆高機',label:'FORKLIFT',mass:1.8,tough:2.2,max:kmh(27),reverse:kmh(20),accel:3.4,brake:8,steer:2.1},
 tug:{type:'car',name:'行李拖車頭',label:'TUG',mass:1.5,tough:1.8,max:kmh(46),reverse:kmh(18),accel:4.4,brake:9,steer:1.8},
 hauler:{type:'car',name:'貨櫃車',label:'HAULER',mass:5.6,tough:3.8,max:kmh(92),reverse:kmh(12),accel:2.8,brake:7.5,steer:.72,long:4.4,big:.9},
 stairs:{type:'car',name:'登機梯車',label:'AIR STAIRS',mass:1.9,tough:1.7,max:kmh(48),reverse:kmh(14),accel:3.6,brake:8,steer:1.15,long:3.0,big:.55},
 // The garrison. What they are armed with is in data/arms.mjs. half: half the width of the body; box: half its length, bumper to bumper.
 tank:{type:'car',name:'鐵犀戰車',label:'TANK',mass:24,tough:15,max:kmh(63),reverse:kmh(32),accel:3.6,brake:12,steer:.92,long:3.42,box:3.5,half:1.70,big:.95,rough:true,tracked:true},
 lynx:{type:'car',name:'石虎裝甲車',label:'LYNX',mass:3.4,tough:4.6,max:kmh(116),reverse:kmh(24),accel:6.0,brake:11.5,steer:1.2,long:2.0,box:2.95,half:1.16,big:.42,rough:true},
 flyfish:{type:'car',name:'飛魚火箭車',label:'FLYFISH',mass:5.4,tough:3.4,max:kmh(92),reverse:kmh(14),accel:3.7,brake:8.5,steer:.82,long:3.0,box:3.9,half:1.18,big:.8,rough:true},
 kite:{type:'car',name:'黑鳶戰鬥機',label:'KITE',mass:3.6,tough:1.7,max:kmh(486),reverse:0,accel:16,brake:12,steer:.8,air:'wing',big:1.95,agile:1.5},
 whale:{type:'car',name:'海翁巡防艇',label:'CUTTER',mass:5.2,tough:4.2,max:kmh(104),reverse:kmh(18),accel:5.4,brake:5,steer:.86,water:'boat',big:1.5,hull:5.9},
 cruiser:{type:'car',name:'巡邏車',label:'PATROL',mass:1.15,tough:1.4,max:kmh(122),reverse:kmh(22),accel:7.4,brake:13,steer:1.4}
};
export const PAINTS=['#5e8790','#cdbf9d','#a9604c','#7f8f84','#d8d3c6','#3d5872','#8f3f45','#c08a3e'];
export const modelOf=v=>MODELS[v?.model]||MODELS[v?.type==='bike'?'scooter':'sedan'];
// A tuned copy is kept with the vehicle until something new is fitted.
export function tuned(v){const q=v?.mods,m=modelOf(v);if(!q)return m;if(v.tune?.of===m)return v.tune;const e=q.engine||0,t=q.tyre||0,a=q.armor||0;return v.tune={...m,of:m,max:m.max*(1+e*.06),accel:m.accel*(1+e*.14),brake:m.brake*(1+t*.12),steer:m.steer*(1+t*.05),tough:m.tough*(1+a*.3),grip:t*.07}}
export function trafficModel(type,random,country=false,extra=false){if(type==='bike'){const r=random();if(extra&&r>.955)return'superbike';return r<.15?'racer':extra&&r<.32?'escooter':extra&&!country&&r<.40?'bicycle':'scooter'}const r=random();if(extra){const q=random();if(q<(country?.30:.10))return'minitruck';if(q>(country?.965:.92))return'bus';if(!country&&q>.895)return'garbage';if(q>.872&&q<=.895)return country?'dumper':q>.884?'ambulance':'vintage';if(country&&q>.845&&q<=.872)return'tractor';if(!country&&q>.862&&q<=.872)return'comet'}if(country&&random()<.16)return'jeep';return r<.55?'sedan':r<.77?'taxi':r<.9?'van':'coupe'}
const OF={tank:['#6b7152'],lynx:['#8a7f5c','#6b7152'],flyfish:['#6b7152'],kite:['#7f8a90'],whale:['#aab3b4'],liner:['#2f7a74','#c8553d','#33557a'],jet:['#3f6f9d','#c23a35','#24493d'],trawler:['#2f6b57','#3f6f9d','#c23a35','#d9a441'],yacht:['#24493d','#3f6f9d','#c8402f'],forklift:['#e8b23a','#d9773f','#4d7f5c'],tug:['#e8b23a','#f1ede2','#d9773f'],hauler:['#c23a35','#2f6b57','#3f6f9d','#d9773f'],stairs:['#f1ede2','#e8b23a','#3f7f86'],ambulance:['#f1ede2'],firetruck:['#c23a35'],dumper:['#d9773f','#2f6db0','#f1ede2','#4d7f5c'],vintage:['#efe6d2','#7fb7a8','#c98f9f','#2f3f52'],comet:['#e8b23a','#c23a35','#d7d8d2','#7a5fa0'],tractor:['#c23a35','#4d7f5c','#2f6db0'],superbike:['#24493d','#c23a35','#d7d8d2','#2f5f86'],bus:['#f1ede2','#3f7f5c','#3f6f9d','#d0563a'],garbage:['#e8c33a'],minitruck:['#2f6db0','#2f6db0','#3a76b4','#f1ede2','#4d7f5c'],bicycle:['#f0a03a'],escooter:['#f1ede2','#7fb7c4','#d8d05a','#333c40','#d98c9c']};
export const paintFor=(model,random)=>OF[model]?OF[model][Math.floor(random()*OF[model].length)]:model==='taxi'?'#e2ac34':model==='cruiser'?'#e6e9e6':PAINTS[Math.floor(random()*PAINTS.length)];
