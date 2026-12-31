import {BANK_SIGN} from '../data/bank.mjs';
import {REGION_SIGNS,ISLAND_SIGNS} from '../data/regions.mjs';
import * as T from '../three.module.js';
import {SLICE_SIGNS} from '../data/stationSlice.mjs';
import {surfaceTexture} from './SurfaceKit.mjs';
import {SHOP_SIGNS,AMMO_SHOP_SITES} from '../data/shops.mjs';
import {ROAD_DATA} from '../data/roads.mjs';
import {LANDMARKS} from '../data/landmarks.mjs';

const official=/路$|路.段$|街$|站|捷運|臺鐵|高鐵|鐵|線$|國道|縱谷|月台|TAI|轉乘|停車|出口|公車|出入口|慢行|暫停|隧道|市$|縣$|入口/,SIGN=[['#f0e4c6','#b84f32'],['#24493d','#f3e7c9'],['#b84f32','#fff3d6'],['#f3d384','#33302a'],['#e9e2d0','#24493d'],['#2f4a5c','#f5ead0'],['#f6efdd','#2a2724'],['#8c3b2c','#ffe2a6']];
function paintSign(g,name,i,S){const x=i%8*256*S,y=Math.floor(i/8)*64*S,haven=/晨燈/.test(name)?['#f4efe2','#1d6b66']:/夜鷺/.test(name)?['#22354f','#f6e3b4']:null,off=!!haven||official.test(name)&&!/便當|文具|豆干/.test(name),[bg,fg]=haven?haven:off?['#1f5145','#f6efdc']:SIGN[(i*5+name.length)%8],style=off?0:i%4,W=256*S,H=64*S;g.fillStyle=bg;g.fillRect(x,y,W,H);g.fillStyle=fg;
 if(off){g.fillRect(x+4*S,y+4*S,W-8*S,1.5*S);g.fillRect(x+4*S,y+H-5.5*S,W-8*S,1.5*S)}else if(style===1){g.fillRect(x,y+H-7*S,W,7*S)}else if(style===2){g.fillRect(x,y,9*S,H);g.fillRect(x+W-9*S,y,9*S,H)}else if(style===3){g.fillRect(x+5*S,y+5*S,W-10*S,1.6*S);g.fillRect(x+5*S,y+H-6.6*S,W-10*S,1.6*S);g.fillRect(x+5*S,y+5*S,1.6*S,H-10*S);g.fillRect(x+W-6.6*S,y+5*S,1.6*S,H-10*S)}
 g.textAlign='center';g.textBaseline='middle';const size=(name.length<=4?40:name.length<=6?33:26)*S;g.font=!off&&i%3!==1?'900 '+size+'px "Night Serif","Noto Serif TC","PMingLiU",serif':'900 '+size*.94+'px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';g.fillText(name,x+W/2,y+H/2+(style===1?-2*S:1*S),W-34*S)}
