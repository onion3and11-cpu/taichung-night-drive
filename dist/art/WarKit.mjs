import * as T from '../three.module.js';
import {crease,roundedBox} from '../street/VehicleKit.mjs';
import {POD,RAILS} from '../data/arms.mjs';
// Armed vehicles. All of them are our own designs, named after animals of the island; no real make, badge or unit is copied.
// Each is a handful of merged pieces: `skin` carries the painted pattern, `body` its own colours, and whatever turns is a piece of its own.
const INK='#1b1f20',RUB='#17191a',STEEL='#5c6263',DARK='#2a2f2f',PALE='#c9c7b4',M=[120,150],P=[70,20],G=[190,60],R=[25,0];
const V=(x,y,z)=>new T.Vector3(x,y,z);
class Mk{
 constructor(){this.sets={}}
 put(set,g,color='#ffffff',fin=P){const q=g.index?g.toNonIndexed():g,s=this.sets[set]||(this.sets[set]={p:[],n:[],c:[],f:[]}),a=q.attributes.position.array,b=q.attributes.normal.array,c=new T.Color(color);for(let i=0;i<a.length;i+=3){s.p.push(a[i],a[i+1],a[i+2]);s.n.push(b[i],b[i+1],b[i+2]);s.c.push(c.r,c.g,c.b);s.f.push(fin[0],fin[1])}return this}
 // Soft box; a bevel that stays the same size whatever the box measures.
 box(set,x,y,z,w,h,d,color,fin,{rx=0,ry=0,rz=0,b=.03}={}){if(b===0||Math.min(w,h,d)<.045){const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);return this.put(set,g,color,fin)}const e=Math.min(b,w*.45,h*.45,d*.45),g=roundedBox(.5,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=(v,s)=>{const k=Math.sign(v)*(s/2-e);return Math.abs(v)<1e-6?0:k+v*2*e*.999};p.setXYZ(i,f(p.getX(i),w),f(p.getY(i),h),f(p.getZ(i),d))}const q=crease(g,.5);q.rotateX(rx);q.rotateY(ry);q.rotateZ(rz);q.translate(x,y,z);return this.put(set,q,color,fin)}
 cyl(set,x,y,z,r,h,axis,color,fin,{r2=r,seg=18,rx=0,ry=0}={}){const g=new T.CylinderGeometry(r2,r,h,seg);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);return this.put(set,g,color,fin)}
 // Turned part: [[radius, along]...] along z.
 turn(set,prof,x,y,z,color,fin,{seg=22,axis='z'}={}){const g=new T.LatheGeometry(prof.map(([r,t])=>new T.Vector2(Math.max(.0001,r),t)),seg);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(-Math.PI/2);g.translate(x,y,z);return this.put(set,g,color,fin)}
 tube(set,pts,r,color,fin,{n=16,sides=6}={}){return this.put(set,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.3),n,r,sides),color,fin)}
 rod(set,a,b,r,color,fin){const A=V(...a),B=V(...b),g=new T.CylinderGeometry(r,r,A.distanceTo(B),7);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);return this.put(set,g,color,fin)}
 // Side outline [[z,y]...] pushed across.
 slab(set,pts,w,color,fin,{x=0,bevel=.04}={}){const s=new T.Shape(pts.map(([z,y])=>new T.Vector2(z,y))),b=Math.min(bevel,w*.4),g=new T.ExtrudeGeometry(s,{depth:w-b*2,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:8});g.translate(0,0,-(w-b*2)/2);g.rotateY(-Math.PI/2);g.translate(x,0,0);return this.put(set,crease(g,.8),color,fin)}
 // Skin through rings of points; the two ends are closed.
 loft(set,rings,color,fin,{limit=.72,caps=true}={}){const p=[],n=rings[0].length,tri=(a,b,c)=>p.push(...a,...b,...c),mid=r=>r.reduce((s,q)=>[s[0]+q[0]/n,s[1]+q[1]/n,s[2]+q[2]/n],[0,0,0]);for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n,A=rings[i][j],B=rings[i][k],C=rings[i+1][k],D=rings[i+1][j];tri(A,B,C);tri(A,C,D)}if(caps){const a=mid(rings[0]),z=mid(rings.at(-1));for(let j=0;j<n;j++){const k=(j+1)%n;tri(rings[0][k],rings[0][j],a);tri(rings.at(-1)[j],rings.at(-1)[k],z)}}
  // Whichever way the rings run, the skin faces out.
  let vol=0;for(let i=0;i<p.length;i+=9)vol+=p[i]*(p[i+4]*p[i+8]-p[i+5]*p[i+7])-p[i+1]*(p[i+3]*p[i+8]-p[i+5]*p[i+6])+p[i+2]*(p[i+3]*p[i+7]-p[i+4]*p[i+6]);if(vol<0)for(let i=0;i<p.length;i+=9)for(let k=0;k<3;k++)[p[i+3+k],p[i+6+k]]=[p[i+6+k],p[i+3+k]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return this.put(set,crease(g,limit),color,fin)}
 // A flat stencilled digit or mark made of strokes, on a side (nx) or on top.
 digits(set,text,x,y,z,h,color,nx){const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'},w=h*.5,t=h*.15;[...text].forEach((ch,i)=>{for(const s of S[ch]||''){const[u,v,a,b]={a:[0,h/2,w,t],d:[0,-h/2,w,t],g:[0,0,w,t],b:[w/2,h/4,t,h/2-t*.6],c:[w/2,-h/4,t,h/2-t*.6],e:[-w/2,-h/4,t,h/2-t*.6],f:[-w/2,h/4,t,h/2-t*.6]}[s];const o=(u+(i-(text.length-1)/2)*w*1.55)*-nx;this.box(set,x,y+v,z+o,.012,b,a,color,R,{b:0.001})}});return this}
 // Shade where pieces meet, from a coarse grid of what is filled.
 done(prefix,{shade=.62,cell=.13}={}){const full=new Set(),key=(x,y,z)=>Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);for(const s of Object.values(this.sets)){const p=s.p;for(let i=0;i<p.length;i+=9){const a=V(p[i],p[i+1],p[i+2]),e=V(p[i+3],p[i+4],p[i+5]).sub(a),f=V(p[i+6],p[i+7],p[i+8]).sub(a),n=Math.min(40,Math.ceil(Math.max(e.length(),f.length())/(cell*.8)));for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++)full.add(key(a.x+e.x*u/n+f.x*v/n,a.y+e.y*u/n+f.y*v/n,a.z+e.z*u/n+f.z*v/n))}}
  const dirs=Array.from({length:14},(_,i)=>{const y=1-(i+.5)/7,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.399;return[Math.cos(a)*r,y,Math.sin(a)*r]}),out={};
  for(const[name,s]of Object.entries(this.sets)){const seen=new Map(),c=new Float32Array(s.c.length);for(let i=0;i<s.p.length;i+=3){const k=[s.p[i],s.p[i+1],s.p[i+2],s.n[i],s.n[i+1],s.n[i+2]].map(v=>Math.round(v*50)).join();let q=seen.get(k);if(q===undefined){let hit=0,all=0;for(const d of dirs){const f=d[0]*s.n[i]+d[1]*s.n[i+1]+d[2]*s.n[i+2];if(f<.15)continue;all+=f;for(let t=1.6;t<5.2;t+=1.1)if(full.has(key(s.p[i]+(s.n[i]*.9+d[0]*t)*cell,s.p[i+1]+(s.n[i+1]*.9+d[1]*t)*cell,s.p[i+2]+(s.n[i+2]*.9+d[2]*t)*cell))){hit+=f*(1.25-t*.17);break}}q=1-shade*Math.min(1,hit/(all||1));if(s.n[i+1]<-.5)q*=.72;seen.set(k,q)}for(let k=0;k<3;k++)c[i+k]=s.c[i+k]*q}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(s.n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('finish',new T.BufferAttribute(new Uint8Array(s.f),2,true));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(s.p.length/3*2),2));g.computeBoundingSphere();out[prefix+':'+name]=g}
  return out}
}
const both=f=>{f(1);f(-1)};
// Ring at one height: plan outline [[x,z]...] for the right half, mirrored.
const plan=(half,y)=>[...half.map(([x,z])=>[x,typeof y==='function'?y(z):y,z]),...half.slice().reverse().map(([x,z])=>[-x,typeof y==='function'?y(z):y,z])];

