// What is built into which vehicle, and where the moving pieces are joined on. Metres and seconds; x left, y up, z ahead.
// ring: centre of the mount on the hull. pin: the hinge the barrel lifts about, seen from the ring.
export const MOUNT={tank:{ring:[0,1.52,-.12],pin:[0,.44,1.30]},lynx:{ring:[0,2.14,-.62],pin:[0,.52,.02]},flyfish:{ring:[0,1.40,-1.98],pin:[0,.60,-.52]},whale:{ring:[0,1.92,3.70],pin:[0,.50,.22]},firetruck:{ring:[0,3.02,2.62],pin:[0,.28,0]}};
export const POD={cols:6,rows:3,px:.315,py:.315,long:2.7};
export const RAILS=[[3.10,1.50,-.75],[-3.10,1.50,-.75],[4.35,1.56,-1.30],[-4.35,1.56,-1.30]];
// how: gun (stream of bullets, gets hot), shell (one heavy round, then reload), salvo (rockets that arc over), missile (locks on), water.
// first: ready as soon as one gets in. slew: how fast the mount turns, radians a second. bore: mouth of the barrel, seen from the pin.
// view: how much lower the vehicle sits in the picture. down, up: how far the barrel goes, in radians (.35 is 20 degrees, .61 is 35, .87 is 50).
// own: lifts by itself; the big gun beside it stays within its own reach. direct: what a round does to the thing it strikes, blast included.
const DEG=Math.PI/180,highAngle=85*DEG;
// How close to the crosshair an aircraft has to be for a weapon to follow it, in radians. A thumb gets more room than a mouse.
export const EYE=Object.freeze({mouse:.18,touch:.25});
// airCone: how far off the barrel or the nose help begins, in radians. airArc: how far a fixed weapon can be turned away from the nose to stay on the
// crosshair. airDamage applies only to airborne targets. prox: a round that passes within r metres of a hostile aircraft goes off there and takes dmg points.
// airOnly: the seeker takes nothing but hostile aircraft. fill: the whole rack comes back at once, so many seconds after the last launch.
const PROX=Object.freeze({gun:Object.freeze({r:6,dmg:60}),quick:Object.freeze({r:5,dmg:35}),missile:Object.freeze({r:5,dmg:70}),rocket:Object.freeze({r:4,dmg:20})});
// The rocket truck pointed straight up: faster and flat, each round small, and a mode of its own beside the usual rain of rockets.
const SKY=Object.freeze({look:25*DEG,speed:150,range:420,direct:60,power:.3,size:.55,prox:PROX.rocket});
const w=o=>Object.freeze({view:.35,down:-.12,up:.35,range:400,...o});
export const ARMS=Object.freeze({
 heli:[w({id:'nose',how:'gun',airCone:.13,airArc:58*DEG,airDamage:43,name:'蜂鳥機砲',label:'機砲',x:0,y:.40,z:3.10,view:1,down:-.95,up:45*DEG,range:420,damage:24,every:.075,tilt:true}),
  w({id:'seeker',how:'missile',name:'蜂鳥追蹤飛彈',label:'飛彈',airOnly:true,x:0,y:.40,z:3.10,tilt:true,view:1,down:-.95,up:60*DEG,range:600,cone:0,lock:1,airCone:20*DEG,airArc:60*DEG,airLock:1,every:.6,count:2,reload:10,fill:true,power:1.4,direct:420,size:1,tubes:[[1.42,.95,.55],[-1.42,.95,.55]],prox:PROX.missile})],
 jet:[w({id:'nose',how:'gun',airCone:8*DEG,airArc:20*DEG,airDamage:51,name:'長尾機砲',label:'機砲',x:0,y:.88,z:6.75,view:.4,down:-.10,up:.10,range:620,damage:30,every:.06,tilt:false})],
 tank:[w({id:'gun',how:'shell',name:'鐵犀戰車砲',label:'戰車砲',first:true,slew:1.5,bore:[0,0,5.30],down:-.14,up:35*DEG,airCone:.135,prox:PROX.gun,speed:170,range:420,every:2.4,power:2.2,direct:420,size:1.15,shake:.85,kick:.95,view:.42}),
  w({id:'coax',how:'gun',name:'鐵犀防空機槍',label:'防空',first:true,slew:3.4,pin:[.46,1.07,-.10],bore:[0,0,.91],down:-.14,up:highAngle,own:true,range:460,airCone:.135,airDamage:46,damage:24,every:.08,hot:1/90,view:.42})],
 lynx:[w({id:'gatling',how:'gun',name:'石虎加特林',label:'加特林',first:true,slew:3.6,bore:[0,0,1.74],down:-.30,up:highAngle,range:380,airCone:.14,airDamage:32,damage:20,every:.03,hot:1/150,spool:.45,view:.42}),
  w({id:'sam',how:'missile',name:'石虎防空飛彈',label:'飛彈',airOnly:true,first:true,slew:3.6,bore:[.82,.03,.78],tubes:[[.82,-.10,.78],[.82,.16,.78]],down:-.10,up:highAngle,range:600,cone:0,lock:1.2,airCone:20*DEG,airLock:1.2,every:.7,count:2,reload:12,fill:true,power:1.4,direct:420,size:1,view:.42,prox:PROX.missile})],
 flyfish:[w({id:'salvo',how:'salvo',name:'飛魚連發火箭',label:'火箭',first:true,slew:1.5,bore:[0,.60,2.25],down:.10,up:70*DEG,pitch:.62,airCone:.14,sky:SKY,near:32,range:340,every:.15,count:18,reload:8,power:1,direct:180,size:1,view:1.15})],
 kite:[w({id:'missile',how:'missile',name:'黑鳶追蹤導彈',label:'導彈',first:true,range:760,cone:.24,lock:.75,airCone:.29,airLock:.40,airArc:53*DEG,wideLock:.75,prox:PROX.missile,every:.55,count:4,reload:4.5,power:1.8,direct:420,size:1.1,view:.35,x:0,y:1.5,z:4}),
  w({id:'nose',how:'gun',airCone:.17,airArc:24*DEG,airDamage:62,name:'黑鳶機砲',label:'機砲',first:true,x:0,y:1.52,z:6.7,range:680,damage:32,every:.048,tilt:false,view:.35})],
 whale:[w({id:'gun',how:'shell',name:'海翁快砲',label:'快砲',first:true,slew:2.4,bore:[0,0,2.46],down:-.16,up:75*DEG,airCone:.145,prox:PROX.quick,speed:150,range:420,every:.62,power:.9,direct:190,size:.8,shake:.22,kick:.5,view:.55}),
  w({id:'flak',how:'gun',name:'海翁防空連射',label:'防空',slew:3.2,bore:[0,0,2.46],down:-.16,up:highAngle,range:500,airCone:.145,airDamage:54,damage:26,every:.095,hot:1/56,view:.55})],
 firetruck:[w({id:'water',how:'water',name:'消防水砲',label:'水砲',slew:2.6,bore:[0,.02,1.20],down:-.55,up:.95,speed:27,range:46,view:.45})]
});
export const armsOf=v=>v&&Object.hasOwn(ARMS,v.model)?ARMS[v.model]:null;
// Vehicles of the garrison. Driving one off is noticed at once.
export const ARMY=new Set(['tank','lynx','flyfish','kite','whale']);
// Closed and locked: no officer opens these by hand.
export const ARMOUR=new Set(['tank','lynx','flyfish']);
// What the police helicopter does about it. From four stars: flares against a lock that is held or a missile on its way, at most every `pause` seconds,
// and one of them in three is not fooled. At five: one short climb to the side after losing `hurt` points within `within` seconds. Either can be switched off alone.
export const COUNTER={flares:true,evade:true,pause:15,held:.9,near:150,fooled:.67,hurt:30,within:3,swerve:2.6};
