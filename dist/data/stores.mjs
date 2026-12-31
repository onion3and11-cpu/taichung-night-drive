// What stands behind each shopfront. The sign decides the trade, the trade decides the room and the goods.
// Every shop, brand and book here is made up.
const RULES=[
 ['bank',/銀號/], ['eat',/蛋餅|米糕|麵線/],
 ['supply',/補給/],['moto',/機車|車行|汽修|單車/],['hotel',/旅社|旅店|民宿|飯店|大樓|湯屋|足湯/],['hair',/理髮|髮廊/],['laundry',/洗衣/],['clock',/鐘錶/],
 ['clothes',/西服|布行|皮鞋|選物|眼鏡|文旦布|衝浪/],['book',/書|文具|補習|玩具/],['pharm',/藥/],['photo',/照相|影城|紀念品|行李|遊艇/],['hardware',/五金|水電|電器|鎖|鋼刀|木作|漆器|船具|漁具|潛店|錫藝|玻璃/],
 ['craft',/香舖|燈籠|工坊|手作|布袋戲|風鈴|貝殼|小舖|木雕|鐵花|小棧/],['cafe',/咖啡|茶|豆花|冰|飲|酸梅|椰子|牛奶|酒吧|酒坊|愛玉|果汁|圓仔湯|茶水/],['flower',/花房|果園|果行|番茄|蓮霧|檳榔心|葡萄|花市|蜂蜜/],['conv',/便利|超商|商店|百貨/]
];
export const kindOf=sign=>RULES.find(r=>r[1].test(sign||''))?.[0]||'eat';
export const KINDS={
 bank:{name:'夜行銀號',job:'clerk',tint:'#1f4a3f',line:['號碼牌拿了嗎？拿了就不用排，現在只有你。','錢放這裡，晚上比較好睡。'],plan:'bank'},
 supply:{name:'補給行',job:'worker',tint:'#2f3b3a',line:['要什麼自己看，槍要用兩隻手拿。','先付錢，後說故事。'],plan:'wall'},
 moto:{name:'車行',job:'cook',tint:'#8a3b2c',line:['騎慢一點，輪胎比命便宜。','煞車皮我順便幫你看過了。'],plan:'show'},
 hotel:{name:'旅店',job:'clerk',tint:'#4a3d5c',line:['熱水二十四小時，隔音看緣分。','退房時間是你醒來的時間。'],plan:'desk'},
 hair:{name:'理髮店',job:'cook',tint:'#2f6b6f',line:['剪短一點？大家都這樣說。','這顆頭我有想法。'],plan:'hair'},
 laundry:{name:'洗衣店',job:'clerk',tint:'#3f7fa8',line:['口袋掏過了嗎？','白的跟黑的不要一起洗。'],plan:'laundry'},
 clock:{name:'鐘錶行',job:'clerk',tint:'#6b4a2f',line:['時間我修不了，錶可以。','坐，等一下就天亮了。'],plan:'desk'},
 clothes:{name:'服飾店',job:'clerk',tint:'#a8674a',line:['這件很襯你，真的。','試穿間在後面，鏡子不會騙人。'],plan:'show'},
 book:{name:'書店',job:'clerk',tint:'#3f5f4a',line:['看完要放回原位喔。','這本很多人買，很少人看完。'],plan:'aisle'},
 pharm:{name:'藥局',job:'clerk',tint:'#2f8f86',line:['三餐飯後，不要空腹。','這個傷口……你還好嗎？'],plan:'aisle'},
 photo:{name:'照相館',job:'clerk',tint:'#55606b',line:['下巴收一點，好。','底片現在比較貴。'],plan:'aisle'},
 hardware:{name:'五金行',job:'cook',tint:'#5a6b72',line:['你說的那個，在最裡面那排的上面。','這支用一輩子，不蓋你。'],plan:'wall'},
 craft:{name:'小舖',job:'clerk',tint:'#a83a2f',line:['這個是我自己做的。','帶一個回去送人吧。'],plan:'aisle'},
 cafe:{name:'飲料店',job:'cook',tint:'#5f7a4a',line:['半糖少冰，對不對？','今天的豆子比較酸。'],plan:'tables'},
 flower:{name:'花果行',job:'cook',tint:'#7a9a4f',line:['早上才到的，很新鮮。','送人的話我幫你包。'],plan:'aisle'},
 conv:{name:'便利商店',job:'clerk',tint:'#2f7f5f',line:['歡迎光臨。要加熱嗎？','有會員嗎？'],plan:'aisle'},
 eat:{name:'小吃店',job:'cook',tint:'#b8492f',line:['自己找位子坐，湯自己盛。','小菜在那邊，自己拿。'],plan:'tables'}
};
// Goods on the shelves: ids of things that already exist in the bag.
export const GOODS={
 conv:['riceball','bento','drink','tea','coffee','bandage','snack','torch'],pharm:['bandage','firstaid','medkit','coffee','tea','drink'],
 hardware:['pipe','wrench','axe','baton','repairKit','binoculars','smoke'],craft:['cracker','snack','tea','smoke'],book:['coffee','tea'],photo:['binoculars','flashbang','coffee','drink'],
 flower:['tea','drink','snack','riceball'],laundry:['drink','tea','coffee'],moto:['repairKit','wrench','drink'],cafe:['coffee','tea','drink'],eat:['snack','drink','bento'],
 supply:['baton','pipe','wrench','axe','taser','flare','doubleBarrel','burst','lmg','rocket','binoculars','bandage','medkit','vest','armor','ammoBox','grenade','molotov'],hotel:[],hair:[],clock:[],clothes:[],bank:[]
};
// Dishes eaten at the table. The sign may name the dish; otherwise the house chooses.
const DISH=[[/麵/,'乾麵加滷蛋',70,55],[/肉圓/,'肉圓一碗',55,45],[/便當|飯包/,'排骨便當',95,70],[/飯/,'爌肉飯',75,60],[/雞排|鹹酥/,'大雞排',80,50],[/蛋餅|早餐|餅/,'蛋餅加豆漿',55,45],[/粥/,'鹹粥',60,50],[/湯/,'大碗的湯',65,50],[/海|魚|蝦|蚵|卷/,'今天的海鮮',120,75],[/羊|牛|豬|鴨|雞|肉/,'招牌肉湯',85,60],[/米糕|碗粿|粿|粄/,'米糕配湯',60,50],[/餃/,'水餃十顆',65,52],[/燒烤|串|腸/,'綜合串燒',110,65]];
const CUP=[[/咖啡/,'手沖一杯',90,20,30],[/豆花/,'傳統豆花',45,30,10],[/冰/,'刨冰一大盤',60,30,14],[/酒/,'一小杯高粱',80,10,20],[/茶/,'現泡的茶',50,20,20]];
export const dishOf=(sign,kind)=>{const l=kind==='cafe'?CUP:DISH,d=l.find(d=>d[0].test(sign))||(kind==='cafe'?[0,'店長特調',55,20,16]:[0,'今天的套餐',80,58]);return{name:d[1],cost:d[2],hp:d[3],boost:d[4]||0}};
export const BOOKS=[{skill:'run',title:'《夜跑筆記》'},{skill:'power',title:'《拳頭的道理》'},{skill:'aim',title:'《靜下來的準星》'},{skill:'drive',title:'《山路與煞車》'}];
export const BOOK_COST=[220,480,900],BOOK_XP=170;
export const HOURS=[{to:6.2,name:'等到清晨'},{to:12,name:'等到中午'},{to:18.2,name:'等到傍晚'},{to:23,name:'等到深夜'}];
export const HAIR={m:[['part','旁分'],['buzz','三分頭'],['fade','漸層推剪'],['comb','油頭'],['crop','短瀏海'],['bun','綁起來']],f:[['pony','馬尾'],['bob','鮑伯頭'],['bun','丸子頭'],['long','長直髮'],['wave','大波浪'],['bangs','齊瀏海']]};
export const SPECS=[{id:'glasses',name:'細框眼鏡',cost:380,c1:'#22282b',c2:'#c9d6da'},{id:'shades',name:'深色墨鏡',cost:520,c1:'#14181a',c2:'#20282c'},{id:'phones',name:'頭戴耳機',cost:760,c1:'#c9643a',c2:'#22282b'}];
// What hangs on the walls: [large word, small line, colours].
export const POSTERS={
 bank:[['存進來','被帶走也不會少','#1f4a3f','#f1e6cb'],['夜間營業','白天也開','#d9773f','#fff3da']],
 supply:[['輕聲關門','半夜別吵鄰居','#2f3b3a','#d9a441'],['概不賒帳','問就是沒有','#7a2f2a','#f1e6cb'],['雨天照常營業','晴天看心情','#4a5a4a','#f1e6cb']],
 moto:[['先換機油','再談人生','#8a3b2c','#f3d9a0'],['胎壓三十二','天天要量','#24343a','#d9a441'],['夜路慢騎','家裡有人等','#2f5f86','#f1e6cb']],
 hotel:[['晚安','走廊請小聲','#4a3d5c','#f0dca8'],['早餐六點半','稀飯配醬瓜','#8a4a34','#f1e6cb']],
 hair:[['剪髮 · 洗頭','只要坐下就好','#2f6b6f','#f1e6cb'],['染燙另計','請先問過媽媽','#a8553e','#f7ead0']],
 laundry:[['深淺分開','襪子成雙','#3f7fa8','#f4f6f4'],['烘乾八分鐘','等一下就好','#2f5f86','#f3d9a0']],
 clock:[['今天修 · 後天好','時間不催人','#6b4a2f','#f0dca8'],['慢一分鐘','也沒關係','#3a4a4a','#e8b45c']],
 clothes:[['秋天先到店','顏色比較深','#a8674a','#f7ead0'],['改褲長','當天拿','#2f4f5f','#f1e6cb']],
 book:[['讀完再走','椅子免費','#3f5f4a','#f0dca8'],['週末說書','二樓，七點','#8a3b2c','#f7ead0']],
 pharm:[['多喝水','真的有用','#2f8f86','#f4f6f4'],['早點睡','藥師說的','#3f5f8a','#f3e7c9']],
 photo:[['證件照','十分鐘好','#55606b','#f1e6cb'],['底片到貨','三十六張','#8a3b2c','#f3d9a0']],
 hardware:[['尺寸量兩次','鋸一次','#5a6b72','#f3d9a0'],['鑰匙代打','等一根菸的時間','#7a4a2a','#f1e6cb']],
 craft:[['手工的','難免歪一點','#a83a2f','#f7ead0'],['伴手禮','帶一個走吧','#3f5f4a','#f0dca8']],
 cafe:[['半糖','少冰','#5f7a4a','#f7ead0'],['今日豆單','淺焙 · 帶花香','#4a2c1c','#e8c98a']],
 flower:[['今早到貨','露水還在','#7a9a4f','#fbf6e4'],['送花不必等','生日','#a8506a','#fbeef0']],
 conv:[['第二件半價','飯糰 · 飲料','#2f7f5f','#fff3c4'],['現煮咖啡','全天供應','#6b3f24','#f3d9a0'],['夜班徵人','意者洽櫃檯','#c8553a','#fff6e0']],
 eat:[['小菜自取','醬料在旁邊','#b8492f','#fff0cc'],['湯免費','請自己盛','#2f5f4f','#f7ead0']]
};
