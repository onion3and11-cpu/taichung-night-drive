import * as T from '../three.module.js';
import {frontage} from '../world/TaiwaneseBuildingKit.mjs';
import {CAST,GIVERS,GARAGE} from './story.mjs';
import {ITEMS} from '../simulation.mjs';
import {ExtrasView} from './ExtrasView.mjs';
import {touch} from '../art/PeoplePool.mjs';

const NEON=['牛肉麵','豆花','旅社','當舖','熱炒','唱片行','理髮','茶行','鹽酥雞','撞球','宵夜','藥局','電動','鐘錶','麻辣鍋','書局','網咖','眼鏡','洗衣','燒烤','米糕','咖啡','歌廳','五金'];
const TUBES=['#ff6f61','#ffd27a','#5fd4c6','#ff8fc7','#7fb8ff','#ffe9c2'];
function glowTexture(power=2){const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-31.5,y-31.5)/31.5,v=Math.round(255*Math.pow(Math.max(0,1-r),power));d.set([v,v,v,255],(y*n+x)*4)}const t=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}
function beamTexture(){const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const f=y/63,w=.18+.8*f,s=Math.max(0,1-Math.abs(x-31.5)/31.5/w),v=Math.round(255*s*s*Math.pow(1-f,1.6)*Math.min(1,f*9));d.set([v,v,v,255],(y*n+x)*4)}const t=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}
const add=(map,color='#ffffff',opacity=1)=>new T.MeshBasicMaterial({map,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});

