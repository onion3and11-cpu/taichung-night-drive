import * as T from '../three.module.js';
import {clamp} from '../core.mjs';
import {lift} from '../data/west.mjs';
import {LOOK} from './Rain.mjs';
import {City,mirrors} from './City.mjs';
// Hand-keyed colour script for central Taichung: pale mornings, amber dusk, teal night.
const K=[
 {t:0,top:'#07121d',mid:'#12273a',low:'#2c3a45',sun:'#9db8d8',si:.55,hs:'#7f9fbd',hg:'#6b5a50',hi:1.25,env:.62,exp:1.42,fog:'#1b2c39',n:1,el:.9,az:-.7},
 {t:5,top:'#0b1a28',mid:'#1d3547',low:'#56505a',sun:'#9db8d8',si:.5,hs:'#7f9fbd',hg:'#6b5a50',hi:1.2,env:.62,exp:1.38,fog:'#25353f',n:1,el:.8,az:-.7},
 {t:6.4,top:'#5f8fb0',mid:'#b9cfd0',low:'#f4d2ab',sun:'#ffd7a6',si:2.1,hs:'#c3d8e2',hg:'#a08f78',hi:.75,env:.75,exp:1.02,fog:'#cdd0c4',n:0,el:.28,az:-1.1},
 {t:9.5,top:'#3f86b8',mid:'#9cc7da',low:'#e7ebe0',sun:'#fff0d4',si:3.5,hs:'#cfe2ee',hg:'#c2ab8c',hi:1.25,env:1.0,exp:1.02,fog:'#c4d6d8',n:0,el:.85,az:-.75},
 {t:15,top:'#3b7fb0',mid:'#9ec6d6',low:'#efe8d4',sun:'#ffecc8',si:3.5,hs:'#cfe2ee',hg:'#c6ae8c',hi:1.25,env:1.0,exp:1.02,fog:'#cbd6d2',n:0,el:.75,az:.7},
 {t:17.3,top:'#44739a',mid:'#c9b9a2',low:'#ffbf79',sun:'#ffb566',si:3.4,hs:'#b7c1cd',hg:'#a27c5c',hi:1.0,env:.95,exp:1.12,fog:'#d9b48f',n:.15,el:.24,az:1.05},
 {t:18.3,top:'#1d3a56',mid:'#8a6d7d',low:'#f08a55',sun:'#ff9a5e',si:1.35,hs:'#9aa3bd',hg:'#93694f',hi:1.05,env:.78,exp:1.28,fog:'#7a6166',n:.85,el:.2,az:1.1},
 {t:19.4,top:'#0c1c2c',mid:'#25394e',low:'#8d5548',sun:'#8fb0d4',si:.6,hs:'#8199b8',hg:'#79604f',hi:1.2,env:.66,exp:1.4,fog:'#33394a',n:1,el:.75,az:-.6},
 {t:21,top:'#07121d',mid:'#142b3e',low:'#3a444c',sun:'#9db8d8',si:.55,hs:'#7f9fbd',hg:'#6d5b50',hi:1.25,env:.62,exp:1.42,fog:'#1d2d3a',n:1,el:.9,az:-.7},
 {t:24,top:'#07121d',mid:'#12273a',low:'#2c3a45',sun:'#9db8d8',si:.55,hs:'#7f9fbd',hg:'#6b5a50',hi:1.25,env:.62,exp:1.42,fog:'#1b2c39',n:1,el:.9,az:-.7}];