// ---- 鐵犀戰車 -----------------------------------------------------------------------
// The loop the track runs round, as [z, y] points with a direction, one every link.
export const TRACK={x:1.30,w:.56,pitch:.158};
const LOOP=(()=>{const c=[[-2.50,.42,.36],[2.42,.42,.36],[3.02,.70,.33],[-3.02,.74,.35]],pts=[],arc=(o,a0,a1)=>{const n=10;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;pts.push([o[0]+Math.sin(a)*o[2],o[1]-Math.cos(a)*o[2]])}};arc(c[0],-.62,0);arc(c[1],0,.45);arc(c[2],.55,Math.PI);arc(c[3],Math.PI,Math.PI*2-.75);pts.push(pts[0]);let L=0;const at=[0];for(let i=1;i<pts.length;i++)at.push(L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,at,L}})();
export const LINKS=Math.round(LOOP.L/TRACK.pitch);
export function linkAt(s,out){const{pts,at,L}=LOOP;s=((s%L)+L)%L;let i=1;while(at[i]<s)i++;const k=(s-at[i-1])/((at[i]-at[i-1])||1),a=pts[i-1],b=pts[i];out.z=a[0]+(b[0]-a[0])*k;out.y=a[1]+(b[1]-a[1])*k;out.a=Math.atan2(b[1]-a[1],b[0]-a[0]);return out}
export const LOOP_LENGTH=LOOP.L;
function tank(){const k=new Mk();
 // Lower hull between the tracks, then the broad upper hull over them.
 k.slab('skin',[[-3.25,.70],[-3.40,1.12],[3.10,1.12],[3.46,.92],[3.02,.46],[-2.9,.44]],1.92,'#ffffff',P,{bevel:.05});
 k.loft('skin',[plan([[1.56,3.02],[1.62,2.80],[1.62,-3.36],[1.50,-3.44]],1.10),plan([[1.56,2.96],[1.62,2.72],[1.62,-3.36],[1.50,-3.44]],1.18),plan([[1.36,1.92],[1.46,1.62],[1.46,-3.34],[1.36,-3.42]],1.50)],'#ffffff',P,{limit:.86});
 // Sloping plate at the front with add-on tiles, each a little apart from the next.
 for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)k.box('skin',i*.50,1.385-j*.17,2.28+j*.475,.46,.075,.46,'#ffffff',P,{rx:.345,b:.018});
 k.box('skin',0,.98,3.36,1.86,.30,.10,'#ffffff',P,{rx:-.46,b:.03});
 both(s=>{// skirts: seven plates, the first two thick
  for(let i=0;i<7;i++){const z=2.62-i*.925,thick=i<3;k.box('skin',s*(1.645+(thick?.02:0)),.90,z,thick?.11:.055,i%2?.50:.54,.90,'#ffffff',P,{b:.02});k.cyl('body',s*(1.71+(thick?.02:-.02)),1.08,z+.32,.028,.03,'x',STEEL,M,{seg:8});k.cyl('body',s*(1.71+(thick?.02:-.02)),1.08,z-.32,.028,.03,'x',STEEL,M,{seg:8})}
  k.box('body',s*1.30,.98,-3.48,.60,.42,.035,RUB,R,{b:.01});k.box('body',s*1.30,1.02,3.30,.60,.30,.035,RUB,R,{rx:-.35,b:.01});
  // Stowage along the shelf: boxes, tools, a rolled tarpaulin, cable.
  k.box('skin',s*1.44,1.60,-1.05,.34,.22,1.10,'#ffffff',P,{b:.03});k.box('skin',s*1.44,1.60,-2.30,.34,.22,.92,'#ffffff',P,{b:.03});for(const z of[-.72,-1.38,-2.05,-2.55])k.box('body',s*1.615,1.62,z,.025,.09,.06,STEEL,M,{b:.008});
  k.tube('body',[[s*1.18,1.54,-3.2],[s*1.22,1.55,-1.6],[s*1.24,1.55,.2],[s*1.12,1.52,1.5],[s*.72,1.34,2.36]],.022,'#6b6d66',M,{n:30});
  // Lamps in guards, tow eyes, tail lights.
  k.box('body',s*1.16,1.32,2.55,.30,.20,.14,INK,P,{b:.03});k.cyl('lamp',s*1.16,1.33,2.63,.075,.03,'z','#ffffff',G);for(const x of[1.0,1.32])k.tube('body',[[s*x,1.22,2.52],[s*x,1.44,2.56],[s*x,1.40,2.76],[s*x,1.18,2.78]],.014,STEEL,M,{n:8,sides:5});
  k.turn('body',[[.07,-.028],[.11,0],[.07,.028],[.045,0],[.07,-.028]],s*.72,.80,3.43,STEEL,M,{axis:'x',seg:12});k.turn('body',[[.07,-.028],[.11,0],[.07,.028],[.045,0],[.07,-.028]],s*.72,.86,-3.46,STEEL,M,{axis:'x',seg:12});
  k.box('body',s*1.26,1.30,-3.455,.30,.14,.05,INK,P,{b:.02});k.box('rear',s*1.31,1.30,-3.485,.16,.09,.03,'#ffffff',G,{b:.01});
  // Road wheels, idler and toothed driving wheel.
  for(let i=0;i<6;i++){const z=-2.42+i*.968;for(const o of[-.145,.145]){k.turn('body',[[.10,-.05],[.285,-.05],[.335,-.045],[.35,0],[.335,.045],[.285,.05],[.10,.05]],s*(TRACK.x+o),.42,z,RUB,R,{axis:'x',seg:16});k.turn('body',[[.0,-.062],[.20,-.056],[.275,-.054],[.275,.054],[.20,.056],[0,.062]],s*(TRACK.x+o),.42,z,'#5a6047',P,{axis:'x',seg:12})}k.cyl('body',s*(TRACK.x+.215),.42,z,.085,.06,'x','#4b513b',P,{seg:12});for(let b=0;b<6;b++)k.cyl('body',s*(TRACK.x+.205),.42+Math.sin(b*1.047)*.145,z+Math.cos(b*1.047)*.145,.018,.03,'x',STEEL,M,{seg:6})}
  for(const z of[-1.6,-.1,1.5])k.cyl('body',s*TRACK.x,.94,z,.10,.42,'x','#5a6047',P,{seg:14});
  for(const o of[-.16,.16]){k.cyl('body',s*(TRACK.x+o),.70,3.02,.285,.08,'x','#5a6047',P);k.cyl('body',s*(TRACK.x+o),.74,-3.02,.27,.07,'x',STEEL,M);for(let i=0;i<12;i++){const a=i*Math.PI/6;k.box('body',s*(TRACK.x+o),.74+Math.sin(a)*.29,-3.02+Math.cos(a)*.29,.065,.09,.075,STEEL,M,{rx:-a,b:.01})}}});
 // Engine deck: grilles, covers, exhaust.
 for(const x of[-.72,0,.72]){k.box('body',x,1.525,-2.55,.62,.03,1.15,DARK,R,{b:.012});for(let i=0;i<9;i++)k.box('body',x,1.55,-3.02+i*.118,.58,.03,.035,'#4e5440',P,{rx:.5,b:.006})}
 for(const x of[-.55,.55])k.box('body',x,1.28,-3.47,.66,.22,.05,INK,R,{b:.012});for(let i=0;i<5;i++)for(const x of[-.55,.55])k.box('body',x,1.20+i*.042,-3.50,.60,.014,.03,'#4e5440',P,{b:.004});
 // Driver's hatch with three periscopes.
 k.cyl('skin',0,1.50,1.42,.33,.07,'y','#ffffff',P,{seg:20});for(const a of[-.55,0,.55]){k.box('body',Math.sin(a)*.42,1.53,1.42+Math.cos(a)*.42,.20,.09,.10,INK,P,{ry:a,b:.015});k.box('glass',Math.sin(a)*.475,1.54,1.42+Math.cos(a)*.475,.15,.055,.015,'#ffffff',G,{ry:a,b:.004})}
 k.digits('mark','07',1.672+.06,.92,1.75,.26,PALE,1);k.digits('mark','07',-1.672-.06,.92,1.75,.26,PALE,-1);
 k.cyl('body',0,1.52,-.12,1.18,.06,'y',DARK,P,{seg:36});
 return k.done('war:tank')}
