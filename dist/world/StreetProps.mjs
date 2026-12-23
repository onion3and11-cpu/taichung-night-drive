import {lamp,tree} from './Geometry.mjs';
import {artScooter} from '../art/Shapes.mjs';
export function streetProp(b,p,level=0){const x=p.x,z=p.z,yaw=p.yaw||0,dx=Math.sin(yaw),dz=Math.cos(yaw),part=(side,y,along,w,h,d,color,kind='solid')=>b.box(x+side*dz+along*dx,y,z-side*dx+along*dz,w,h,d,color,kind,yaw);
 if(p.kind==='scooter'&&b.assets.art){artScooter(b,p,level);return}
 if(b.assets.tier>0&&level===0){const M=(n,tint='#ffffff',part='body',kind='model',y=0,k=1)=>b.part('bl:'+n+':'+part,x,y,z,k,k,k,tint,kind,yaw),plain={utility:'utility_box',bin:'street_bin',hydrant:'hydrant',bollard:'bollard',cone:'road_cone',guardrail:'guardrail',busstop:'busstop'}[p.kind];if(plain){M(plain);if(p.kind==='busstop')b.label('臺中車站公車站',x,3.62,z,2.1,yaw,.4);return}
  if(p.kind==='planter'){const lo=b.assets.tier===2?'':'_lo';M('planter');M('shrub'+lo,['#7f9f4e','#93b05e','#6f9145'][Math.floor(Math.abs(x*3+z))%3],'leaf','model:leaf',.52,1);return}}
 if(p.kind==='planter'&&b.assets.art){part(0,.26,0,1.2,.52,.8,'#a39a88','stone');b.part('leafB',x,.72,z,1.5,1,1.2,'#6f8a4a','leaf');b.part('leafB',x+.3,.8,z,.9,.8,.9,'#86944c','leaf',2);return}
 if(p.kind==='lamp')return lamp(b,x,z,yaw,'#ffdda8',level);
 if(p.kind==='tree')return tree(b,x,z,.8,'#64785e',level);
 if(p.kind==='utility'){part(0,.62,0,.85,1.24,.52,'#909b8b','metal');part(0,.62,.27,.62,.9,.02,'#748375');part(.19,.66,.3,.04,.15,.03,'#c8ccb8');for(let h=.36;h<.9;h+=.12)part(-.1,h,.285,.26,.025,.015,'#4a6058');}
 if(p.kind==='bin'){b.cylinder(x,.53,z,.62,1.06,.62,'#586c61');b.cylinder(x,1.07,z,.65,.1,.65,'#a8b0a1');part(0,.93,.32,.34,.16,.02,'#273d3a')}
 if(p.kind==='hydrant'){b.cylinder(x,.48,z,.24,.85,.24,'#af6350');b.sphere(x,.94,z,.36,.24,.36,'#ba745c');part(0,.72,0,.55,.17,.17,'#b78962');b.cylinder(x,.08,z,.44,.16,.44,'#8b8a70')}
 if(p.kind==='planter'){part(0,.28,0,1.2,.56,.8,'#8b9585','stone');b.sphere(x,.65,z,1.25,.75,.95,'#71856b');b.sphere(x+.34,.77,z,.55,.55,.65,'#92a17b')}
 if(p.kind==='bollard'){b.cylinder(x,.43,z,.15,.86,.15,'#64796f');b.cylinder(x,.65,z,.16,.08,.16,'#e0d3ad','glow')}
 if(p.kind==='cone'){b.part('cone',x,.42,z,.35,.72,.35,'#bd7c53');part(0,.06,0,.48,.1,.48,'#3b4d49');b.cylinder(x,.45,z,.24,.11,.24,'#ddd7b8')}
 if(p.kind==='guardrail'){for(const s of [-1,1])part(s*1.2,.5,0,.09,1,.09,'#7f968b','metal');part(0,.86,0,2.7,.1,.1,'#a8b8a8','metal');part(0,.44,0,2.7,.05,.06,'#819586')}
 if(p.kind==='busstop'){b.cylinder(x,1.7,z,.12,3.4,.12,'#758b7a');part(0,2.9,0,.85,.95,.15,'#dddcc7');part(0,2.89,.081,.65,.7,.02,'#416b62');b.label('臺中車站公車站',x,3.58,z,2.1,yaw,.4);for(let i=0;i<4;i++)part(0,1.35+i*.13,.08,.42,.035,.02,'#d3cdb4');part(1.3,.46,0,1.7,.09,.48,'#91866d');for(const s of [.7,1.8])part(s,.23,0,.12,.46,.4,'#657b6c')}
 if(p.kind==='scooter'){part(0,.65,0,.6,.6,1.5,'#9a9384');part(0,.96,-.15,.62,.14,.8,'#354648');part(0,1.01,.55,.6,.7,.3,'#ac9e83');part(0,1.36,.53,.94,.065,.1,'#8c9e97');for(const sign of [-1,1])b.sphere(x+dx*sign*.64,.31,z+dz*sign*.64,.4,.6,.4,'#2d3c3d');if(level===0)for(const s of [-1,1]){part(s*.4,1.5,.5,.035,.3,.035,'#a4b1a6');part(s*.4,1.65,.5,.19,.12,.06,'#7e9690')}}
 if(p.kind==='parkedcar'){part(0,.62,0,1.82,.68,4.1,'#a9afa3');part(0,1.16,-.15,1.6,.75,2.1,'#4a676a','glass');part(0,1.56,-.15,1.7,.12,2.15,'#b8b9a7');for(const s of [-1,1])for(const end of [-1.25,1.25])b.sphere(x+s*.86*dz+end*dx,.36,z-s*.86*dx+end*dz,.45,.7,.45,'#283e3e');for(const s of [-1,1])part(s*.6,.78,2.06,.4,.19,.05,'#c9c2a1')}
}
