import * as T from '../three.module.js';
// What paint, glass and wet asphalt mirror at night and in rain: a ring of made-up street, drawn here in code and used nowhere
// else. Dark roofs against the sky, rows of windows with few of them lit, a band of shopfronts at street height and lamps
// above it, with gaps where the streets run on. It is not a picture of the place one stands in; it only has its shapes.
const W=1024,H=128,LOW=-1.4,TOP=15.5,R=15;
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LIT=[[255,196,118],[255,222,168],[214,232,238],[255,170,96]],SHOP=[[255,214,150],[255,236,204],[196,236,226],[255,188,132],[255,214,140]],WALL=[[96,90,82],[104,82,70],[84,92,92],[112,104,90]];
// RGB is the colour of a lit part, or of the wall in daylight; alpha says which: 0 sky, about .25 wall, above .5 a light of that strength.
export function cityPixels(){const d=new Uint8Array(W*H*4),r=rng(8406),put=(x,y,c,a)=>{if(y<0||y>=H)return;d.set([...c,a],(y*W+((x%W)+W)%W)*4)},row=m=>Math.round((m-LOW)/(TOP-LOW)*H);
 for(let x=0;x<W;){const w=22+Math.floor(r()*34),q=((x+w/2)/W*4)%1,gap=Math.min(q,1-q),street=gap<.10,wall=WALL[Math.floor(r()*4)],top=row(street?1.6+r()*1.2:gap<.2?6+r()*3.5:7+r()*8),step=5+Math.floor(r()*2);
  for(let i=0;i<w&&x+i<W;i++)for(let y=0;y<top;y++)put(x+i,y,wall.map(v=>v*(.8+.2*(i%step?1:.6))),64);
  if(!street){for(let y=row(3.6);y<top-4;y+=7)for(let i=3;i<w-4;i+=step)if(r()<.24){const c=LIT[Math.floor(r()*4)],s=150+r()*60;for(let a=0;a<step-2;a++)for(let b=0;b<4;b++)if(x+i+a<W)put(x+i+a,y+b,c,s)}
   // Shops: some bright, some half shut, some dark, each with a board above.
   const open=r();if(open>.22){const c=SHOP[Math.floor(r()*5)],s=open>.6?250:190;for(let i=2;i<w-2;i++)if(x+i<W){for(let y=row(-.5);y<row(1.5);y++)put(x+i,y,c,s-(i%9<1?90:0));if(open>.45)for(let y=row(1.9);y<row(2.6);y++)put(x+i,y,SHOP[Math.floor((open*50)%5)],205)}}}
  x+=w}
 for(let k=0;k<4;k++)for(const[o,h,n]of[[.030,1.9,1],[-.030,1.9,1],[.055,2.8,2],[-.055,2.8,2],[.115,5.4,4],[-.115,5.4,4],[.19,9.2,3],[-.19,9.2,3]]){const x=Math.round((k/4+o)*W),y=row(h);for(let a=-n;a<=n;a++)for(let b=-1;b<=(n>2?1:0);b++)put(x+a,y+b,[255,198,124],255)}
 return{data:d,width:W,height:H}}
export class City{
 constructor(sky){const p=cityPixels(),t=this.texture=new T.DataTexture(p.data,p.width,p.height);t.wrapS=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;
  this.scene=new T.Scene();this.sky=new T.Mesh(new T.SphereGeometry(40,24,16),sky);this.uniforms={map:{value:t},on:{value:1},air:{value:new T.Color()},haze:{value:0}};
  this.ring=new T.Mesh(new T.CylinderGeometry(R,R,TOP-LOW,64,1,true),new T.ShaderMaterial({side:T.BackSide,transparent:false,uniforms:this.uniforms,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;uniform float on,haze;uniform vec3 air;varying vec2 v;void main(){vec4 c=texture2D(map,v);if(c.a<.12)discard;float lit=smoothstep(.45,.62,c.a),power=smoothstep(.55,1.,c.a);vec3 rgb=c.rgb*c.rgb,wall=rgb*air*1.5;gl_FragColor=vec4(mix(mix(wall,air,haze*.35),rgb*(.8+5.*power*power),lit*on),1.);}'}));
  this.ring.position.y=(TOP+LOW)/2;this.floor=new T.Mesh(new T.CircleGeometry(39,24),new T.MeshBasicMaterial());this.floor.rotation.x=-Math.PI/2;this.floor.position.y=LOW;this.scene.add(this.sky,this.ring,this.floor)}
 // One finished reflection for this light. The caller frees the one before.
 make(pmrem,{night,wet,low,ground}){this.uniforms.on.value=night;this.uniforms.air.value.copy(low);this.uniforms.haze.value=wet;this.floor.material.color.copy(ground);return pmrem.fromScene(this.scene,0,.1,60)}
 dispose(){this.texture.dispose();for(const m of[this.sky,this.ring,this.floor]){m.geometry.dispose();if(m!==this.sky)m.material.dispose()}}
}
// Which materials mirror the street: car paint, glass and bright metal, and the road.
export const mirrors=id=>/(glass|tint|paint|chrome)$/.test(id);