function tankTurret(){const k=new Mk();// Origin at the turret ring.
 const lo=[[.46,1.78],[1.06,1.36],[1.46,.42],[1.50,-1.02],[1.20,-1.78]],hi=[[.40,1.18],[.92,.86],[1.18,.16],[1.22,-1.02],[1.04,-1.70]];
 k.loft('skin',[plan([[.42,1.30],[.86,1.06],[1.16,.32],[1.18,-.92],[.96,-1.52]],.02),plan(lo,.20),plan(lo.map(([x,z])=>[x*.99,z*.99]),.38),plan(hi,.76)],'#ffffff',P,{limit:.86});
 // Wedges on the cheeks, plates along the flank.
 both(s=>{k.loft('skin',[[[s*.40,.16,1.50],[s*.40,.62,1.24],[s*1.02,.60,1.00],[s*1.10,.16,1.26]],[[s*.44,.30,2.14],[s*.44,.40,2.12],[s*.98,.38,1.72],[s*1.00,.28,1.74]]],'#ffffff',P,{limit:.9});for(let i=0;i<3;i++)k.box('skin',s*(1.42-i*.004),.42,.26-i*.52,.10,.40,.48,'#ffffff',P,{rz:s*.40,b:.02});
  // Smoke dischargers, four a side.
  for(let i=0;i<4;i++){const a=s*(.55+i*.24),x=s*(1.22+(i%2)*.02),z=.62-i*.15;k.cyl('body',x,.70+(i%2)*.05,z,.042,.24,'z','#3c4131',P,{seg:12,rx:-.35,ry:a});}
  k.box('body',s*1.18,.62,.42,.10,.10,.62,DARK,P,{b:.02});
  k.tube('body',[[s*.86,.78,-1.42],[s*.88,1.5,-1.50],[s*.90,2.5,-1.75],[s*.90,3.15,-2.08]],.010,INK,R,{n:10,sides:5});k.cyl('body',s*.86,.82,-1.42,.045,.14,'y',INK,R,{seg:10});
  // A rail round the stowage basket.
  for(const y of[.30,.50,.70])k.tube('body',[[s*1.16,y,-1.62],[s*1.14,y,-2.32],[s*1.06,y,-2.44],[0,y,-2.46]],.016,'#4e5440',P,{n:14,sides:5});for(const[x,z]of[[1.15,-1.98],[1.13,-2.32],[.72,-2.45],[.30,-2.46]])k.rod('body',[s*x,.26,z],[s*x,.72,z],.013,'#4e5440',P)});
 k.box('body',0,.26,-2.05,2.16,.03,.78,DARK,R,{b:.01});k.cyl('body',-.35,.42,-2.12,.14,1.2,'x','#6f6a4c',R,{seg:14});for(const x of[-.75,.05])k.cyl('body',x,.42,-2.12,.146,.05,'x','#3a3526',R,{seg:14});k.box('body',.62,.44,-2.10,.56,.32,.44,'#5b5f46',R,{b:.03});k.box('body',.62,.62,-2.10,.50,.05,.36,'#726d4f',R,{b:.02});k.box('body',.0,.60,-2.18,.44,.20,.32,'#4a4e3a',R,{b:.05,ry:.2});
 // Commander: ring of glass, hatch, and a sight on a post that sees all round.
 k.cyl('skin',.46,.82,-.46,.36,.14,'y','#ffffff',P,{seg:22});for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;k.box('body',.46+Math.sin(a)*.34,.86,-.46+Math.cos(a)*.34,.19,.10,.09,INK,P,{ry:a,b:.012});k.box('glass',.46+Math.sin(a)*.388,.87,-.46+Math.cos(a)*.388,.14,.055,.014,'#ffffff',G,{ry:a,b:.004})}k.cyl('body',.46,.898,-.46,.25,.02,'y','#0c0e0e',R,{seg:20});
 k.cyl('body',-.50,.86,.16,.15,.20,'y','#454b38',P,{seg:16});k.box('skin',-.50,1.10,.16,.32,.30,.34,'#ffffff',P,{b:.04});k.box('glass',-.50,1.12,.335,.22,.15,.02,'#ffffff',G,{b:.01});
 k.box('skin',.62,.84,.62,.36,.18,.46,'#ffffff',P,{b:.03});k.box('glass',.62,.85,.855,.24,.10,.02,'#ffffff',G,{b:.01});
 k.cyl('skin',-.44,.79,-.66,.30,.06,'y','#ffffff',P,{seg:20});k.box('body',-.44,.83,-.86,.34,.03,.05,STEEL,M,{b:.01});
 // Pedestal for the independently elevating gun.
 k.rod('body',[.46,.92,-.14],[.46,1.02,-.12],.035,STEEL,M);
 k.rod('body',[0,.76,-1.30],[0,1.20,-1.30],.014,INK,R);k.box('body',0,1.22,-1.30,.10,.08,.10,INK,R,{b:.02});
 k.digits('mark','07',1.535,.42,-1.30,.22,PALE,1);k.digits('mark','07',-1.535,.42,-1.30,.22,PALE,-1);
 return k.done('war:turret')}
function roofGun(){const k=new Mk();
 k.box('body',0,0,.04,.13,.15,.41,INK,P,{b:.015});
 k.cyl('body',0,0,.55,.031,.68,'z',INK,M,{seg:10});
 k.cyl('body',0,0,.84,.046,.12,'z',STEEL,M,{seg:10});
 k.box('body',-.145,-.04,.06,.16,.17,.24,'#4e5440',P,{b:.015});
 return k.done('war:roofGun',{shade:.35})}
function tankHatch(){const k=new Mk();k.cyl('skin',0,-.01,.275,.27,.055,'y','#ffffff',P,{seg:22});k.cyl('body',0,-.045,.275,.235,.02,'y','#23282a',R,{seg:18});k.box('body',0,.03,.42,.12,.03,.06,STEEL,M,{b:.01});k.box('body',0,-.01,.0,.20,.05,.07,STEEL,M,{b:.015});return k.done('war:hatch',{shade:.2})}
function tankGun(){const k=new Mk();// Origin at the trunnion, bore along z.
 k.box('skin',0,0,.20,.74,.44,.62,'#ffffff',P,{b:.09});k.turn('skin',[[.20,.42],[.185,.72],[.15,.90],[.135,.92]],0,0,0,'#ffffff',P);
 // Sleeve in sections with bands, the bulge half way, and a collar at the end.
 k.turn('skin',[[.128,.88],[.128,1.90],[.120,1.92],[.120,2.52],[.128,2.56],[.182,2.66],[.188,3.16],[.128,3.28],[.112,3.30],[.112,4.86],[.098,4.90]],0,0,0,'#ffffff',P);for(const z of[1.32,1.90,2.42,3.42,3.98,4.52])k.turn('body',[[.122,-.03],[.137,-.02],[.137,.02],[.122,.03]],0,0,z,'#3d4232',P);
 k.turn('body',[[.098,4.88],[.098,5.10],[.105,5.12],[.105,5.24],[.092,5.26],[.062,5.26],[.060,4.95],[.0001,4.95]],0,0,0,INK,M);k.box('body',0,.125,5.16,.05,.05,.09,INK,M,{b:.01});
 k.cyl('body',-.27,.02,.58,.032,.30,'z',INK,M,{seg:12});k.cyl('body',-.27,.02,.78,.020,.22,'z',INK,M,{seg:10});return k.done('war:gun',{shade:.4})}
function trackLink(){const k=new Mk();k.box('body',0,0,0,TRACK.w,.055,.146,'#34383a',[60,90],{b:0});for(const x of[-.15,.15])k.box('body',x,-.040,0,.22,.045,.105,'#1c1e1f',R,{b:0});k.box('body',0,.055,0,.055,.085,.075,'#4a4f50',M,{b:0});for(const s of[-1,1])k.box('body',s*(TRACK.w/2+.005),0,.0,.05,.075,.10,'#4a4f50',M,{b:0});return k.done('war:link',{shade:.2})}

