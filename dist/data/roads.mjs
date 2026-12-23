const road=(id,name,axis,fixed,start,end,width,lanes,zone,speed=32)=>({id,name,axis,fixed,start,end,width,lanes,zone,speed,type:width>=28?'boulevard':width<=12?'lane':'street',sidewalk:width>=28?5:3,traffic:true,pedestrians:true});
export const ROAD_DATA=[
 road('taiwan1','臺灣大道一段','x',100,-235,0,26,4,'central',32),
 road('taiwan2','臺灣大道二段','x',100,-520,-235,32,4,'west',40),
 road('taiwan3','臺灣大道三段','x',100,-850,-520,38,6,'district7',40),
 road('jianguo','建國路','z',0,-60,270,18,2,'station'),
 road('sanmin','三民路','z',-100,-235,270,18,2,'central',28),
 road('zhonghua','中華路','z',-235,-235,270,18,2,'central',28),
 road('yingcai','英才路','z',-300,-60,270,20,2,'west'),
 road('meicun','美村路','z',-460,-235,270,22,2,'west'),
 road('huilai','惠來路','z',-600,-235,270,30,4,'district7'),
 road('henan','河南路','z',-800,-235,270,28,4,'district7'),
 road('xitun','西屯路','x',-60,-850,0,22,2,'west',30),
 road('gongyi','公益路','x',270,-850,0,24,2,'west'),
 road('yizhong','一中街','x',-180,-235,-100,11,2,'yizhong',12),
 road('fuxing','福星路','x',-180,-850,-600,17,2,'fengjia',18),
 road('wenhua','文華路','z',-700,-235,-60,11,2,'fengjia',12)
];
export function roadPoint(r,t){return r.axis==='x'?{x:t,z:r.fixed}:{x:r.fixed,z:t}}
export function onRoad(p,padding=0){return ROAD_DATA.some(r=>{const t=p[r.axis],side=p[r.axis==='x'?'z':'x'];return t>=r.start-1&&t<=r.end+1&&Math.abs(side-r.fixed)<=r.width/2+padding})}
