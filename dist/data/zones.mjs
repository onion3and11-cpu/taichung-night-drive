export const WORLD_BOUNDS={minX:-880,maxX:100,minZ:-270,maxZ:305};
export const ZONES=[
 {id:'station',name:'中區 · 臺中車站',en:'TAICHUNG STATION',theme:'station',bounds:[-65,100,75,240],buildingSet:'brick_arcade',roadSet:'old_city',lighting:'#ffc786',trafficDensity:.65,pedestrianDensity:.55,signageStyle:'traditional',ambient:'rail',vegetation:'small_tree',palette:['#b37d62','#c7b297','#a39686','#d1b99a']},
 {id:'park',name:'北區 · 臺中公園',en:'TAICHUNG PARK',theme:'park',bounds:[-190,-25,-78,75],buildingSet:'park_edge',roadSet:'park_lane',lighting:'#e1cba0',trafficDensity:.25,pedestrianDensity:.35,signageStyle:'park',ambient:'nature',vegetation:'large_canopy',palette:['#91977b','#c6bc9e','#a39e83']},
 {id:'yizhong',name:'北區 · 一中街',en:'YIZHONG STREET',theme:'market',bounds:[-205,-30,-255,-78],buildingSet:'student_shop',roadSet:'narrow_commercial',lighting:'#ffdbb1',trafficDensity:.5,pedestrianDensity:1,signageStyle:'student',ambient:'market',vegetation:'sparse',palette:['#b8aba0','#b8ad99','#9b9f98','#b79483']},
 {id:'fengjia',name:'西屯 · 逢甲',en:'FENGJIA NIGHT MARKET',theme:'market',bounds:[-875,-650,-255,-90],buildingSet:'night_market',roadSet:'narrow_commercial',lighting:'#ffd6a2',trafficDensity:.5,pedestrianDensity:1,signageStyle:'nightmarket',ambient:'market',vegetation:'sparse',palette:['#b7a089','#968a7d','#c0b19b','#a89080']},
 {id:'greenway',name:'西區 · 草悟道',en:'CALLIGRAPHY GREENWAY',theme:'green',bounds:[-465,-260,123,285],buildingSet:'cafe_gallery',roadSet:'greenway',lighting:'#eadfb8',trafficDensity:.4,pedestrianDensity:.65,signageStyle:'gallery',ambient:'nature',vegetation:'avenue',palette:['#d0c8b5','#a1a797','#c3bca9','#b5b7a8']},
 {id:'opera',name:'西屯 · 國家歌劇院',en:'NATIONAL TAICHUNG THEATER',theme:'opera',bounds:[-720,-530,135,285],buildingSet:'cultural',roadSet:'wide_boulevard',lighting:'#ffdda9',trafficDensity:.45,pedestrianDensity:.4,signageStyle:'minimal',ambient:'plaza',vegetation:'sculptural',palette:['#ddd6c5','#b9c5bc','#99adae']},
 {id:'maple',name:'西屯 · 秋紅谷',en:'MAPLE GARDEN',theme:'park',bounds:[-835,-640,-80,72],buildingSet:'landscape',roadSet:'wide_boulevard',lighting:'#c1d6c8',trafficDensity:.5,pedestrianDensity:.35,signageStyle:'park',ambient:'nature',vegetation:'maple',palette:['#8b9f98','#c8bca4','#90a4a2']},
 {id:'district7',name:'西屯 · 七期',en:'DISTRICT SEVEN',theme:'modern',bounds:[-875,-520,-90,300],buildingSet:'glass_towers',roadSet:'wide_boulevard',lighting:'#bbd8ee',trafficDensity:.8,pedestrianDensity:.3,signageStyle:'minimal',ambient:'avenue',vegetation:'avenue',palette:['#607b87','#748c93','#8e9f9f','#506674']},
 {id:'west',name:'西區 · 臺灣大道',en:'TAIWAN BOULEVARD',theme:'commercial',bounds:[-520,-235,-260,300],buildingSet:'mixed_commercial',roadSet:'boulevard',lighting:'#e4dcc5',trafficDensity:.85,pedestrianDensity:.5,signageStyle:'commercial',ambient:'avenue',vegetation:'avenue',palette:['#a9aeaa','#b7b0a1','#91a3a0','#c0b5a6']},
 {id:'central',name:'中區 · 老城',en:'CENTRAL / OLD TOWN',theme:'old',bounds:[-235,100,-270,305],buildingSet:'old_arcade',roadSet:'old_city',lighting:'#ffcc91',trafficDensity:.65,pedestrianDensity:.7,signageStyle:'traditional',ambient:'city',vegetation:'small_tree',palette:['#c3ad91','#b39279','#a19c90','#cbb79c']}
];
export function zoneAt(x,z){return ZONES.find(v=>x>=v.bounds[0]&&x<=v.bounds[1]&&z>=v.bounds[2]&&z<=v.bounds[3])||ZONES[8]}
export const QUALITY=[
 {name:'低',fine:0,view:245,high:105,medium:180,chunks:16,traffic:14,pedestrians:26,pixelRatio:1,shadows:false,lights:3,rain:380},
 {name:'中',fine:46,view:365,high:145,medium:245,chunks:26,traffic:25,pedestrians:48,pixelRatio:1.5,shadows:true,lights:5,rain:650},
 {name:'高',fine:68,view:495,high:195,medium:340,chunks:38,traffic:38,pedestrians:72,pixelRatio:1.8,shadows:true,lights:7,rain:1000}
];