// ---- 石虎裝甲車 ---------------------------------------------------------------------
function lynx(){const k=new Mk();
 // V-shaped belly, faceted body, high bonnet.
 const ring=(z,b,w,y1,t,y2)=>[[b,.62,z],[w,.92,z],[w,y1,z],[t,y2,z],[-t,y2,z],[-w,y1,z],[-w,.92,z],[-b,.62,z]];
 k.loft('skin',[ring(-2.66,.46,1.04,1.46,.92,1.98),ring(-2.52,.52,1.12,1.50,.98,2.10),ring(.30,.52,1.12,1.50,.98,2.12),ring(.62,.52,1.12,1.48,.96,2.06),ring(1.16,.52,1.12,1.42,1.02,1.50),ring(2.36,.50,1.08,1.28,.92,1.36),ring(2.66,.44,.98,1.06,.84,1.18)],'#ffffff',P,{limit:.9});
 both(s=>{for(const z of[1.62,-1.62]){k.slab('skin',[[z-.80,1.02],[z-.62,1.30],[z-.36,1.42],[z+.36,1.42],[z+.62,1.30],[z+.80,1.02],[z+.70,1.02],[z+.50,1.24],[z-.50,1.24],[z-.70,1.02]],.30,'#ffffff',P,{x:s*1.14,bevel:.03});k.box('body',s*1.0,.95,z,.20,.62,1.22,'#101213',R,{b:.02})}
  // Doors with thick windows, steps, mirrors.
  for(const[z,w]of[[.14,.92],[-.90,.94]]){k.box('skin',s*1.135,1.24,z,.05,.86,w,'#ffffff',P,{b:.025});k.box('body',s*1.085,1.80,z,.05,.40,w*.78,INK,P,{rz:s*.24,b:.03});k.box('glass',s*1.105,1.80,z,.045,.30,w*.62,'#ffffff',G,{rz:s*.24,b:.02});k.box('body',s*1.17,1.30,z-.28,.03,.05,.18,STEEL,M,{b:.01});for(const y of[1.0,1.48])k.cyl('body',s*1.165,y,z+w*.46,.028,.12,'y',STEEL,M,{seg:8})}
  k.box('body',s*1.14,.72,-.36,.26,.05,1.70,DARK,R,{b:.015});for(const z of[-.9,.2])k.rod('body',[s*.9,.8,z],[s*1.14,.72,z],.025,DARK,R);
  k.tube('body',[[s*1.02,1.62,.78],[s*1.36,1.74,.92]],.016,INK,R,{n:4,sides:5});k.box('body',s*1.40,1.70,.93,.05,.34,.20,INK,R,{b:.03});
  k.box('body',s*.78,1.10,2.68,.32,.24,.10,INK,P,{b:.03});k.cyl('lamp',s*.72,1.10,2.74,.085,.03,'z','#ffffff',G);k.box('lamp',s*.88,1.10,2.735,.07,.10,.02,'#ffffff',G,{b:.01});for(const d of[-.12,.12])k.rod('body',[s*.78+d,.96,2.80],[s*.78+d,1.26,2.80],.012,STEEL,M);
  k.box('rear',s*.90,1.24,-2.68,.14,.24,.03,'#ffffff',G,{b:.012});k.box('body',s*.90,1.24,-2.665,.20,.30,.03,INK,P,{b:.015});
  k.box('skin',s*1.18,1.34,-2.30,.12,.52,.42,'#ffffff',P,{b:.05});k.box('body',s*1.25,1.42,-2.30,.03,.05,.30,STEEL,M,{b:.01});
  k.tube('body',[[s*.96,2.08,-2.42],[s*.97,2.7,-2.55],[s*.98,3.5,-2.95]],.010,INK,R,{n:8,sides:5})});
 // Windscreen in two thick panes, bonnet grille, bumper with winch, rear door with a wheel on it.
 both(s=>{k.box('body',s*.49,1.80,.92,.94,.60,.05,INK,P,{rx:-.72,b:.03});k.box('glass',s*.49,1.815,.945,.80,.46,.04,'#ffffff',G,{rx:-.72,b:.025})});
 for(let i=0;i<8;i++)k.box('body',0,1.435+.0*i,1.36+i*.10,1.0,.035,.05,INK,R,{rx:.35,b:.008});k.box('body',0,1.10,2.665,.96,.34,.05,INK,R,{rx:-.10,b:.02});for(let i=0;i<6;i++)k.box('body',0,.99+i*.045,2.70,.90,.016,.03,'#5a5f4c',P,{b:.005});
 k.box('body',0,.78,2.78,2.02,.26,.22,DARK,P,{b:.05});k.cyl('body',0,.80,2.92,.085,.42,'x','#7a7b72',M,{seg:14});k.box('body',0,.80,3.02,.50,.12,.05,INK,P,{b:.02});both(s=>k.turn('body',[[.055,-.02],[.085,0],[.055,.02],[.035,0],[.055,-.02]],s*.70,.80,2.93,'#a34a35',M,{axis:'x',seg:12}));
 k.box('body',0,.78,-2.72,1.9,.20,.14,DARK,P,{b:.04});k.turn('body',[[.24,-.13],[.42,-.13],[.50,-.09],[.52,0],[.50,.09],[.42,.13],[.24,.13]],.22,1.48,-2.84,RUB,R,{seg:26});k.turn('body',[[0,-.06],[.22,-.08],[.25,-.12],[.25,.12],[.22,.02],[0,.02]],.22,1.48,-2.84,'#5a6047',P,{seg:20});
 k.box('body',-.62,2.13,-1.70,.62,.12,.90,DARK,R,{b:.03});for(let i=0;i<3;i++)k.box('body',-.62,2.24,-2.0+i*.32,.50,.16,.26,i%2?'#6a6447':'#4f5540',R,{b:.03});
 k.digits('mark','23',1.168,1.10,.14,.22,PALE,1);k.digits('mark','23',-1.168,1.10,.14,.22,PALE,-1);
 k.cyl('body',0,2.12,-.62,.62,.06,'y',DARK,P,{seg:30});return k.done('war:lynx')}
function lynxTurret(){const k=new Mk();// Origin on the roof ring.
 k.cyl('skin',0,.06,0,.56,.12,'y','#ffffff',P,{seg:28});k.cyl('body',0,.15,0,.40,.10,'y','#3c4131',P,{seg:24});
 both(s=>{k.slab('skin',[[-.34,.14],[-.38,.50],[-.10,.74],[.34,.74],[.52,.50],[.46,.14]],.07,'#ffffff',P,{x:s*.34,bevel:.02});k.box('skin',s*.56,.46,.50,.44,.62,.06,'#ffffff',P,{ry:s*.32,rx:-.12,b:.02});k.box('glass',s*.56,.60,.535,.22,.16,.03,'#ffffff',G,{ry:s*.32,rx:-.12,b:.01});k.cyl('body',s*.40,.52,.02,.085,.06,'x',STEEL,M,{seg:14})});
 // Big drum behind for the belt, and the feed that curls up to the breech.
 k.cyl('body',.0,.42,-.56,.27,.52,'x','#4a5040',P,{seg:26});for(const x of[-.27,.27])k.cyl('body',x,.42,-.56,.22,.03,'x','#6a6f58',P,{seg:22});for(const x of[-.12,.12])k.cyl('body',x,.42,-.56,.276,.03,'x','#33382c',P,{seg:26});
 k.box('body',-.46,.78,.10,.20,.20,.28,INK,P,{b:.03});k.box('glass',-.46,.79,.245,.14,.12,.015,'#ffffff',G,{b:.01});return k.done('war:lynxTurret')}
function lynxGun(){const k=new Mk();// Origin at the pivot between the cheeks.
 k.box('body',0,0,-.10,.34,.30,.62,'#3a3f3c',[90,120],{b:.05});k.cyl('body',0,0,.26,.165,.16,'z','#2b2f30',M,{seg:22});k.cyl('body',0,.18,-.16,.075,.42,'z','#4b504d',M,{seg:14});k.box('body',0,-.18,.0,.20,.10,.34,'#2b2f30',M,{b:.02});
 for(let i=0;i<9;i++){const a=-.3+i*.24;k.box('body',.02,-.06+Math.sin(a)*.30-.02,-.40+Math.cos(a)*.0-i*.012,.20,.055,.05,i%2?'#8a6a2f':'#a9853c',M,{rx:a*.6,b:.01})}
 both(s=>{k.box('body',s*.22,-.02,-.42,.05,.05,.34,INK,R,{b:.015});k.cyl('body',s*.22,.04,-.60,.026,.16,'y',INK,R,{seg:10})});return k.done('war:lynxGun',{shade:.4})}
