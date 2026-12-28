// What is built into which vehicle, and where the moving pieces are joined on. Metres and seconds; x left, y up, z ahead.
// ring: centre of the mount on the hull. pin: the hinge the barrel lifts about, seen from the ring.
export const MOUNT={tank:{ring:[0,1.52,-.12],pin:[0,.44,1.30]},lynx:{ring:[0,2.14,-.62],pin:[0,.52,.02]},flyfish:{ring:[0,1.40,-1.98],pin:[0,.60,-.52]},whale:{ring:[0,1.92,3.70],pin:[0,.50,.22]},firetruck:{ring:[0,3.02,2.62],pin:[0,.28,0]}};
export const POD={cols:6,rows:3,px:.315,py:.315,long:2.7};
export const RAILS=[[3.10,1.50,-.75],[-3.10,1.50,-.75],[4.35,1.56,-1.30],[-4.35,1.56,-1.30]];
// how: gun (stream of bullets, gets hot), shell (one heavy round, then reload), salvo (rockets that arc over), missile (locks on), water.
// first: ready as soon as one gets in. slew: how fast the mount turns, radians a second. bore: mouth of the barrel, seen from the pin.
// view: how much lower the vehicle sits in the picture. down, up: how far the barrel goes, in radians (.35 is 20 degrees, .61 is 35, .87 is 50).
// own: lifts by itself; the big gun beside it stays within its own reach. direct: what a round does to the thing it strikes, blast included.
const w=o=>Object.freeze({view:.35,down:-.12,up:.35,range:400,...o});
export const ARMS=Object.freeze({
 heli:[w({id:'nose',how:'gun',name:'蜂鳥機砲',label:'機砲',x:0,y:.40,z:3.10,view:1,down:-.95,up:.61,range:420,damage:24,every:.075,tilt:true})],
 jet:[w({id:'nose',how:'gun',name:'長尾機砲',label:'機砲',x:0,y:.88,z:6.75,view:.4,down:-.10,up:.10,range:620,damage:30,every:.06,tilt:false})],
 tank:[w({id:'gun',how:'shell',name:'鐵犀戰車砲',label:'戰車砲',first:true,slew:1.5,bore:[0,0,5.30],down:-.14,up:.34,speed:170,range:420,every:2.4,power:2.2,direct:420,size:1.15,shake:.85,kick:.95,view:.42}),
  w({id:'coax',how:'gun',name:'同軸機槍',label:'機槍',first:true,slew:1.5,bore:[-.27,.02,.90],down:-.14,up:.87,own:true,range:300,damage:24,every:.08,hot:1/90,view:.42})],
 lynx:[w({id:'gatling',how:'gun',name:'石虎加特林',label:'加特林',first:true,slew:3.6,bore:[0,0,1.74],down:-.30,up:.90,range:380,damage:20,every:.03,hot:1/150,spool:.45,view:.42})],
 flyfish:[w({id:'salvo',how:'salvo',name:'飛魚連發火箭',label:'火箭',first:true,slew:1.5,bore:[0,.60,2.25],down:.10,up:.95,pitch:.62,near:32,range:340,every:.15,count:18,reload:8,power:1,direct:180,size:1,view:1.15})],
 kite:[w({id:'missile',how:'missile',name:'黑鳶追蹤導彈',label:'導彈',first:true,range:760,cone:.24,lock:.75,every:.55,count:4,reload:4.5,power:1.8,direct:420,size:1.1,view:.35,x:0,y:1.5,z:4}),
  w({id:'nose',how:'gun',name:'黑鳶機砲',label:'機砲',first:true,x:0,y:1.52,z:6.7,range:680,damage:32,every:.048,tilt:false,view:.35})],
 whale:[w({id:'gun',how:'shell',name:'海翁快砲',label:'快砲',first:true,slew:2.4,bore:[0,0,2.46],down:-.16,up:.80,speed:150,range:420,every:.62,power:.9,direct:190,size:.8,shake:.22,kick:.5,view:.55})],
 firetruck:[w({id:'water',how:'water',name:'消防水砲',label:'水砲',slew:2.6,bore:[0,.02,1.20],down:-.55,up:.95,speed:27,range:46,view:.45})]
});
export const armsOf=v=>v&&Object.hasOwn(ARMS,v.model)?ARMS[v.model]:null;
// Vehicles of the garrison. Driving one off is noticed at once.
export const ARMY=new Set(['tank','lynx','flyfish','kite','whale']);
// Closed and locked: no officer opens these by hand.
export const ARMOUR=new Set(['tank','lynx','flyfish']);