const COL=['top','mid','low','sun','hs','hg','fog'],NUM=['si','hi','env','exp','n','el','az'],A=new T.Color(),B=new T.Color();
const keys=K.map(k=>({...k,...Object.fromEntries(COL.map(c=>[c,new T.Color(k[c])]))}));
export class Atmosphere{
 constructor(scene,renderer,environment,streetView,assets){Object.assign(this,{scene,renderer,environment,streetView,assets});this.now=Object.fromEntries(COL.map(c=>[c,new T.Color()]));this.envAt=null;this.sunDir=new T.Vector3();this.rain=this.gloom=this.wetness=this.flash=0;this.night=1;
  const m=streetView.skyMaterial;m.uniforms.sunDir={value:this.sunDir};m.uniforms.sunCol={value:this.now.sun};m.uniforms.clock={value:0};m.uniforms.cover={value:.4};m.uniforms.dark={value:1};
  m.fragmentShader=`varying vec3 v;uniform vec3 top,mid,low,sunDir,sunCol;uniform float night,dark,clock,cover;
   float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
   void main(){vec3 d=normalize(v);float y=max(0.,d.y);vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.7,y));float s=max(0.,dot(d,sunDir));c+=sunCol*(pow(s,6.)*.16+pow(s,64.)*.35)*(1.-dark*.85);c+=sunCol*smoothstep(.9994,.9998,s)*3.*(1.-dark);
   // Two decks: heaped clouds lit from the sun's side, and thin streaks far above that catch the last light.
   vec2 q=d.xz/(y+.16),sd=normalize(sunDir.xz+1e-4);float f=fbm(q*1.15+clock*.004),g=fbm(q*2.6-clock*.003+f),den=f*.72+g*.36,ahead=n2((q+sd*.34)*1.15+clock*.004)*.36+n2((q+sd*.16)*2.6+f)*.18+den*.46;
   float cl=smoothstep(1.-cover,1.18-cover*.55,den)*smoothstep(.015,.2,y),lift=clamp((den-ahead)*3.2+.5,0.,1.),thick=smoothstep(1.-cover,1.42-cover*.5,den),glow=pow(s,3.);
   float ci=fbm(vec2(dot(q,sd)*.42,dot(q,vec2(-sd.y,sd.x))*2.3)+f*.5+7.);ci=smoothstep(.50,.86,ci)*smoothstep(.03,.30,y)*(.55-.35*cover);c=mix(c,mix(mix(mid,vec3(1.),.45),sunCol,.55)*(1.+glow*.35),ci*(1.-dark*.72));
   vec3 shade=mix(mid,top,.42)*mix(1.06,.80,thick),lit=mix(mix(mid,vec3(1.),.66),sunCol,.42)*1.10,body=mix(shade,lit,lift)+sunCol*glow*(1.-thick)*.40;c=mix(c,mix(body,mix(mid,top,.35)*(1.05+lift*.35),dark),cl*.90);
   vec2 sq=d.xz/(.35+y)*260.,r=floor(sq),o=fract(sq)-.5-(vec2(h(r+5.),h(r+11.))-.5)*.5;float mag=h(r+3.);c+=mix(vec3(.72,.82,1.),vec3(1.,.86,.70),h(r+7.))*step(.9955,h(r))*smoothstep(.10+.20*mag,.0,length(o))*smoothstep(.10,.4,y)*night*(.35+1.3*mag*mag)*(1.-cl)*(1.-ci);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`;m.needsUpdate=true;
  // Reflections come from a tiny room lit with the same sky, sun and street-lamp colours.
  if(renderer.capabilities&&renderer.properties){this.pmrem=new T.PMREMGenerator(renderer);this.envScene=new T.Scene();this.envSky=new T.Mesh(new T.SphereGeometry(40,24,16),m);this.envScene.add(this.envSky);this.envLamps=new T.Group();for(let i=0;i<14;i++){const w=new T.Mesh(new T.BoxGeometry(2.2+(i%3),.7+(i%2)*2.4,.2),new T.MeshBasicMaterial({color:['#ffb562','#fff0d0','#58c9b8','#ff7d5c','#ffd28a'][i%5]}));const a=i/14*6.283;w.position.set(Math.cos(a)*15,1.5+(i*37%5)*1.3,Math.sin(a)*15);w.lookAt(0,2,0);this.envLamps.add(w)}this.envScene.add(this.envLamps);const floor=new T.Mesh(new T.CircleGeometry(39,24),new T.MeshBasicMaterial({color:'#3b3c3c'}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.4;this.envFloor=floor;this.envScene.add(floor);this.city=new City(m);this.road=new T.Color()}
 }
 sample(t){let i=0;while(i<keys.length-2&&t>=keys[i+1].t)i++;const a=keys[i],b=keys[i+1],f=clamp((t-a.t)/(b.t-a.t),0,1),s=f*f*(3-2*f);for(const c of COL)this.now[c].lerpColors(a[c],b[c],s);for(const n of NUM)this.now[n]=a[n]+(b[n]-a[n])*s;return this.now}
 // Weather arrives and leaves over time: cloud first, then rain, and the ground dries last.
 weather(game,dt){const wet=game.weather==='rain'?1:0,dull=game.weather!=='clear'?1:0,go=(v,to,up,down)=>v<to?Math.min(to,v+dt/up):Math.max(to,v-dt/down);if(this.settled!==true){this.settled=true;this.gloom=dull;this.rain=wet;this.wetness=wet}
  this.gloom=go(this.gloom,Math.max(dull,this.rain),7,12);this.rain=go(this.rain,wet&&this.gloom>.55?1:0,9,6);this.wetness=go(this.wetness,this.rain>.15?1:0,14,75)}
 settle(game){this.settled=false;this.weather(game,0)}
 // Paint, glass and road get the street of City.mjs while it is dark or wet; on a clear day they keep the light they always had.
 mirror(look,on,rain,k){const use=look&&(on>.3||rain>.3),old=this.cityRT;this.cityRT=use?this.city.make(this.pmrem,{night:Math.max(on,rain*.35),wet:this.wetness,low:this.road.copy(k.low).lerp(k.mid,.4),ground:A.copy(k.hg).multiplyScalar(on>.5?.10:.45)}):null;this.dress();old?.dispose()}
 // The number of materials grows as new cars come by, so late ones are dressed here too.
 dress(){const map=this.cityRT?.texture||null,a=this.assets;this.dressed=a.materials.size;for(const[id,m]of a.materials)if(mirrors(id)&&m.isMeshStandardMaterial&&m.envMap!==map&&(m.envMap===null||m.userData.city)){m.userData.city=true;m.userData.env0??=m.envMapIntensity;m.envMap=map}const r=a.roadMaterial;if(r.isMeshStandardMaterial)r.envMap=map}
 // A map of one's own is not dimmed with the scene, so that is done here.
 shine(env){const a=this.assets;if(this.cityRT&&a.materials.size!==this.dressed)this.dress();if(!this.cityRT)return;for(const[id,m]of a.materials)if(m.userData.city&&m.envMap)m.envMapIntensity=(m.userData.env0??1)*env*(this.sheen||1)*(id.endsWith('paint')?1.15:1);a.roadMaterial.envMapIntensity=env*.34}
 update(game,p,dt){this.weather(game,dt);const k=this.sample(game.time),e=this.environment,rain=this.rain,gloom=this.gloom,m=this.streetView.skyMaterial.uniforms,flash=this.flash;
  const look=LOOK.on.value;LOOK.rain.value=rain;LOOK.time.value=game.clock%100;LOOK.drift.value=game.clock%6283;LOOK.pave.value=look?this.wetness:0;LOOK.soft.value=look?k.n:0;LOOK.bead.value=look?Math.max(rain,this.wetness*.5):0;
  if(gloom>0){const grey=A.set(k.n>.5?look?'#2c3944':'#22303a':'#9fb0b6').lerp(B.set(k.n>.5?look?'#27333e':'#1a262e':'#75868e'),rain);for(const c of ['top','mid','low','fog'])k[c].lerp(grey,gloom*(.5+rain*.22));k.si*=1-gloom*(.55+rain*.2)}k.hi*=1-rain*.34*(1-k.n);k.env*=1-rain*.35*(1-k.n);k.exp*=1-rain*.10*(1-k.n);if(look){const w=rain*k.n;k.hs.lerp(A.set('#8da0b8'),w*.7);k.hi*=1+w*.12;k.hg.lerp(A.set('#5a5a60'),w*.5);
   // Low cloud over a lit city: the brightest part of the sky is just above the roofs, and the far end of the street fades into it.
   k.low.lerp(A.set('#59606a'),w*.75);k.mid.lerp(A.set('#313d49'),w*.6);k.top.lerp(A.set('#1b252f'),w*.7);k.fog.lerp(A.set('#3d4853'),w*.8)}
  if(flash>.02){A.set('#c9dcff');for(const c of ['top','mid','low'])k[c].lerp(A,flash*.55);k.fog.lerp(A,flash*.3);k.hs.lerp(A,flash);k.hi+=flash*3.2}
  const ce=Math.cos(k.el);this.sunDir.set(Math.sin(k.az)*ce,Math.sin(k.el),-Math.cos(k.az)*ce).normalize();m.top.value.copy(k.top);m.mid.value.copy(k.mid);m.low.value.copy(k.low);m.night.value=k.n*(1-gloom);m.dark.value=k.n;m.clock.value=game.clock;m.cover.value=.42+gloom*.3+rain*.23;
  e.sun.shadow.normalBias=.45;e.sun.shadow.bias=-.0009;e.sun.color.copy(k.sun);e.sun.intensity=k.si;const land=lift(p.x,p.z)+(p.height>6?p.height*.8:0);e.sun.position.set(p.x+this.sunDir.x*120,land+Math.max(20,this.sunDir.y*120),p.z+this.sunDir.z*120);e.sun.target.position.set(p.x,land,p.z);e.hemi.color.copy(k.hs);e.hemi.groundColor.copy(k.hg);e.hemi.intensity=k.hi*(this.pmrem?1:2.1);
  this.scene.background?.copy?.(k.fog);this.scene.fog.color.copy(k.fog);this.scene.fog.density=.0017+rain*(look?.0021+k.n*.0032:.0017);e.rain.visible=false;this.renderer.toneMappingExposure=k.exp;this.night=k.n;
  const a=this.assets,on=k.n;if(a.art){a.art.wind.value=game.clock;a.art.lit.value=.04+on*1.1;a.art.shop.value=.42+on*.95;const u=a.roadMaterial.userData.wet;if(u)u.value=Math.max(this.wetness,on*.22)}a.roadMaterial.color.set(on>.5?'#6f757b':'#7a7a78');a.roadMaterial.roughness=.96;
  a.signMaterial.emissiveIntensity=.06+on*.62;if(a.isleMaterial)a.isleMaterial.emissiveIntensity=.06+on*.62;const sheen=this.sheen=look?1+this.wetness*(.25+on*.55):1;for(const[id,mat]of a.materials){if(id.endsWith('glow')&&mat.emissive)mat.emissiveIntensity=.05+on*1.25;else if((/(glass|paint|tint)$/.test(id)||mat.userData.city)&&mat.envMapIntensity!==undefined){mat.userData.env0??=mat.envMapIntensity;mat.envMapIntensity=mat.userData.env0*sheen}}for(const l of e.lights)if(l.intensity){l.intensity=150*on*(l.userData?.power||1);if(look&&rain>.02)l.color.lerp(A.set('#ffb869'),rain*.55)}
  if(this.pmrem){const tag=(look?'n':'o')+Math.round(game.time*3)+game.weather+Math.round(this.gloom*2)+Math.round(rain*2);if(tag!==this.envAt&&(this.envAt===null||(this.wait=(this.wait||0)+dt)>.4)){this.envAt=tag;this.wait=0;this.envLamps.visible=on>.3;this.envFloor.material.color.copy(k.hg).multiplyScalar(on>.5?.35:.8);if(look)this.envFloor.material.color.lerp(A.set(on>.5?'#5a4a3c':'#8c9396'),this.wetness*.5);this.envLamps.scale.y=look?1+this.wetness*.9:1;this.envLamps.children.forEach((w,i)=>{w.visible=!look||i%5!==3||this.wetness<.05});const old=this.rt;this.rt=this.pmrem.fromScene(this.envScene,.035,.1,60);this.scene.environment=this.rt.texture;old?.dispose();this.mirror(look,on,rain,k)}this.scene.environmentIntensity=k.env;this.shine(k.env)}
 }
}