// Two tubes for the seekers, one above the other, on the left cheek; they lift with the guns.
function lynxPod(){const k=new Mk();k.box('body',.62,.03,.06,.22,.10,.16,INK,P,{b:.02});k.box('skin',.82,.03,.10,.30,.60,1.16,'#ffffff',P,{b:.035});for(const y of[-.10,.16]){k.cyl('body',.82,y,.70,.115,.06,'z','#2b2f30',M,{seg:20});k.cyl('body',.82,y,.735,.092,.02,'z','#0e1011',R,{seg:18});k.cyl('body',.82,y,-.50,.105,.05,'z',INK,R,{seg:18})}for(const z of[-.28,.42])k.box('body',.82,.03,z,.33,.63,.04,'#3c4131',P,{b:.012});k.box('body',.82,.37,.44,.12,.10,.20,INK,P,{b:.02});k.box('glass',.82,.375,.545,.08,.06,.012,'#ffffff',G,{b:.008});return k.done('war:lynxPod',{shade:.35})}
function lynxBarrels(){const k=new Mk();for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*.092,y=Math.sin(a)*.092;k.turn('body',[[.030,.30],[.030,.62],[.024,.64],[.024,1.62],[.030,1.63],[.030,1.72],[.018,1.72],[.018,1.60]],x,y,0,'#25292b',[150,190],{seg:10})}
 for(const z of[.56,1.04,1.50])k.turn('body',[[.055,-.02],[.138,-.02],[.138,.02],[.055,.02],[.055,-.02]],0,0,z,'#4a4f50',M,{seg:20});k.cyl('body',0,0,.92,.028,1.24,'z','#33383a',M,{seg:10});k.turn('body',[[.12,.30],[.15,.33],[.15,.42],[.12,.46]],0,0,0,'#33383a',M);return k.done('war:lynxBarrels',{shade:.25,cell:.06})}
function armyWheel(){const k=new Mk();const r=.54,w=.40;k.turn('body',[[r*.58,-w*.42],[r*.88,-w*.5],[r*.97,-w*.44],[r,-w*.30],[r,w*.30],[r*.97,w*.44],[r*.88,w*.5],[r*.58,w*.42]],0,0,0,RUB,R,{axis:'x',seg:32});
 for(let i=0;i<24;i++){const a=i*Math.PI/12;for(const s of[-1,1])k.box('body',s*w*.26,Math.sin(a+s*.065)*(r+.006),Math.cos(a+s*.065)*(r+.006),w*.42,.075,.040,'#0f1112',R,{rx:-(a+s*.065)+Math.PI/2,b:.008})}
 k.turn('body',[[r*.60,w*.40],[r*.55,w*.42],[r*.50,w*.24],[r*.28,w*.20],[r*.22,w*.34],[0,w*.36]],0,0,0,'#5a6047',P,{axis:'x',seg:24});for(let i=0;i<8;i++){const a=i*Math.PI/4;k.cyl('body',w*.23,Math.sin(a)*r*.39,Math.cos(a)*r*.39,.022,.04,'x',STEEL,M,{seg:6})}k.cyl('body',-w*.36,0,0,r*.5,.04,'x',INK,R,{seg:18});return k.done('war:wheel',{shade:.35,cell:.08})}

// ---- 飛魚火箭車 ---------------------------------------------------------------------
function flyfish(){const k=new Mk();
 k.box('body',0,.86,-.40,.86,.24,6.7,DARK,P,{b:.04});for(const z of[2.35,-1.35,-2.62]){k.cyl('body',0,.56,z,.11,2.0,'x',INK,M,{seg:12});k.box('body',0,.58,z,.34,.30,.40,INK,P,{b:.08})}
 // Cab over the front axle, all flat plates.
 const ring=(z,w,y0,t,y1)=>[[w,y0,z],[w+.04,(y0+y1)/2-.18,z],[t,y1,z],[-t,y1,z],[-w-.04,(y0+y1)/2-.18,z],[-w,y0,z]];
 k.loft('skin',[ring(1.42,1.10,1.02,1.02,2.60),ring(1.50,1.14,1.00,1.06,2.68),ring(2.96,1.14,1.00,1.04,2.68),ring(3.30,1.12,.98,1.00,2.40),ring(3.62,1.08,.96,1.06,1.66),ring(3.70,1.04,.94,1.02,1.30)],'#ffffff',P,{limit:.9});
 both(s=>{k.box('body',s*.52,2.05,3.485,.98,.76,.05,INK,P,{rx:-.40,b:.03});k.box('glass',s*.52,2.06,3.515,.84,.60,.04,'#ffffff',G,{rx:-.40,b:.025});k.box('skin',s*1.165,1.60,2.44,.05,1.04,1.06,'#ffffff',P,{b:.025});k.box('body',s*1.115,2.26,2.44,.05,.52,.86,INK,P,{rz:s*.09,b:.03});k.box('glass',s*1.13,2.26,2.44,.045,.42,.72,'#ffffff',G,{rz:s*.09,b:.02});k.box('body',s*1.20,1.50,2.10,.03,.05,.18,STEEL,M,{b:.01});
  k.slab('body',[[1.62,.98],[1.76,1.18],[2.94,1.18],[3.08,.98]],.34,'#22272a',R,{x:s*1.02,bevel:.02});k.box('body',s*1.12,.70,1.50,.30,.05,.34,DARK,R,{b:.015});k.box('body',s*1.12,.98,1.48,.26,.05,.30,DARK,R,{b:.015});
  k.tube('body',[[s*1.05,2.44,3.20],[s*1.36,2.42,3.42]],.018,INK,R,{n:4,sides:5});k.box('body',s*1.40,2.16,3.43,.06,.52,.22,INK,R,{b:.03});
  k.box('body',s*.80,1.18,3.72,.36,.22,.08,INK,P,{b:.03});k.cyl('lamp',s*.72,1.18,3.77,.08,.03,'z','#ffffff',G);k.box('lamp',s*.90,1.18,3.765,.08,.10,.02,'#ffffff',G,{b:.01});
  // Lockers, tank, guards over the rear wheels, folding legs.
  k.box('skin',s*1.0,1.0,.56,.44,.50,1.10,'#ffffff',P,{b:.04});k.cyl('body',s*.98,.98,-.40,.27,.70,'z','#4b513b',P,{seg:20});for(const z of[-.62,-.18])k.cyl('body',s*.98,.98,z,.277,.04,'z',STEEL,M,{seg:20});
  k.slab('skin',[[-.72,1.16],[-.80,1.24],[-3.20,1.24],[-3.28,1.16]],.50,'#ffffff',P,{x:s*1.0,bevel:.02});k.box('body',s*1.0,.92,-3.36,.48,.42,.03,RUB,R,{b:.01});
  k.box('body',s*.92,.86,-3.42,.20,.34,.20,DARK,P,{b:.03});k.cyl('body',s*.92,.56,-3.42,.055,.40,'y',STEEL,M,{seg:12});k.cyl('body',s*.92,.36,-3.42,.17,.05,'y',DARK,P,{seg:16});
  k.box('rear',s*.62,.96,-3.80,.22,.12,.03,'#ffffff',G,{b:.012});k.digits('mark','15',s*1.196,1.40,2.44,.22,PALE,s)});
 k.box('body',0,.78,3.82,2.2,.30,.22,DARK,P,{b:.06});k.box('body',0,1.24,3.70,1.0,.26,.04,INK,R,{b:.015});for(let i=0;i<5;i++)k.box('body',0,1.15+i*.045,3.73,.94,.016,.03,'#5a5f4c',P,{b:.004});k.box('body',0,.94,-3.76,1.9,.18,.10,DARK,P,{b:.03});
 k.box('skin',0,1.22,-1.70,1.40,.12,3.9,'#ffffff',P,{b:.03});for(let i=0;i<6;i++)k.box('body',0,1.285,-3.4+i*.36,1.3,.015,.03,DARK,R,{b:.004});
 k.cyl('body',0,1.33,-1.98,.66,.12,'y',DARK,P,{seg:30});k.box('body',0,2.74,2.3,1.2,.08,.5,DARK,R,{b:.02});k.turn('lamp',[[0,0],[.07,.02],[.07,.12],[0,.14]],.62,2.70,2.2,'#ffffff',G,{axis:'y',seg:12});return k.done('war:flyfish')}
