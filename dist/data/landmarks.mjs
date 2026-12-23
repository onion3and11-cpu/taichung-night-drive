export const LANDMARKS=[
 {id:'station',name:'臺中火車站',x:30,z:154,modelX:48,modelZ:187,w:65,d:39,kind:'station',zone:'station',food:null,desc:'紅磚、白色飾帶與中央鐘樓。從百年車站開始，沿臺灣大道往西。',story:'這裡以舊臺中車站的紅磚與鐘樓為靈感；城市距離經過遊戲化壓縮。'},
 {id:'park',name:'臺中公園',x:-155,z:48,modelX:-155,modelZ:5,w:60,d:66,kind:'park',zone:'park',food:null,desc:'沿步道尋找湖心亭，看看相連的兩座紅色亭頂。',story:'日月湖上的雙亭，是臺中公園很有辨識度的輪廓。'},
 {id:'yizhong',name:'一中街',x:-163,z:-167,modelX:-162,modelZ:-205,w:44,d:18,kind:'yizhong',zone:'yizhong',food:'紅茶',desc:'學生、小吃與窄店面。停下車，走進招牌之間。',story:'一中商圈以學生生活、小吃與服飾店面為這段城市旅程換了節奏。'},
 {id:'greenway',name:'草悟道',x:-373,z:161,modelX:-375,modelZ:207,w:96,d:68,kind:'greenway',zone:'greenway',food:'咖啡',desc:'離開車流，走進林蔭與咖啡店旁的綠帶。',story:'以草悟道的線性綠地與藝文街區為靈感，讓步行成為這一站的主角。'},
 {id:'district7',name:'七期',x:-548,z:125,modelX:-548,modelZ:163,w:30,d:32,kind:'tower',zone:'district7',food:null,desc:'抬頭看玻璃帷幕。道路、人行道與天際線都變得更開闊。',story:'從中區密集街屋到七期的高樓與寬路，這座城市呈現不同的尺度。'},
 {id:'opera',name:'國家歌劇院',x:-677,z:181,modelX:-678,modelZ:224,w:80,d:56,kind:'opera',zone:'opera',food:null,desc:'在前廣場觀察曲面與洞窟般的入口，留下城市印記。',story:'伊東豊雄的設計以曲牆與洞窟構成流動空間。本模型保留有機孔洞與大面玻璃的意象。'},
 {id:'maple',name:'秋紅谷',x:-736,z:56,modelX:-740,modelZ:9,w:81,d:63,kind:'maple',zone:'maple',food:null,desc:'走到水景前，在高樓之間尋找綠意。',story:'在高樓之間留出水與綠意，這裡是從七期前往逢甲途中安靜的一站。'},
 {id:'fengjia',name:'逢甲夜市',x:-742,z:-167,modelX:-746,modelZ:-209,w:67,d:20,kind:'nightmarket',zone:'fengjia',food:'大腸包小腸',desc:'紅黃招牌、攤車與人潮。熄火下車，再開始逛夜市。',story:'逢甲的趣味集中在第一層店面、食物與街角；這裡採用虛構店名呈現夜市氣氛。'}
];
export const SAFE_SPAWNS=LANDMARKS.filter(l=>['station','park','greenway','opera','fengjia'].includes(l.id)).map(l=>({id:l.id,x:l.x,z:l.z,yaw:0}));
export const START={x:23,z:144,yaw:0};
export const RESERVES=LANDMARKS.map(l=>({id:l.id,x:l.modelX,z:l.modelZ,w:l.w+16,d:l.d+16}));
