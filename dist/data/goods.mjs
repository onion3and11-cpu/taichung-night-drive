// Things that are bought, found or given, beyond the first set. Weapons with a price are not owned from the start.
export const NEW_ITEMS={
 baton:{name:'伸縮警棍',kind:'melee',range:2.2,damage:36,cool:.42,price:900,size:1.5},
 pipe:{name:'鐵水管',kind:'melee',range:2.6,damage:44,cool:.7,price:350,size:2},
 wrench:{name:'活動扳手',kind:'melee',range:1.9,damage:48,cool:.6,price:500,size:1.5},
 axe:{name:'消防斧',kind:'melee',range:2.5,damage:74,cool:.98,price:2200,size:3},
 taser:{name:'電擊槍',kind:'gun',range:13,damage:6,cool:1.1,mag:2,reload:1.6,price:1800,size:1.5},
 doubleBarrel:{name:'雙管獵槍',kind:'gun',range:24,damage:120,cool:.34,mag:2,reload:1.9,price:3200,size:4},
 burst:{name:'三發點放步槍',kind:'gun',range:130,damage:34,cool:.46,mag:30,reload:2,price:6800,size:5},
 lmg:{name:'輕機槍',kind:'gun',range:120,damage:28,cool:.095,mag:75,reload:3.8,price:12800,size:7},
 flare:{name:'信號槍',kind:'gun',range:80,damage:20,cool:1.2,mag:1,reload:1.5,price:1500,size:1.5},
 rocket:{name:'煙火發射筒',kind:'gun',range:150,damage:0,cool:1.4,mag:1,reload:2.6,price:18800,size:8},
 grenade:{name:'手榴彈',kind:'throw',size:.5},
 molotov:{name:'燃燒瓶',kind:'throw',size:.5},
 flashbang:{name:'閃光彈',kind:'throw',size:.5},
 repairKit:{name:'修車工具箱',kind:'repair',amount:60,size:3},
 binoculars:{name:'望遠鏡',kind:'tool',price:600,size:1},
 coffee:{name:'黑咖啡',kind:'stamina',amount:100,size:.5},
 riceball:{name:'飯糰',kind:'heal',amount:30,size:.5},
 bento:{name:'排骨便當',kind:'heal',amount:60,size:1}
};
// One speciality for each of the 22 counties and cities: sold only there, carried anywhere.
const L=(id,county,name,amount,cost,note,shape,c1,c2,extra={})=>({id:'local_'+id,county,name,amount,cost,note,shape,c1,c2,...extra});
export const LOCAL=[
 L('taichung','臺中市','太陽餅',35,60,'酥皮、麥芽，配茶剛好','cake','#e3b266','#c8402f'),
 L('taipei','臺北市','胡椒餅',40,70,'炭爐裡剛鏟起來','cake','#c98a48','#7a4a2a'),
 L('newtaipei','新北市','九份芋圓',35,60,'冷熱都行，嚼十下','bowl','#b79ac8','#e8b45c'),
 L('keelung','基隆市','鼎邊趖',40,65,'鍋邊刮下來的米皮','bowl','#efe6d2','#d8694c'),
 L('taoyuan','桃園市','大溪豆干',30,50,'滷到發黑才算數','bag','#6b4226','#d9a441'),
 L('hsinchucity','新竹市','貢丸湯',40,60,'掉到地上會彈起來','bowl','#e8dcc4','#b8ad98'),
 L('hsinchu','新竹縣','柿餅',30,60,'九降風吹出來的甜','cake','#d9773f','#f3e7c9'),
 L('miaoli','苗栗縣','客家擂茶',35,70,'自己磨的比較香','cup','#8fa35a','#f0e4c6',{boost:18}),
 L('changhua','彰化縣','彰化肉圓',45,65,'炸的，不要跟人家說蒸的','bowl','#e9d9b4','#a83a30'),
 L('nantou','南投縣','紹興香腸',40,70,'埔里的酒，很香','stick','#a5382c','#d98f6f'),
 L('yunlin','雲林縣','古坑咖啡',20,80,'山上種的，30 秒跑不累','cup','#3a241a','#efe6d2',{boost:30}),
 L('chiayicity','嘉義市','火雞肉飯',55,70,'雞油一定要淋下去','bowl','#f1ece0','#c9913f'),
 L('chiayi','嘉義縣','阿里山高山茶',25,120,'喝一口就清醒','cup','#c9b25a','#efe6d2',{boost:25}),
 L('tainan','臺南市','擔仔麵',45,60,'小碗才是正統，所以要吃兩碗','bowl','#e3b266','#c8402f'),
 L('kaohsiung','高雄市','木瓜牛奶',40,60,'大杯，冰的','cup','#f2a65a','#efe6d2'),
 L('pingtung','屏東縣','東港雙糕潤',35,60,'黑白兩層，黏牙','cake','#3a2a22','#f1ece0'),
 L('yilan','宜蘭縣','三星蔥餅',45,60,'蔥比餅多','cake','#d9b36a','#5f8f4a'),
 L('hualien','花蓮縣','花蓮麻糬',35,60,'紅豆、芝麻、花生','bag','#d98c9c','#f1ece0'),
 L('taitung','臺東縣','釋迦',45,80,'一瓣一瓣剝，手會黏','fruit','#8fae6a','#4f6b3a'),
 L('penghu','澎湖縣','黑糖糕',40,60,'坐飛機一定要帶一盒','cake','#4a2c1c','#e8c37d'),
 L('kinmen','金門縣','金門貢糖',30,70,'一咬就散，慢慢吃','bag','#e8c37d','#c8402f'),
 L('lienchiang','連江縣','馬祖老酒麵線',50,90,'暖到腳底','bowl','#b8492f','#efe0c0')
];
for(const f of LOCAL)NEW_ITEMS[f.id]={name:f.name,kind:'heal',amount:f.amount,size:.5,local:f.county,...(f.boost?{boost:f.boost}:{})};
export const localOf=county=>LOCAL.find(f=>f.county===county);
// How much room things take in the bag. Loose rounds take none.
const SIZE={gun:4,melee:2,heal:.5,armor:2,stamina:.5,ammo:1,tool:.5,throw:.5,repair:3},ONE={fist:0,phone:0,pistol:2,heavyPistol:2.5,revolver:2,compact:1.5,smg:3,microSmg:2.5,rifle:5,carbine:4,shotgun:5,autoShotgun:5,marksman:5.5,sniper:6,knife:1,hammer:2.5,machete:2,vest:1.5,armor:3,medkit:1.5,firstaid:1};
export const sizeOf=(id,i)=>i.size??ONE[id]??SIZE[i.kind]??1;
export const BAGS=[{id:0,name:'舊後背包',room:160,cost:0,note:'從第一天背到現在'},{id:1,name:'登山大背包',room:210,cost:2400,note:'多五十格，腰帶會幫忙撐'},{id:2,name:'三鐵裝備袋',room:280,cost:7800,note:'什麼都塞得下'}];
