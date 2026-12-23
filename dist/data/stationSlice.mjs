// This phase deliberately stops at the station block and the first short section of the boulevard.
export const SLICE_BOUNDS={minX:-367,maxX:98,minZ:42,maxZ:250};
export const SLICE_ROADS=[
 {id:'taiwan1',name:'臺灣大道一段',axis:'x',fixed:100,start:-360,end:0,width:24,sidewalk:4,lanes:4,type:'boulevard',speed:30},
 {id:'jianguo',name:'建國路',axis:'z',fixed:0,start:48,end:244,width:18,sidewalk:3.6,lanes:2,type:'street'},
 {id:'jiguang',name:'繼光街',axis:'z',fixed:-128,start:48,end:238,width:12,sidewalk:3.4,lanes:2,type:'street'},
 {id:'zhongshan',name:'中山路',axis:'x',fixed:212,start:-185,end:0,width:16,sidewalk:3.6,lanes:2,type:'street'}
];
export const SLICE_LANDMARKS=[{id:'station',name:'臺中火車站',x:34,z:155,modelX:49,modelZ:189,w:65,d:32,kind:'station',zone:'station',food:null,desc:'紅磚、白色飾帶、拱窗與中央鐘塔。',story:'以臺中舊站的紅磚、白色水平飾帶與中央鐘塔為核心，重建這一段老城街景。街道距離與配置經過遊戲化調整。'}];
export const SLICE_START={x:23,z:144,yaw:0};
export const SLICE_PEDESTRIAN_ROUTES=[[{x:18,z:155},{x:18,z:164},{x:27,z:167},{x:36,z:165},{x:36,z:156},{x:27,z:154}]];
export const SLICE_SAFE=[{...SLICE_START,id:'station'},{id:'boulevard',x:-60,z:114,yaw:-Math.PI/2}];
export const FICTIONAL_SIGNS=['站前機車行','民生鐘錶','建國五金行','老街米食','日光洗衣店','中城文具','東華西服','青禾藥局','巷口紅茶','日常便利店','阿川麵店','南方旅社','大同布行','晴日照相館','金禾餅舖','老屋咖啡','瑞成鎖印','永安電器','榕樹下豆花','新光眼鏡','中城旅店','建國早餐','白鷺書房','順發水電','手作皮鞋','街角理髮','暖食小館','日日花房'];
export const SLICE_SIGNS=['民族路','三民路','自由路','公園路','建國路','繼光街','中山路','機車停等區','站前試行區','路段暫停開放',...FICTIONAL_SIGNS,'臺中驛','售票口','出入口','TAICHUNG 1917','臺中車站公車站','往第一月台'];
export const SLICE_ZONES=[
 {id:'station',name:'臺中車站 · 站前廣場',en:'TAICHUNG STATION',bounds:[8,98,117,250],theme:'station',ambient:'rail',lighting:'#ffdda9'},
 {id:'central',name:'中區 · 臺灣大道一段',en:'CENTRAL / STATION BLOCK',bounds:[-367,98,42,250],theme:'old',ambient:'city',lighting:'#ffdcaa'}
];
export const sliceZoneAt=(x,z)=>SLICE_ZONES.find(zon=>x>=zon.bounds[0]&&x<=zon.bounds[1]&&z>=zon.bounds[2]&&z<=zon.bounds[3])||SLICE_ZONES[1];
export const sliceRoadTest=p=>SLICE_ROADS.some(r=>p[r.axis]>=r.start&&p[r.axis]<=r.end&&Math.abs(p[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2);
export const SLICE_CONFIG={id:'station-v1',bounds:SLICE_BOUNDS,start:SLICE_START,landmarks:SLICE_LANDMARKS,safeSpawns:SLICE_SAFE,missions:[],population:'station',populationSettings:{vehicles:3,pedestrians:10,traffic:[1,2,3],people:[5,8,10]},pedestrianRoutes:SLICE_PEDESTRIAN_ROUTES,roadTest:sliceRoadTest,roads:SLICE_ROADS,zoneAt:sliceZoneAt};