function flyfishBase(){const k=new Mk();k.cyl('skin',0,.08,0,.58,.16,'y','#ffffff',P,{seg:28});both(s=>{k.slab('skin',[[-.62,.10],[-.72,.72],[-.42,.86],[-.16,.72],[.42,.10]],.12,'#ffffff',P,{x:s*.62,bevel:.03});k.rod('body',[s*.40,.16,.36],[s*.40,.60,.70],.05,STEEL,M)});return k.done('war:flyfishBase')}
function flyfishPod(){const k=new Mk();// Origin at the hinge behind; tubes point along z.
 const W=POD.cols*POD.px,H=POD.rows*POD.py,y=.60,z0=-.50,z1=z0+POD.long;both(s=>k.box('skin',s*(W/2+.03),y,(z0+z1)/2,.06,H+.12,POD.long,'#ffffff',P,{b:.02}));for(const q of[-1,1])k.box('skin',0,y+q*(H/2+.03),(z0+z1)/2,W+.12,.06,POD.long,'#ffffff',P,{b:.02});for(const z of[z0+.25,(z0+z1)/2,z1-.25]){both(s=>k.box('body',s*(W/2+.07),y,z,.05,H+.18,.10,'#4b513b',P,{b:.015}));for(const q of[-1,1])k.box('body',0,y+q*(H/2+.07),z,W+.2,.05,.10,'#4b513b',P,{b:.015})}
 k.box('body',0,y,(z0+z1)/2,W,H,POD.long-.30,'#0d0f10',R,{b:.01});for(let c=0;c<POD.cols;c++)for(let r=0;r<POD.rows;r++){const x=(c-(POD.cols-1)/2)*POD.px,v=y+(r-(POD.rows-1)/2)*POD.py;for(const z of[z1-.08,z0+.08])k.turn('body',[[.118,-.08],[.142,-.08],[.142,.08],[.118,.08],[.118,-.08]],x,v,z,'#565c47',P,{seg:16})}
 k.box('body',0,.10,.30,.9,.12,1.5,DARK,P,{b:.03});return k.done('war:flyfishPod',{shade:.5})}
function rocketTip(){const k=new Mk();k.turn('body',[[.105,-.30],[.105,.02],[.098,.10],[.070,.22],[.026,.31],[.0001,.33]],0,0,0,'#d9a441',G,{seg:14});k.turn('body',[[.107,-.10],[.107,-.04]],0,0,0,'#a3402f',P,{seg:14});return k.done('war:rocket',{shade:0})}

// ---- 黑鳶戰鬥機 ---------------------------------------------------------------------
const oval=(z,w,h,y,n=2.4,flat=0)=>Array.from({length:28},(_,i)=>{const a=i/28*Math.PI*2,c=Math.cos(a),s=Math.sin(a),e=2/n;return[Math.sign(c)*Math.pow(Math.abs(c),e)*w,y+Math.sign(s)*Math.pow(Math.abs(s),e)*h*(s<0?1-flat:1),z]});
function fin(k,set,pts,thick,color='#ffffff',fn=P){// [[x,y,z front,z back]...]: a wing or a tail as a thin lens from root to tip
 k.loft(set,pts.map(([x,y,f,b,t=1,ny=1,nx=0])=>{const L=f-b,h=thick*t,q=(u,v)=>[x+nx*v,y+ny*v,b+L*u];return[q(1,0),q(.72,h*.72),q(.40,h),q(0,h*.08),q(0,-h*.08),q(.40,-h),q(.72,-h*.72)]}),color,fn,{limit:.55})}
function kite(){const k=new Mk();
 // Fuselage: needle nose, shoulders where the intakes join, two engines side by side.
 k.loft('skin',[oval(7.75,.03,.03,1.86),oval(7.3,.17,.17,1.87,2.1),oval(6.4,.36,.36,1.90,2.1),oval(5.3,.52,.54,1.94,2.2),oval(4.2,.64,.68,1.96,2.3),oval(3.0,.82,.70,1.94,2.6),oval(1.6,1.10,.70,1.92,3.0),oval(0,1.26,.66,1.90,3.4),oval(-2.0,1.26,.62,1.88,3.6),oval(-3.8,1.20,.56,1.86,3.4),oval(-5.2,1.10,.48,1.84,3.0)],'#ffffff',P,{limit:.6});
 k.turn('body',[[.028,7.7],[.018,8.05],[.010,8.45],[.0001,8.46]],0,1.86,0,'#3a4043',M,{seg:8});
 k.loft('skin',[oval(3.6,.26,.12,2.58,2.2),oval(2.4,.36,.26,2.56,2.2),oval(0,.34,.24,2.50,2.2),oval(-2.8,.26,.14,2.40,2.2),oval(-4.6,.14,.05,2.30,2.2)],'#ffffff',P,{limit:.6});
 both(s=>{// intakes
  k.loft('skin',[[[s*.78,1.44,3.10],[s*1.50,1.52,2.86],[s*1.52,2.22,3.107],[s*.80,2.34,3.42]],[[s*.78,1.40,2.2],[s*1.52,1.46,2.0],[s*1.54,2.26,2.0],[s*.80,2.40,2.2]],[[s*.70,1.36,-1.0],[s*1.44,1.42,-1.2],[s*1.46,2.26,-1.2],[s*.70,2.42,-1.0]]],'#ffffff',P,{limit:.86});const face=(x,y,o)=>[s*x,y,3.10-.374*(x-.78)+.364*(y-1.44)+o],mouth=[[.85,1.53],[1.44,1.59],[1.455,2.16],[.865,2.25]];k.loft('body',[mouth.map(([x,y])=>face(x,y,.012)),mouth.map(([x,y])=>face(x,y,-.05))],'#08090a',R);
  // Wing with a swept edge, flap line, tip rail.
  fin(k,'skin',[[s*1.20,1.92,2.70,-2.75],[s*1.75,1.90,1.72,-2.72],[s*4.60,1.80,-.62,-2.40,.62],[s*4.86,1.79,-1.00,-2.36,.40]],.115);k.box('body',s*3.1,1.915,-1.98,2.9,.012,.025,'#3d4448',P,{ry:s*-.07,b:.004});k.cyl('body',s*4.92,1.80,-1.35,.045,1.9,'z','#555c60',P,{seg:10});k.box('lamp',s*4.94,1.84,-.42,.05,.05,.10,'#ffffff',G,{b:.012});
  fin(k,'skin',[[s*1.05,1.80,-3.55,-5.55],[s*2.95,1.74,-5.05,-6.15,.7]],.07);
  // Tails lean outward.
  k.loft('skin',[[.86,2.22,-2.75,-5.15,1],[1.40,3.56,-4.30,-5.50,.8],[1.56,3.96,-4.86,-5.62,.5]].map(([x,y,f,b,t])=>{const L=f-b,h=.075*t,q=(u,v)=>[s*(x+v*.93),y-v*.37,b+L*u];return[q(1,0),q(.72,h*.72),q(.40,h),q(0,h*.08),q(0,-h*.08),q(.40,-h),q(.72,-h*.72)]}),'#ffffff',P,{limit:.55});k.box('body',s*1.50,3.82,-5.62,.05,.16,.10,'#a3402f',P,{b:.01});
  // Nozzle of overlapping petals.
  k.turn('body',[[.50,-5.05],[.545,-5.20],[.53,-5.70],[.43,-6.18],[.40,-6.18],[.46,-5.72],[.44,-5.30],[.0001,-5.25]],s*.58,1.84,0,'#4a4c4c',[110,190],{seg:20});for(let i=0;i<16;i++){const a=i*Math.PI/8;k.rod('body',[s*.58+Math.cos(a)*.54,1.84+Math.sin(a)*.54,-5.28],[s*.58+Math.cos(a)*.435,1.84+Math.sin(a)*.435,-6.16],.014,'#2c2e2f',M)}
  // Pylons for the missiles.
  for(const[x,y,z]of RAILS)if(Math.sign(x)===s){k.slab('skin',[[z-.62,y+.12],[z-.46,y+.36],[z+.52,y+.36],[z+.74,y+.12]],.07,'#ffffff',P,{x,bevel:.02});k.box('body',x,y+.10,z,.09,.05,1.5,'#3d4448',P,{b:.012})}
  k.box('rear',s*.98,2.02,-5.24,.05,.10,.06,'#ffffff',G,{b:.012});k.box('body',s*.20,2.62,1.0,.05,.10,.30,INK,R,{b:.02});k.digits('mark','88',s*1.545,1.90,1.15,.34,'#e4e2d6',s);
  // A kite's spread wing as the squadron's own mark: three strokes.
  for(let i=0;i<3;i++)k.box('mark',s*(1.13+i*.105),3.10-i*.10+.05,-4.62-i*.05,.012,.05,.50-i*.12,'#d9a441',R,{rz:s*-.38,b:.001})});
 k.tube('body',[[0,2.98,1.2],[0,2.86,.9]],.012,INK,R,{n:3});k.box('body',0,2.49,3.95,.62,.03,2.1,'#15181a',R,{b:.01});k.box('body',0,2.62,3.86,.34,.46,.12,'#2b2f30',R,{b:.05,rx:-.18});k.box('body',0,2.30,4.92,.52,.20,.24,INK,R,{b:.05});k.box('glass',0,2.62,4.96,.22,.20,.012,'#ffffff',G,{rx:-.5,b:.004});return k.done('war:kite',{shade:.5})}