// Night atmosphere, mission lanterns and pickups. Every object is created once.
export class StreetView{
 constructor(scene,world,game){this.scene=scene;this.world=world;this.game=game;this.group=new T.Group();this.group.name='Street layer';scene.add(this.group);this.temp=new T.Object3D();this.color=new T.Color();this.timer=0;this.night=-1;
  this.glow=glowTexture(2.1);this.beam=beamTexture();const flat=new T.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);this.flat=flat;
  this.pools=this.instanced(flat,add(this.glow,'#ffb765',.42),96);this.puffs=this.instanced(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({alphaMap:glowTexture(1.1),transparent:true,opacity:.62,depthWrite:false}),66);this.halos=this.instanced(new T.PlaneGeometry(1,1),add(this.glow,'#ffd9a0',.8),140);
  const beam=new T.PlaneGeometry(1,1);beam.rotateX(-Math.PI/2);beam.translate(0,0,.5);const uv=beam.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));this.beams=this.instanced(beam,add(this.beam,'#ffedc4',.5),24);
  this.marks=this.instanced(new T.RingGeometry(.965,1,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffd58a',transparent:true,opacity:.85,depthWrite:false,toneMapped:false,side:T.DoubleSide}),14);
  // Destination marks are paper lanterns, in keeping with the old-town setting.
  this.lanterns=this.instanced(new T.SphereGeometry(.5,14,10),new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false,fog:false}),14);this.caps=this.instanced(new T.CylinderGeometry(.22,.22,.1,10),new T.MeshBasicMaterial({color:'#3a2620',fog:false}),28);
  this.coins=this.instanced(new T.CylinderGeometry(.28,.28,.07,14).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:'#ffd56e',toneMapped:false}),12);
  if(game.street)this.extras=new ExtrasView(scene,world.assets,game);this.buildSigns();this.buildSky();
 }
 instanced(geometry,material,count){const m=new T.InstancedMesh(geometry,material,count);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color('#fff'));this.group.add(m);return m}
 put(mesh,x,y,z,sx,sy=sx,sz=sx,ry=0,color=null,quaternion=null){if(mesh.count>=mesh.instanceMatrix.count)return;const o=this.temp;o.position.set(x,y,z);if(quaternion)o.quaternion.copy(quaternion);else o.rotation.set(0,ry,0);o.scale.set(sx,sy,sz);o.updateMatrix();mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count,this.color.set(color||'#ffffff'));mesh.count++}
 done(...m){for(const x of m){x.visible=x.count>0;if(x.count){touch(x.instanceMatrix,x.count);if(x.instanceColor)touch(x.instanceColor,x.count)}}}
 buildSigns(){const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;const c=canvas.getContext('2d');c.fillStyle='#0d1416';c.fillRect(0,0,1024,1024);
  NEON.forEach((name,i)=>{const x=i%8*128,y=Math.floor(i/8)*340,tube=TUBES[i%TUBES.length],solid=i%4===1;c.fillStyle=solid?tube:'#131d20';c.fillRect(x+6,y+6,116,328);c.fillStyle=solid?'#fff4dc':tube;for(const [a,b,w,h]of[[14,14,100,5],[14,321,100,5],[14,14,5,312],[109,14,5,312]])c.fillRect(x+a,y+b,w,h);c.fillStyle=solid?'#2a1a16':tube;c.textAlign='center';c.textBaseline='middle';const size=name.length<3?92:80;c.font='900 '+size+'px '+(i%2?'"Night Serif",':'')+'"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';[...name].forEach((ch,k)=>c.fillText(ch,x+64,y+170+(k-(name.length-1)/2)*(size+8)))});
  this.signTexture=new T.CanvasTexture(canvas);this.signTexture.colorSpace=T.SRGBColorSpace;this.signTexture.anisotropy=4;this.signMaterial=new T.MeshBasicMaterial({map:this.signTexture,toneMapped:false});
  const pos=[],uv=[],spots=this.signSpots=[];const quad=(x,y,z,tx,tz,w,h,u,v)=>{for(const [a,b]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,-.5],[.5,.5],[-.5,.5]]){pos.push(x+a*w*tx,y+b*h,z+a*w*tz);uv.push(u+(a+.5)*.125,v+(b+.5)*.332)}};
  this.world.layout.buildings.forEach((b,i)=>{if(b.h<9||!Number.isFinite(b.facing)||(i*7)%5>2)return;const f=frontage(b),k=(i*13)%NEON.length,h=2.9+(i%3)*.5,w=h*.36,y=Math.min(b.h-h*.55,5.7+h/2+(i%3)*1.1),off=f.depth/2+w/2+.25,s=i%2?1:-1,x=b.x+f.nx*off+f.nz*s*f.width*.3,z=b.z+f.nz*off-f.nx*s*f.width*.3,u=k%8/8,v=1-(Math.floor(k/8)*340+334)/1024;
   const ex=f.nz*.05,ez=-f.nx*.05;quad(x+ex,y,z+ez,f.nx?-Math.sign(f.nx)*0+f.nx*-1:0,f.nz?-f.nz:0,w,h,u,v);quad(x-ex,y,z-ez,f.nx,f.nz,w,h,u,v);spots.push({x,y,z,color:TUBES[k%TUBES.length],size:h*2.3})});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));this.signs=new T.Mesh(g,this.signMaterial);this.signs.frustumCulled=false;this.group.add(this.signs);
  this.signMaterial.side=T.FrontSide}
 buildSky(){this.skyMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{top:{value:new T.Color('#0a1826')},mid:{value:new T.Color('#1d3547')},low:{value:new T.Color('#6b4a43')},night:{value:1}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 v;uniform vec3 top,mid,low;uniform float night;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){float y=max(0.,normalize(v).y);vec3 c=mix(low,mid,smoothstep(0.,.16,y));c=mix(c,top,smoothstep(.1,.62,y));vec2 q=floor(v.xz/(.35+y)*150.);float s=step(.9972,h(q))*smoothstep(.12,.4,y);c+=vec3(.75,.8,.9)*s*night*h(q+3.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
  this.sky=new T.Mesh(new T.SphereGeometry(500,24,14),this.skyMaterial);this.sky.frustumCulled=false;this.sky.renderOrder=-100;this.group.add(this.sky)}
 // -----------------------------------------------------------------------------------
 update(camera,p,dt,view){const g=this.game,central=g.region?.id==='central',night=g.time>=17.9||g.time<6,ground=(x,z)=>g.groundAt?.(x,z)||0;this.sky.position.copy(camera.position);
  const n=night?1:0;if(this.atmosphere)this.signMaterial.color.setScalar(.35+(this.atmosphere.night||0)*1.75);else if(n!==this.night||g.weather!==this.weather){this.night=n;this.weather=g.weather;const u=this.skyMaterial.uniforms,wet=g.weather==='rain',dull=g.weather!=='clear';u.night.value=night&&!dull?1:0;const set=night?wet?['#101a22','#1c2b33','#3f3a3c']:dull?['#101d29','#223742','#54474a']:['#081422','#183044','#74504a']:dull?['#8ea3ab','#aab9bb','#cbd0c8']:['#5b97bb','#a6cbd6','#f0dcc0'];u.top.value.set(set[0]);u.mid.value.set(set[1]);u.low.value.set(set[2]);this.signMaterial.color.set(night?'#ffffff':'#8d8d88')}
  this.signs.visible=central;const q=camera.quaternion,cx=p.x,cz=p.z;
  this.timer-=dt;if(this.timer<=0){this.timer=.5;const near=(l,r)=>l.map(o=>({o,d:Math.hypot(o.x-cx,o.z-cz)})).filter(o=>o.d<r).sort((a,b)=>a.d-b.d).map(o=>o.o);this.lampNear=night?near(this.world.lamps(),230).slice(0,g.quality===0?48:92):[];this.signNear=night&&central?near(this.signSpots,120).slice(0,g.quality===0?10:26):[]}
  this.pools.count=0;for(const l of this.lampNear)this.put(this.pools,l.x,ground(l.x,l.z)+.045,l.z,13,1,13,0,l.color);
  this.halos.count=0;for(const l of this.lampNear)this.put(this.halos,l.x,l.y-.05,l.z,2.3,2.3,2.3,0,l.color,q);for(const s of this.signNear)this.put(this.halos,s.x,s.y,s.z,s.size*.8,s.size*1.2,1,0,this.dim(s.color,.42),q);
  this.extras?.update(camera,p,this);
  this.beams.count=0;if(night)for(const v of g.vehicles){if(v.active===false||v.burnt||!(v.occupied||v.traffic&&!v.wrecked))continue;if(Math.hypot(v.x-cx,v.z-cz)>120)continue;const front=v.type==='car'?2:.8,pose=v.id===g.player.vehicle?p:v;this.put(this.beams,pose.x+Math.sin(pose.yaw)*front,ground(v.x,v.z)+.06,pose.z+Math.cos(pose.yaw)*front,v.type==='car'?7:4.6,1,v.type==='car'?15:11,pose.yaw)}
  const c=g.combat;if(night&&c&&!p.vehicle){if(p.weapon==='torch'&&c.torch)this.put(this.beams,p.x+Math.sin(p.yaw)*.7,ground(p.x,p.z)+.05,p.z+Math.cos(p.yaw)*.7,4.4,1,13,p.yaw);if(c.kick>.55&&c.since<.1)this.put(this.pools,p.x+Math.sin(p.yaw)*1.4,ground(p.x,p.z)+.05,p.z+Math.cos(p.yaw)*1.4,8,1,8,0,'#ffd08a')}
  this.puffs.count=0;const shade=.34+.66*(1-(this.atmosphere?.night??n));for(const c of g.street?.gadgets.clouds||[]){if(!c.active)continue;const grow=1-Math.exp(-c.age*2.1),fade=Math.min(1,(c.life-c.age)/1.6);for(let i=0;i<22;i++){const a=i*2.399,r=c.r*.78*Math.sqrt((i+.5)/22)*grow,size=(3.7+i%4*.8)*grow*(.3+.7*fade),k=shade*(.8+(i%5)*.05);this.scratch=this.scratch||new T.Color();this.put(this.puffs,c.x+Math.cos(a+c.age*.08)*r,c.y+size*.4+(i%5)*.3+Math.sin(c.age*.6+i)*.1,c.z+Math.sin(a+c.age*.08)*r,size,size*.9,1,0,'#'+this.scratch.setRGB(k*.97,k*.97,k*.92).getHexString(),q)}}
  // Goals, givers, coins
  this.marks.count=this.lanterns.count=this.caps.count=this.coins.count=0;const t=g.clock,bob=Math.sin(t*2)*.12,lantern=(x,z,y,color,s=1)=>{this.put(this.lanterns,x,y+bob,z,.95*s,1.12*s,.95*s,0,color);this.put(this.caps,x,y+bob+.55*s,z,s,s,s);this.put(this.caps,x,y+bob-.55*s,z,s,s,s)};
  const st=g.street;if(st&&!g.metro?.active){const m=st.missions,mark=m.marker();if(!mark&&st.waypoint&&!m.active){const w=st.waypoint;this.put(this.marks,w.x,ground(w.x,w.z)+.08,w.z,5,1,5,0,'#f1e6cb');lantern(w.x,w.z,ground(w.x,w.z)+4,'#fff0cb',Math.max(1,Math.min(3.4,Math.hypot(w.x-cx,w.z-cz)/45)))}if(mark){const color=mark.hot?'#ff7358':'#ffc35e',far=Math.hypot(mark.x-cx,mark.z-cz),s=Math.max(1,Math.min(3.4,far/45));if(!mark.over){const r=(mark.r||5)*(1+Math.sin(t*3)*.025);this.put(this.marks,mark.x,ground(mark.x,mark.z)+.08,mark.z,r,1,r,0,color)}lantern(mark.x,mark.z,ground(mark.x,mark.z)+(mark.over?3.1:3.4)+s*.6,color,s)}
   for(const o of m.offers()){const d=Math.hypot(o.x-cx,o.z-cz);if(d>260)continue;this.put(this.marks,o.x,ground(o.x,o.z)+.07,o.z,1.35,1,1.35,0,o.color);lantern(o.x,o.z,ground(o.x,o.z)+3.05,o.color,Math.max(.8,Math.min(2.2,d/60)))}
   if(central&&Math.hypot(GARAGE.x-cx,GARAGE.z-cz)<160)this.put(this.marks,GARAGE.x,.07,GARAGE.z,2.6,1,2.6,0,'#d9a441');
   for(const d of st.drops)if(d.active)this.put(this.coins,d.x,ground(d.x,d.z)+.55+Math.sin(t*3+d.x)*.08,d.z,1,1,1,t*2.6)}
  this.done(this.puffs,this.pools,this.halos,this.beams,this.marks,this.lanterns,this.caps,this.coins)}
 dim(hex,k){this.scratch=this.scratch||new T.Color();return this.scratch.set(hex).multiplyScalar(k)}
 dispose(){this.extras?.dispose();this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});this.glow.dispose();this.beam.dispose();this.signTexture.dispose();this.group.removeFromParent()}
}
// The three contacts stand at their marker while their chapter is available.
export function contactsFor(game){const m=game.street?.missions;if(!m||m.active||game.region?.id!=='central')return[];const n=m.next;return n?[{...GIVERS[n.giver],...CAST[n.giver],id:n.giver}]:[]}