export class Assets{
 constructor(){
  this.geometries={box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(.5,.5,1,10),sphere:new T.IcosahedronGeometry(.5,1),cone:new T.ConeGeometry(.5,1,4)};
  this.surfaces=new Map(['brick','tile','plaster','stone','metal'].map(k=>[k,surfaceTexture(k)]));
  this.materials=new Map();this.labels=new Map();
  const S=this.fine=(globalThis.matchMedia?.('(pointer:fine)')?.matches??false)?2:1,canvas=document.createElement('canvas');canvas.width=canvas.height=2048*S;const g=canvas.getContext('2d');
  const names=[...new Set([...Object.values(SHOP_SIGNS).flat(),...SLICE_SIGNS,...REGION_SIGNS,...AMMO_SHOP_SITES.map(s=>s.name),'子彈・補給',...ROAD_DATA.map(r=>r.name),...LANDMARKS.map(l=>l.name),'臺中車站','捷運 · 綠線','繼光街','民族路','三民路','臺 中 驛','TAICHUNG STATION','TAIWAN BOULEVARD','台中 · 往西','P 停車場','公車站','慢行','國家歌劇院','逢甲夜市','一中街','草悟道','湖心亭',BANK_SIGN])];if(names.length>256)console.warn('sign atlas is full: '+names.length);
  names.forEach((name,i)=>{paintSign(g,name,i,S);this.labels.set(name,{u:(i%8)/8,v:1-(Math.floor(i/8)+1)/32,w:.125,h:1/32})});
  this.atlas=new T.CanvasTexture(canvas);this.atlas.colorSpace=T.SRGBColorSpace;this.atlas.anisotropy=2;
  this.signMaterial=new T.MeshStandardMaterial({map:this.atlas,emissiveMap:this.atlas,emissive:'#ffffff',emissiveIntensity:.65,roughness:.65,side:T.DoubleSide});
  const size=64,data=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);for(let i=0;i<size*size;i++){const v=92+((i*17^(i>>4)*53)%22);data.set([v,v+3,v+6,255],i*4);normal.set([125+(i%5),125+(i%7),254,255],i*4)}
  const map=new T.DataTexture(data,size,size);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(12,12);map.needsUpdate=true;
  const nmap=new T.DataTexture(normal,size,size);nmap.wrapS=nmap.wrapT=T.RepeatWrapping;nmap.repeat.set(16,16);nmap.needsUpdate=true;
  const roughData=new Uint8Array(size*size*4);for(let i=0;i<size*size;i++){const v=220+(i*13%31);roughData.set([v,v,v,255],i*4)}const roughnessMap=new T.DataTexture(roughData,size,size);roughnessMap.wrapS=roughnessMap.wrapT=T.RepeatWrapping;roughnessMap.repeat.set(4,4);roughnessMap.needsUpdate=true;
  this.roadMaterial=new T.MeshStandardMaterial({map,normalMap:nmap,roughnessMap,normalScale:new T.Vector2(.12,.12),color:'#85908e',roughness:.96,metalness:.035});
 }
 // The rest of the island has its own sheet of signs, painted the first time one is needed.
 islandLabels(){if(this.isle)return this.isle;const S=this.fine,rows=Math.ceil(ISLAND_SIGNS.length/8),H=rows*64,c=document.createElement('canvas'),map=this.isle=new Map();c.width=2048*S;c.height=H*S;const g=c.getContext('2d');ISLAND_SIGNS.forEach((name,i)=>{paintSign(g,name,i,S);map.set(name,{isle:true,u:(i%8)/8,v:1-(Math.floor(i/8)+1)/rows,w:.125,h:1/rows})});
  const t=this.isleAtlas=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;this.isleMaterial=new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:.65,roughness:.65,side:T.DoubleSide});if(this.onIsle)this.onIsle(this.isleMaterial);return map}
 material(color,kind='solid'){
  const id=color+kind;if(this.materials.has(id))return this.materials.get(id);
  if(kind==='blood'){const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false});this.materials.set(id,m);return m}
  if(kind==='contact'){const m=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vC=position.xz*2.;');s.fragmentShader='varying vec2 vC;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n {vec2 q=max(abs(vC)-vec2(.42),0.)/.58;diffuseColor.a*=.80*pow(clamp(1.-length(q),0.,1.),1.25);}')};this.materials.set(id,m);return m}
  if(kind==='smoke'){const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.5,depthWrite:false});this.materials.set(id,m);return m}
  if(kind==='paint'||kind==='tint'){const m=new T.MeshStandardMaterial({color,roughness:kind==='tint'?.12:.34,metalness:kind==='tint'?.1:.22,emissive:color,emissiveIntensity:kind==='tint'?.12:.1});this.materials.set(id,m);return m}
  if(kind==='combatGlow'){const m=new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.94,depthWrite:false});this.materials.set(id,m);return m}
  const m=new T.MeshStandardMaterial({color,...(this.surfaces.has(kind)?{map:this.surfaces.get(kind)}:{}),roughness:kind==='glass'?.32:.85,metalness:kind==='glass'?.38:.05,...(kind==='glow'?{emissive:color,emissiveIntensity:.75}:{}),...(kind==='vehicleGlass'?{transparent:true,opacity:.2,depthWrite:false,roughness:.2,metalness:0,side:T.DoubleSide}:{})});this.materials.set(id,m);return m;
 }
}

