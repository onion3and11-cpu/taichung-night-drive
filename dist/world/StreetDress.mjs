// The small things a Taiwanese street collects: cables slung along the arcades, painted dadoes, side doors with a lamp, tin
// hoods over the windows, meters, notices. All of it hangs above head height or lies flat on a wall, so that nobody walks
// into something the rules do not know about, and nothing here can be mistaken for a thing to ride or a shop to enter.
const pick=(id,n)=>{const q=Math.sin(id*12.9898+n*78.233)*43758.5453;return q-Math.floor(q)};
const DADO=['#6d7a70','#7b6a5c','#5f6e76','#8a7f6c'],HOOD=['#5f8f7b','#93604c','#4f7390','#8f938b'],DOOR=['#3f5d52','#5a4a40','#4a5a66'],NOTE=['#e9dfc6','#d8c08a','#c9d3cc','#d99a86'];
// Is the wall on this side (-1 or 1) of the house open to view, or does another house stand against it?
export function openSide(v,s,f,houses){const w=f.width,x=v.x+s*(w/2+1.1)*f.nz,z=v.z-s*(w/2+1.1)*f.nx;for(const o of houses)if(o!==v&&Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2)return false;return true}
export function dressHouse(b,v,level,f,a,houses){if(level>1||!b.assets.art||v.haven)return;const w=f.width,d=f.depth,h=v.h,along=Math.abs(f.nz)>.5;
 // Cables: two or three bundles from corner to corner of every house, just above the shop signs, so they join up along the row.
 if(level===0&&b.assets.geometries.wire)for(let i=0;i<2+v.id%2;i++){const o=d/2+.16+i*.07,sag=.20+.34*pick(v.id,i);b.part('wire',v.x+f.nx*o,a.height+.62+i*.13,v.z+f.nz*o,w+.02,sag,1,i?'#23282a':'#3a4142','solid',v.facing)}
 for(const s of[-1,1]){if(!openSide(v,s,f,houses))continue;
  // u runs along the wall from the street (positive) to the back, o out of it.
  const put=(u,y,o,len,hh,t,c,k='solid')=>b.box(v.x+s*(w/2+o)*f.nz+f.nx*u,y,v.z-s*(w/2+o)*f.nx+f.nz*u,along?t:len,hh,along?len:t,c,k);
  const back=d-2.6,mid=-1.2,tone=DADO[(v.id+(s>0?1:0))%4];put(mid,.60,.014,back,1.2,.05,tone,'plaster');put(mid,1.215,.02,back,.05,.07,'#c9c2ae');
  const door=(pick(v.id,s+5)-.5)*(back-4)+mid;put(door,1.12,.05,1.06,2.24,.06,'#b9b39f');put(door,1.08,.075,.88,2.10,.05,DOOR[v.id%3],'metal');put(door+.30,1.05,.11,.05,.16,.03,'#d9d2b8','metal');
  put(door,2.66,.40,1.5,.05,.80,HOOD[(v.id+2)%4],'metal');if((v.id+(s>0?1:0))%2)put(door,2.46,.09,.34,.09,.08,'#ffe2ae','glow');
  if(level)continue;
  // Meters and their pipe, notices, and a hood over every window of the wall above.
  const m=door+(door>mid?-1:1)*1.75;for(let i=0;i<3;i++){put(m+i*.36,1.72,.07,.26,.40,.14,'#a3ab9f','metal');put(m+i*.36,1.77,.145,.15,.13,.015,'#2b3638','glass')}put(m+.36,2.35,.05,.05,.9,.05,'#7f8a83','metal');
  for(let i=0;i<4;i++)if(pick(v.id+i*3,s+2)<.6){const u=mid+(pick(v.id+i,s+11)-.5)*(back-1.6);if(Math.abs(u-door)>1&&Math.abs(u-m-.36)>1)put(u,1.62+pick(v.id+i,7)*.3,.03,.30+.22*pick(i,v.id),.42,.02,NOTE[(v.id+i)%4])}
  for(let y=a.height;y<h-2.4;y+=3.05)for(const q of[-.22,.12]){const n=v.id+Math.round(y)+(q>0?1:0);put(d*q,y+2.38,.32,1.62,.05,.64,HOOD[n%4],'metal');put(d*q,y+2.31,.63,1.62,.12,.03,'#7c857c');if(n%3===0){for(let k=-.6;k<.7;k+=.2)put(d*q+k,y+1.6,.30,.03,1.34,.03,'#8f9c98');for(const e of[-.66,.66])put(d*q,y+1.6+e,.30,1.3,.03,.03,'#8f9c98')}}
 }}
// One slung cable of unit length and unit sag, three-sided. Scaled to fit; about four centimetres thick at an ordinary sag.
export function wireGeometry(T){const n=8,p=[],ix=[],nor=[];for(let i=0;i<=n;i++){const x=i/n-.5,y=-(1-4*x*x);for(let k=0;k<3;k++){const q=k*2.0944+.5;p.push(x,y+Math.cos(q)*.05,Math.sin(q)*.022);nor.push(0,Math.cos(q),Math.sin(q))}}for(let i=0;i<n;i++)for(let k=0;k<3;k++){const A=i*3+k,B=i*3+(k+1)%3,C=A+3,D=B+3;ix.push(A,B,C,B,D,C)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);return g}