function kiteCanopy(){const k=new Mk();// Hinged at its rear edge.
 // Canopy: one long bubble with a bow, a dark sill and a seat inside.
 k.loft('glass',[oval(5.55,.06,.05,2.42,2.1),oval(5.15,.30,.22,2.46,2.1),oval(4.6,.42,.42,2.48,2.1),oval(4.0,.45,.52,2.50,2.1),oval(3.3,.40,.42,2.52,2.1),oval(2.6,.24,.20,2.60,2.1)],'#ffffff',G,{limit:.4});
 for(const z of[4.72,3.24])k.tube('body',[[-.44,2.46,z],[-.33,2.82,z],[0,2.98-(z<4?.06:.02),z],[.33,2.82,z],[.44,2.46,z]],.020,INK,P,{n:14,sides:6});both(s=>k.tube('body',[[s*.10,2.42,5.5],[s*.38,2.44,4.9],[s*.46,2.46,4.0],[s*.40,2.50,3.1]],.022,INK,P,{n:12,sides:6}));
 for(const q of Object.values(k.sets))for(let i=0;i<q.p.length;i+=3){q.p[i+1]-=2.50;q.p[i+2]-=2.72}return k.done('war:canopy',{shade:.2})}
function kiteGear(){const k=new Mk();const wheel=(x,z,r,w)=>{k.turn('body',[[r*.5,-w/2],[r*.92,-w/2],[r,-w*.3],[r,w*.3],[r*.92,w/2],[r*.5,w/2]],x,r,z,RUB,R,{axis:'x',seg:22});k.cyl('body',x,r,z,r*.55,w*.8,'x','#c9cecd',M,{seg:16})};wheel(.11,4.05,.23,.11);wheel(-.11,4.05,.23,.11);k.rod('body',[0,.26,4.05],[0,1.5,3.85],.050,'#d6d9d4',M);k.rod('body',[0,.95,3.95],[0,1.45,3.25],.030,'#d6d9d4',M);k.box('lamp',0,.95,4.06,.14,.12,.05,'#ffffff',G,{b:.02});
 both(s=>{wheel(s*1.42,-.95,.36,.22);k.rod('body',[s*1.30,.40,-.95],[s*1.05,1.55,-.80],.065,'#d6d9d4',M);k.rod('body',[s*1.20,.85,-.90],[s*.60,1.45,-.7],.035,'#d6d9d4',M);k.box('body',s*1.52,1.05,-.85,.03,.62,.56,'#8f979b',P,{rz:s*.25,b:.01});k.box('body',s*.26,1.02,3.85,.02,.44,.62,'#8f979b',P,{b:.008})});return k.done('war:kiteGear',{shade:.3})}
function missile(){const k=new Mk();k.turn('body',[[.0001,1.02],[.030,.97],[.055,.84],[.072,.66],[.075,.60]],0,0,0,'#2d3335',G,{seg:14});k.turn('body',[[.075,.60],[.075,-.92],[.060,-.96],[.040,-.96]],0,0,0,'#dcdcd2',P,{seg:14});for(const z of[.42,-.28])k.turn('body',[[.0765,z-.04],[.0765,z+.04]],0,0,0,z>0?'#d9a441':'#a3402f',P,{seg:14});for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,c=Math.cos(a),s=Math.sin(a);for(const[z,l,h]of[[-.76,.30,.17],[.30,.16,.10]])k.loft('body',[[[c*.07,s*.07,z+l/2],[c*.07+s*.006,s*.07-c*.006,z],[c*.07,s*.07,z-l/2],[c*.07-s*.006,s*.07+c*.006,z]],[[c*(.07+h),s*(.07+h),z],[c*(.07+h)+s*.003,s*(.07+h)-c*.003,z-l*.2],[c*(.07+h),s*(.07+h),z-l/2],[c*(.07+h)-s*.003,s*(.07+h)+c*.003,z-l*.2]]],'#8f979b',P)}return k.done('war:missile',{shade:0})}

// ---- 海翁巡防艇 ---------------------------------------------------------------------
function whale(){const k=new Mk();const S=[[-6.1,1.72,1.34,-.40],[-4.4,1.86,1.32,-.55],[-1.5,1.92,1.40,-.62],[1.5,1.86,1.56,-.60],[3.8,1.46,1.80,-.48],[5.6,.74,2.12,-.10],[6.7,.10,2.36,.60]],hull=(a,b)=>S.map(([z,w,t,u])=>{const y=q=>u+(t-u)*q;return[[0,y(0),z],[w*.62,y(.12),z],[w*.90,y(.40),z],[w,y(1),z],[-w,y(1),z],[-w*.90,y(.40),z],[-w*.62,y(.12),z]].map(p=>[p[0],Math.min(Math.max(p[1],a),b),p[2]])});
 k.loft('skin',hull(-9,9),'#ffffff',P,{limit:.75});k.loft('body',S.map(([z,w,t,u])=>[[w*.968,Math.max(.34,u+.16),z],[w*.955,Math.max(.20,u+.02),z],[-w*.955,Math.max(.20,u+.02),z],[-w*.968,Math.max(.34,u+.16),z]]),'#23272a',P,{limit:.8});
 // Deck, rubbing strake, rails.
 const deck=S.map(([z,w,t])=>[w*.96,t+.012,z]);{const p=[];for(let i=0;i<deck.length-1;i++){const[a,y,z]=deck[i],[b,v,q]=deck[i+1];p.push(-a,y,z,b,v,q,a,y,z,-a,y,z,-b,v,q,b,v,q)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<p.length;i+=9)for(let c=0;c<3;c++)[p[i+3+c],p[i+6+c]]=[p[i+6+c],p[i+3+c]];g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()}k.put('body',g,'#5e6668',R)}
 both(s=>{k.tube('body',S.map(([z,w,t])=>[s*(w+.03),t-.10,z]),.055,'#23272a',R,{n:40});const rail=S.filter(q=>q[0]>-6).map(([z,w,t])=>[s*w*.93,t+.62,z]);k.tube('body',rail,.018,'#d6d9d4',M,{n:36,sides:5});k.tube('body',rail.map(([x,y,z])=>[x,y-.30,z]),.012,'#d6d9d4',M,{n:36,sides:5});for(let i=0;i<14;i++){const z=-4.4+i*.80,j=S.findIndex(q=>q[0]>=z),a=S[Math.max(0,j-1)],b=S[j],u=(z-a[0])/((b[0]-a[0])||1),w=a[1]+(b[1]-a[1])*u,t=a[2]+(b[2]-a[2])*u;k.rod('body',[s*w*.93,t,z],[s*w*.93,t+.62,z],.014,'#d6d9d4',M)}
  // A broad slanted band in the livery colours on the bow.
  for(const[o,c,d]of[[0,'#c23a35',.34],[.46,'#d9a441',.14]])k.loft('mark',[[2.6,2.6+d],[3.05,3.05+d]].map(([a,b],i)=>{const y=i?1.42:.42,at=z=>{const j=S.findIndex(q=>q[0]>=z),p=S[j-1],n=S[j],u=(z-p[0])/(n[0]-p[0]);const w=p[1]+(n[1]-p[1])*u;return s*(w*(i?.985:.915)+.022)};return[[at(a+o),y,a+o],[at(b+o),y,b+o],[at(b+o)-s*.03,y,b+o],[at(a+o)-s*.03,y,a+o]]}),c,P);
  k.box('body',s*1.25,1.62,-4.7,.46,.42,.60,'#5e6668',P,{b:.04});k.cyl('body',s*1.52,1.86,-1.2,.17,.62,'z','#e9e4d4',P,{seg:18});for(const z of[-1.42,-.98])k.cyl('body',s*1.52,1.86,z,.176,.03,'z','#a3402f',P,{seg:18});k.turn('body',[[.16,-.05],[.24,0],[.16,.05],[.10,0],[.16,-.05]],s*1.28,2.35,.24,'#d9773f',R,{axis:'x',seg:20})});
 // Wheelhouse: raked glass all round, a mast with radar, searchlight.
 const W=(z0,z1,w,y)=>plan([[w*.86,z1],[w,z1-.35],[w,z0]],y);k.loft('skin',[W(-3.3,1.45,1.34,1.34),W(-3.3,1.40,1.32,2.05)],'#ffffff',P,{limit:.86});k.loft('body',[W(-1.7,1.36,1.24,2.05),W(-1.66,.92,1.10,2.86)],INK,P,{limit:.86});k.loft('skin',[W(-1.95,1.22,1.24,2.86),W(-1.90,1.14,1.20,3.00)],'#ffffff',P,{limit:.86});
 for(const x of[-.52,.52])k.box('glass',x,2.46,1.170,.90,.60,.03,'#ffffff',G,{rx:-.50,b:.02});both(s=>{for(const z of[.36,-.52,-1.20])k.box('glass',s*1.195,2.46,z,.03,.56,z>0?.66:.60,'#ffffff',G,{rz:s*.17,b:.02});k.box('body',s*.5,3.06,.90,.16,.12,.16,INK,P,{b:.03});k.cyl('lamp',s*.5,3.06,.99,.06,.02,'z','#ffffff',G,{seg:14})});
 k.rod('body',[0,3.0,-1.1],[0,4.5,-1.35],.06,'#c9cecd',M);both(s=>k.rod('body',[s*.55,3.0,-1.5],[0,4.1,-1.3],.035,'#c9cecd',M));k.box('body',0,3.72,-1.18,1.5,.05,.08,'#c9cecd',M,{b:.02});k.turn('body',[[.0,0],[.30,.02],[.34,.12],[.26,.26],[0,.30]],0,4.02,-1.02,'#e9e7dd',P,{axis:'y',seg:20});k.box('body',0,4.62,-1.36,1.1,.12,.10,'#e9e7dd',P,{b:.03});k.turn('lamp',[[0,0],[.06,.02],[.06,.10],[0,.12]],0,4.70,-1.36,'#ffffff',G,{axis:'y',seg:10});
 k.box('body',0,1.72,-3.9,1.5,.36,1.0,'#6d7577',P,{b:.05});for(let i=0;i<6;i++)k.box('body',0,1.91,-4.3+i*.16,1.2,.02,.05,DARK,R,{b:.006});both(s=>{k.box('body',s*.75,.30,-6.35,.42,.90,.42,'#2d3335',P,{b:.08});k.box('body',s*.75,1.02,-6.35,.46,.62,.60,'#23272a',G,{b:.12})});
 k.cyl('body',0,1.86,3.7,.62,.16,'y',DARK,P,{seg:28});return k.done('war:whale',{shade:.5,cell:.16})}