// These stand in the shade of the arcade, so a shadow of their own would never be seen.
const NO_SHADOW=/^(bl:(shop_|pillar_kit|win_slide|win_cage)|scooterBody)/;
// Shared geometry and palette; repeated details are one instanced draw per batch.
// Fitted windows have thousands of faces each. A plain block of the same outline throws their shade.
const FITTED=/^bl:(ac|win_\w+):/,JUTS=/^bl:win_(balcony|terrace|cage):/;
function stencil(assets,m){const src=m.geometry,g=src.userData.block||=(()=>{const b=src.boundingBox,h=Math.min(1.1,b.max.y-b.min.y),d=b.max.z-b.min.z;return new T.BoxGeometry(b.max.x-b.min.x,h,d*.94).translate((b.min.x+b.max.x)/2,b.min.y+h/2,b.min.z+d*.47)})();assets.unseen||=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});const o=new T.InstancedMesh(g,assets.unseen,m.count);o.instanceMatrix.copy(m.instanceMatrix);o.castShadow=true;o.boundingSphere=m.boundingSphere.clone();return o}
export class Builder{
 constructor(assets){this.assets=assets;this.batches=new Map();this.positions=[];this.uvs=[];this.normals=[];this.group=new T.Group();this.lamps=[];this.steam=[];this.special=[]}
 part(geometry,x,y,z,w,h,d,color,kind='solid',yaw=0){const key=geometry+':'+(kind==='glow'?color:'palette')+':'+kind;let batch=this.batches.get(key);if(!batch){batch={geometry,color:kind==='glow'?color:'#ffffff',kind,items:[]};this.batches.set(key,batch)}batch.items.push([x,y+(this.baseY||0),z,w,h,d,yaw,color,this.prop]);return this}
 box(...a){return this.part('box',...a)}
 cylinder(...a){return this.part('cylinder',...a)}
 sphere(...a){return this.part('sphere',...a)}
 label(text,x,y,z,w=8,yaw=0,h=w/4){let uv=this.assets.labels.get(text);if(!uv){uv=this.assets.islandLabels().get(text);if(!uv)return}const out=uv.isle?this.isle||(this.isle={positions:[],uvs:[],normals:[]}):this,c=Math.cos(yaw),s=Math.sin(yaw),coords=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,-.5],[.5,.5],[-.5,.5]];for(const [a,b]of coords){out.positions.push(x+a*w*c,y+b*h+(this.baseY||0),z-a*w*s);out.uvs.push(uv.u+(a+.5)*uv.w,uv.v+(b+.5)*uv.h);out.normals.push(s,0,c)}}
 finish(){const temp=new T.Object3D(),color=new T.Color();for(const b of this.batches.values()){const m=new T.InstancedMesh(this.assets.geometries[b.geometry],this.assets.material(b.color,b.kind),b.items.length);b.items.forEach((p,i)=>{temp.position.set(p[0],p[1],p[2]);temp.scale.set(p[3],p[4],p[5]);temp.rotation.set(0,p[6],0);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);if(b.kind!=='glow')m.setColorAt(i,color.set(p[7]));if(p[8])(p[8].inst||=[]).push([m,i,p[7]])});m.castShadow=b.kind!=='glow'&&b.kind!=='interior'&&!NO_SHADOW.test(b.geometry)&&!FITTED.test(b.geometry);m.receiveShadow=true;m.computeBoundingSphere();m.name=b.geometry;this.group.add(m);if(JUTS.test(b.geometry))this.group.add(stencil(this.assets,m))}
  for(const[q,material]of[[this,this.assets.signMaterial],[this.isle,this.assets.isleMaterial]])if(q?.positions.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uvs,2));g.computeBoundingSphere();const mesh=new T.Mesh(g,material);mesh.userData.ownedGeometry=true;this.group.add(mesh)}
  this.group.userData.lamps=this.lamps;this.group.userData.steam=this.steam;return this.group;
 }
}
export function disposeAssets(assets){for(const geometry of Object.values(assets.geometries))geometry.dispose();for(const material of assets.materials.values())material.dispose();for(const texture of assets.surfaces.values())texture.dispose();assets.atlas.dispose();assets.signMaterial.dispose();assets.isleAtlas?.dispose();assets.isleMaterial?.dispose();assets.roadMaterial.map?.dispose();assets.roadMaterial.normalMap?.dispose();assets.roadMaterial.roughnessMap?.dispose();assets.roadMaterial.dispose();assets.art?.dispose()}
export function disposeGroup(group){group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.ownedGeometry)o.geometry?.dispose();if(o.userData.ownedMaterial)o.material?.dispose()});group.removeFromParent()}
import {artTree} from '../art/Shapes.mjs';
export function tree(b,x,z,scale=1,color='#637f67',level=0){if(b.assets.art){artTree(b,x,z,scale,color,level);return}b.cylinder(x,2*scale,z,.4*scale,4*scale,.4*scale,'#776852');b.sphere(x,5*scale,z,4*scale,5*scale,4*scale,color);if(level===0){b.sphere(x+1.2*scale,4.7*scale,z+.6*scale,3.2*scale,3.5*scale,3.2*scale,'#7b936f');b.box(x,.1,z,2,.18,2,'#728271')}}
// Low globe lamp for parks and squares.
export function parkLamp(b,x,z,color='#ffdda8'){if(!(b.assets.tier>0)){lamp(b,x,z,0,color,1);return}b.part('bl:dome_lamp:body',x,0,z,1,1,1,'#ffffff','model');b.part('bl:dome_lamp:lamp',x,0,z,1,1,1,color,'glow');b.lamps.push({x,y:3.4,z,color})}
export function lamp(b,x,z,yaw=0,color='#ffdd9a',level=0){if(b.assets.tier>0&&level===0){const y=b.baseY||0;b.part('bl:street_lamp:body',x,0,z,1,1,1,'#ffffff','model',yaw);b.part('bl:street_lamp:lamp',x,0,z,1,1,1,color,'glow',yaw);const k=Math.abs(Math.sin(x*1.3+z*.7));if(k>.55)b.part('bl:banner:body',x,0,z,1,1,1,['#c9643a','#24493d','#d9a441','#8c3b2c'][Math.floor(k*89)%4],'model',yaw);b.lamps.push({x:x+Math.sin(yaw),y:7.75+y,z:z+Math.cos(yaw),color});return}b.cylinder(x,4,z,.14,8,.14,'#51615f');b.box(x+Math.sin(yaw)*.7,7.9,z+Math.cos(yaw)*.7,.9,.12,1.8,'#65746d','solid',yaw);b.box(x+Math.sin(yaw)*.9,7.8,z+Math.cos(yaw)*.9,.65,.09,1.2,color,'glow',yaw);b.lamps.push({x:x+Math.sin(yaw),y:7.7+(b.baseY||0),z:z+Math.cos(yaw),color});if(level===0)b.cylinder(x,.2,z,.42,.4,.42,'#74857a')}
