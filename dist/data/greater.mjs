import {DISTRICT_CONFIG,DISTRICT_ROADS,DISTRICT_ZONES} from './centralDistrict.mjs';
import {WEST_BOUNDS,WEST_ROADS,WEST_PATHS,WEST_LANDMARKS,WEST_SPAWNS,WEST_SIGNS,PADS,westZoneAt,pathAt,onPad,waterAt} from './west.mjs';
// Greater Taichung, compressed: real place names inspire an original, connected game map.
// North is -z and west is -x. The old-town streets keep their coordinates, so saves and missions stay valid.
export const CITY_BOUNDS={minX:-1720,maxX:98,minZ:-496,maxZ:310};
export const GREATER_BOUNDS={minX:WEST_BOUNDS.minX,maxX:98,minZ:WEST_BOUNDS.minZ,maxZ:WEST_BOUNDS.maxZ};
export const GREATER_AREAS=[CITY_BOUNDS,WEST_BOUNDS];
const byId=id=>DISTRICT_ROADS.find(r=>r.id===id),road=(id,name,axis,fixed,start,end,width=16,extra={})=>({id,name,axis,fixed,start,end,width,sidewalk:width<13?3.2:width>=20?4.4:3.8,lanes:width>=24?4:2,type:width>=24?'boulevard':'street',speed:30,...extra});
export const GREATER_ROADS=[
 {...byId('taiwan1'),start:-730},byId('jianguo'),{...byId('jiguang'),start:0},{...byId('zhongshan'),start:-730},
 {...byId('minzu'),start:0},{...byId('sanmin'),start:0},{...byId('ziyou'),start:0},{...byId('gongyuan'),start:-730},
 road('taiwan2','臺灣大道二段','x',100,-1700,-730,26,{speed:38}),road('gongyi','公益路','x',212,-1700,-730,16),
 road('shuangshi','雙十路','z',-128,-478,0,14),road('yucai','育才街','z',-325,-478,0,14),road('sanmin3','三民路三段','z',-545,-478,0,18),road('wuquan','五權路','z',-730,-478,0,18),
 road('jingwu','精武路','x',-215,-900,-128,16),road('yizhong','一中街','x',-335,-545,-325,11,{speed:14}),road('jianxing','健行路','x',-440,-900,-128,16),
 road('yingcai','英才路','z',-900,-478,300,18),road('meicun','美村路','z',-1115,-150,300,16),road('huilai','惠來路','z',-1335,-478,300,22),road('henan','河南路','z',-1570,-478,300,20),
 road('xitun','西屯路','x',-150,-1700,-900,18,{speed:32}),road('fuxing','福星路','x',-400,-1700,-1335,16),road('wenhua','文華路','z',-1455,-400,-150,11,{speed:14}),
 ...WEST_ROADS
];
const spot=(id,name,x,z,modelX,modelZ,w,d,kind,desc,story,food=null)=>({id,name,x,z,modelX,modelZ,w,d,kind,desc,story,food,city:true});
export const CITY_LANDMARKS=[
 spot('park','臺中公園',-226,-23,-226,-108,174,174,'cityPark','湖心亭、垂榕與環湖步道。','湖面剛好放得下兩座亭子的倒影。阿夜小時候在這裡學騎腳踏車，摔進過湖裡一次。'),
 spot('yizhong','一中街',-435,-324.4,-435,-304,196,44,'cityLane','補習班樓下，飲料店比書店多。','補習班九點半下課，整條街會突然多出一千個人，每個人手上都有一杯紅茶。','珍珠紅茶'),
 spot('greenway','草悟道',-1007,123,-1007,158,188,76,'cityGreen','兩排老樹夾著一條長長的草皮。','白天有人曬書，晚上有人拉琴。車不能開進來，所以這裡聽得見樹。','手沖咖啡'),
 spot('maple','秋紅谷',-1452,76,-1452,-25,202,206,'cityMaple','比馬路低一層的水景公園。','整座公園往下陷，走到水邊時，臺灣大道的車聲就只剩一半。'),
 spot('opera','國家歌劇院',-1452,124,-1452,160,200,76,'cityOpera','曲牆與孔洞組成的巨大洞窟。','沒有一面牆是直的。小蔓說，她的電臺訊號在這裡會繞三圈才出去。'),
 spot('district7','七期',-1225,75,-1225,-25,186,206,'cityTowers','玻璃帷幕大樓與寬闊街角。','九局隊的帳，最後都算到這幾棟樓裡。燈亮到最晚的那一層，沒有掛招牌。'),
 spot('fengjia','逢甲夜市',-1447.3,-380,-1455,-275,206,224,'cityMarket','攤車排成長龍，走一圈要半小時。','老葉的規矩：在逢甲載客不找零，因為客人手上一定有吃的。','大腸包小腸'),
 ...WEST_LANDMARKS
];
const zone=(id,name,en,bounds,theme,ambient,pedestrianDensity=.6,trafficDensity=.65)=>({id,name,en,bounds,theme,ambient,lighting:'#ffdcaa',pedestrianDensity,trafficDensity});
export const GREATER_ZONES=[DISTRICT_ZONES[0],
 zone('park','北區 · 臺中公園','TAICHUNG PARK',[-322,-132,-212,-4],'park','nature'),
 zone('yizhong','北區 · 一中街','YIZHONG STREET',[-560,-318,-450,-212],'market','market',1,.4),
 zone('north','北區 · 健行路','NORTH DISTRICT',[-900,98,-496,-4],'old','city'),
 zone('fengjia','西屯 · 逢甲','FENGJIA',[-1572,-1330,-496,-150],'market','market',1,.5),
 zone('opera','西屯 · 國家歌劇院','OPERA HOUSE',[-1572,-1330,112,212],'modern','plaza'),
 zone('maple','西屯 · 秋紅谷','MAPLE GARDEN',[-1572,-1330,-150,100],'park','nature'),
 zone('seventh','西屯 · 七期','DISTRICT SEVEN',[-1720,-1112,-150,310],'modern','avenue',.4,.9),
 zone('greenway','西區 · 草悟道','CALLIGRAPHY GREENWAY',[-1112,-900,96,214],'green','nature'),
 zone('xitun','西屯 · 西屯路','XITUN',[-1720,-900,-496,-140],'commercial','avenue'),
 zone('west','西區 · 臺灣大道二段','WEST DISTRICT',[-1112,-732,-150,310],'commercial','avenue',.5,.85),
 ...DISTRICT_ZONES.slice(1).map(z=>({...z,bounds:[Math.max(-732,z.bounds[0]),z.bounds[1],z.bounds[2],z.bounds[3]]}))
];
export const greaterZoneAt=(x,z)=>westZoneAt(x,z)||GREATER_ZONES.find(a=>x>=a.bounds[0]&&x<=a.bounds[1]&&z>=a.bounds[2]&&z<=a.bounds[3])||GREATER_ZONES.at(-1);
export const CITY_SIGNS=['補習班','下課紅茶','有點甜','青春茶社','白日選物','夜讀書屋','巷口雞排','學生眼鏡','綠廊咖啡','木日書屋','慢慢烘焙','光庭飯店','雲頂大樓','福星飯館','阿月地瓜球','逢夜茶事','炭火香腸','手作蛋餅','骰子小舖','暖心豆花'];
export const signPoolFor=(x,z)=>{if(x<-1740)return WEST_SIGNS;const id=greaterZoneAt(x,z).id;return id==='yizhong'?CITY_SIGNS.slice(0,8):id==='greenway'||id==='west'?['綠廊咖啡','木日書屋','慢慢烘焙','白日選物','光庭飯店','日日花房','老屋咖啡']:id==='fengjia'||id==='xitun'?CITY_SIGNS.slice(13):['seventh','opera','maple'].includes(id)?['光庭飯店','雲頂大樓','綠廊咖啡','日日花房']:null};
export const GREATER_CONFIG={...DISTRICT_CONFIG,id:'greater-v1',bounds:GREATER_BOUNDS,areas:GREATER_AREAS,cityBounds:CITY_BOUNDS,roads:GREATER_ROADS,paths:WEST_PATHS,pads:PADS,waterAt,landmarks:[...DISTRICT_CONFIG.landmarks,...CITY_LANDMARKS],zoneAt:greaterZoneAt,cityLots:CITY_LANDMARKS,signPoolFor,
 roadTest:p=>!!(p.x<-1900&&(pathAt(p.x,p.z)||onPad(p.x,p.z)))||GREATER_ROADS.some(r=>p[r.axis]>=r.start&&p[r.axis]<=r.end&&Math.abs(p[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2),
 safeSpawns:[...DISTRICT_CONFIG.safeSpawns,{id:'park',x:-215,z:9.8,yaw:-Math.PI/2},{id:'yizhong',x:-555.5,z:-300,yaw:0},{id:'greenway',x:-1007,z:115,yaw:-Math.PI/2},{id:'seventh',x:-1225,z:85,yaw:-Math.PI/2},{id:'fengjia',x:-1455,z:-410,yaw:-Math.PI/2},...WEST_SPAWNS]};
