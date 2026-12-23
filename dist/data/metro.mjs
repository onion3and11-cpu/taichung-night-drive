// Operating Green Line station order, checked against TMRT on 2026-10-16.
// Coordinates below describe small game station forecourts, not a geographic survey.
export const METRO_LINE={id:'green',name:'捷運綠線',en:'GREEN LINE',color:'#8bb76b',fare:0};
const names=[
 ['beitun','北屯總站','BEITUN MAIN STATION','北屯區','depot'],
 ['jiushe','舊社','JIUSHE','北屯區','residential'],
 ['songzhu','松竹','SONGZHU','北屯區','transfer'],
 ['siwei','四維國小','SIWEI ELEMENTARY SCHOOL','北屯區','residential'],
 ['chongde','文心崇德','WENXIN CHONGDE','北屯區','avenue'],
 ['zhongqing','文心中清','WENXIN ZHONGQING','北區','avenue'],
 ['wenhua','文華高中','WENHUA SENIOR HIGH SCHOOL','西屯區','residential'],
 ['sakura','文心櫻花','WENXIN YINGHUA','西屯區','avenue'],
 ['cityhall','市政府','TAICHUNG CITY HALL','西屯區','commercial'],
 ['shuiangong','水安宮','SHUI-AN TEMPLE','南屯區','avenue'],
 ['forestpark','文心森林公園','WENXIN FOREST PARK','南屯區','park'],
 ['nantun','南屯','NANTUN','南屯區','avenue'],
 ['fengle','豐樂公園','FENG-LE PARK','南屯區','park'],
 ['daqing','大慶','DAQING','南區','transfer'],
 ['jiuzhangli','九張犁','JIUZHANGLI','南區','fields'],
 ['jiude','九德','JIUDE','烏日區','residential'],
 ['wuri','烏日','WURI','烏日區','oldtown'],
 ['hsr','高鐵臺中站','HSR TAICHUNG STATION','烏日區','terminal']
];
export const METRO_STATIONS=names.map(([key,name,en,district,theme],order)=>{
 const x=key==='hsr'?4822:9000+order*600,z=72,transfer=key==='songzhu'?'rail-songzhu':key==='daqing'?'rail-daqing':key==='hsr'?'rail-wuri':null;
 return{id:'green-'+key,key,name,en,district,theme,order,code:order===0?'103a':String(102+order),line:'green',region:key==='hsr'?'wuri':'green-'+key,x,z,yaw:Math.PI/2,transfer,level:order===0||order===17?'ground':'elevated',desc:transfer?'轉乘臺鐵'+(key==='hsr'?'新烏日站 · 高鐵臺中站（高鐵暫不開放）':name+'站'):name==='烏日'?'此站不能站內轉乘臺鐵；請至高鐵臺中站':district+' · 綠線站前廣場',entry:{x:x+2.5,z,yaw:Math.PI/2}};
});
export const LEGACY_METRO_IDS=['station','jiguang','minzu','sanmin'];
export const metroParts=s=>[
 {x:s.x-1.12,z:s.z,w:.16,d:2.5,y:0,h:2.65,camera:true,layer:'metro'},
 ...[-1,1].map(side=>({x:s.x,z:s.z+side*1.22,w:2.4,d:.14,y:0,h:2.65,camera:true,layer:'metro'})),
 {x:s.x,z:s.z,w:2.65,d:2.7,y:2.65,h:.2,solid:false,camera:true,layer:'ceiling'}
];
