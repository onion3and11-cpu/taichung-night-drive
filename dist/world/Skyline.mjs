import {Builder} from './Geometry.mjs';
import {seeded} from './layout.mjs';
export function buildSkyline(assets,bounds,west=true){const art=!!assets.art,b=new Builder(assets),rng=seeded(721),cx=(bounds.minX+bounds.maxX)/2;
 for(let tier=0;tier<2;tier++)for(let n=art?Math.round(34*Math.min(2.2,Math.max(1,(bounds.maxX-bounds.minX)/850))):34,i=0;i<n;i++){const side=i%3,t=i/(n-1),margin=tier?220:45,w=9+rng()*17,d=12+rng()*15,h=10+rng()*(tier?34:18);let x=cx+(t-.5)*(bounds.maxX-bounds.minX+330),z=side===0?bounds.minZ-margin:bounds.maxZ+margin;if(side===2){if(!west&&i%2)continue;x=i%2?bounds.minX-margin:bounds.maxX+margin;z=art?bounds.minZ+t*(bounds.maxZ-bounds.minZ):52+t*210}
  b.box(x,h/2-.15,z,w,h,d,art?(tier?'#7b8583':['#c9bda6','#a9b3aa','#c4a58e'][i%3]):tier?'#586964':'#7f8c7e',art?'tile':'solid');if(art)for(let y=4;y<h-2;y+=3.3)for(let q=-.36;q<.4;q+=.24)for(const e of [-1,1]){const lit=(i*5+Math.round(y*3+q*20)+e)%5<2;b.box(x+q*w,y,z+e*(d/2+.04),w*.13,1.3,.06,lit?'#e3bd7c':'#344950',lit?'glow':'glass')}b.box(x,h+.6,z,w*.7,1.2,d*.65,tier?'#586964':'#8a9686');if(!tier&&!art)for(let y=4;y<h-2;y+=3.3)b.box(x,y,z-d/2-.025,w*.72,.52,.04,'#596c66');
 }
 const group=b.finish();group.name='Distant city silhouettes';group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});return group;
}