function whaleTurret(){const k=new Mk();k.loft('skin',[plan([[.30,.66],[.52,.34],[.54,-.42],[.42,-.62]],.04),plan([[.30,.66],[.52,.34],[.54,-.42],[.42,-.62]],.30),plan([[.22,.30],[.38,.12],[.40,-.40],[.32,-.54]],.78)],'#ffffff',P,{limit:.86});k.box('body',.46,.60,.02,.18,.22,.28,INK,P,{b:.03});k.box('glass',.46,.61,.165,.12,.13,.015,'#ffffff',G,{b:.01});k.box('body',-.50,.40,-.10,.18,.34,.46,'#6d7577',P,{b:.03});return k.done('war:whaleTurret')}
function whaleGun(){const k=new Mk();k.box('body',0,0,.10,.26,.26,.44,'#4b5355',P,{b:.05});k.turn('body',[[.085,.30],[.085,.60],[.060,.64],[.050,1.0],[.044,2.10],[.070,2.12],[.074,2.40],[.060,2.42],[.030,2.42],[.030,2.2]],0,0,0,'#2d3335',M,{seg:16});for(const z of[2.18,2.27,2.36])k.turn('body',[[.076,-.012],[.080,0],[.076,.012]],0,0,z,INK,M);return k.done('war:whaleGun',{shade:.3})}

// ---- 消防車水砲 ----------------------------------------------------------------------
function monitor(){const k=new Mk();k.cyl('foot',0,.10,0,.13,.22,'y','#c23a35',P,{seg:16});k.turn('foot',[[.09,-.12],[.15,-.03],[.15,.03],[.09,.12]],0,.28,0,'#c9cecd',M,{axis:'x',seg:16});k.turn('body',[[.080,.05],[.080,.60],[.105,.64],[.105,.72],[.070,.76],[.052,1.10],[.066,1.12],[.066,1.18],[.045,1.18],[.045,1.0]],0,.02,0,'#c9cecd',[200,220],{seg:18});k.turn('body',[[.110,.64],[.112,.72]],0,.02,0,'#c23a35',P,{seg:18});for(const s of[-1,1])k.rod('body',[s*.02,.04,-.05],[s*.20,.10,-.34],.016,INK,R);return k.done('war:monitor',{shade:.2})}

const MAKE={tank,roofGun,turret:tankTurret,hatch:tankHatch,gun:tankGun,link:trackLink,lynx,lynxTurret,lynxGun,lynxPod,lynxBarrels,wheel:armyWheel,flyfish,flyfishBase,flyfishPod,rocket:rocketTip,kite,canopy:kiteCanopy,kiteGear,missile,whale,whaleTurret,whaleGun,monitor};
const made=new Map();
// Built the first time one comes into view. Returns the names of its pieces.
export function warParts(assets,name){let l=made.get(name);if(!l){l=Object.entries(MAKE[name]());made.set(name,l)}const G=assets.geometries;for(const[k,g]of l)G[k]||(G[k]=g);return l.map(e=>e[0])}
export const WAR_PIECES=Object.keys(MAKE);
// How each piece is finished: [colour, kind of material].
export function warLook(key,color,burnt){const p=key.slice(key.lastIndexOf(':')+1);if(burnt)return['skin','body','mark','foot'].includes(p)?[p==='skin'?'#23282a':'#3a3a3a','model']:['#15191b','solid'];return p==='skin'?[color,'model:camo']:p==='glass'?['#1d2c33','tint']:p==='lamp'?['#fff0cb','glow']:p==='rear'?['#a83a30','glow']:['#ffffff','model']}

// The pattern is printed in small squares, by place on the vehicle, so it stays sharp close by and calm far away.
export const PATTERNS={'#6b7152':['#6b7152','#3f4a34','#a39a72','#23281f'],'#8a7f5c':['#8a7f5c','#5c5a40','#b9ab80','#38352a'],'#7f8a90':['#7f8a90','#5c686f','#9ba5a8','#4a555c'],'#aab3b4':['#aab3b4','#8f9a9d','#bcc4c3','#7d898d']};
export function camoMaterial(color){const c=PATTERNS[color]||[color,color,color,color],big=color==='#7f8a90'||color==='#aab3b4',m=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.78,metalness:.08,envMapIntensity:.8});
 m.onBeforeCompile=s=>{for(let i=0;i<4;i++)s.uniforms['camo'+i]={value:new T.Color(c[i])};s.vertexShader='varying vec3 vCamo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCamo=position;');
  s.fragmentShader=`varying vec3 vCamo;uniform vec3 camo0,camo1,camo2,camo3;
float ch(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float cell=${big?'.16':'.085'},scale=${big?'.62':'1.05'};vec3 q=(floor((vCamo+vec3(7.3,.013,3.1))/cell)+.5)*cell,w=q*scale;float a=cn(w*vec3(1.,1.5,.8))*.68+cn(w*2.7+9.)*.32,b=cn(w*vec3(1.1,1.7,.9)+31.)*.70+cn(w*3.1+17.)*.30,e=cn(w*1.7+57.)*.6+cn(w*4.1+3.)*.4;
  vec3 k=camo0;k=mix(k,camo1,step(.53,a));k=mix(k,camo2,step(.60,b));k=mix(k,camo3,step(.655,e));
  float dust=${big?'0.':'smoothstep(1.0,.25,vCamo.y)*.55'},wear=cn(vCamo*9.)*.12+cn(vCamo*31.)*.06;k=mix(k,vec3(.24,.205,.15),dust*(.55+wear*2.));diffuseColor.rgb*=k*(.90+wear);}`)};
 m.customProgramCacheKey=()=>'camo'+(big?1:0);return m}
