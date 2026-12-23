import * as T from '../three.module.js';

// Small shared, deterministic surface maps. No external texture downloads or per-building images.
export function surfaceTexture(kind){
 const size=128,data=new Uint8Array(size*size*4);let seed=9127;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  seed=(Math.imul(seed,1664525)+1013904223)|0;const noise=(seed>>>24)/255;let shade=226+noise*24;
  if(kind==='brick'){const row=Math.floor(y/8),xx=(x+(row%2)*12)%24;shade=(y%8<1||xx<1)?133:205+noise*42;}
  if(kind==='tile')shade=x%8===0||y%8===0?174:218+noise*30;
  if(kind==='plaster')shade=222+noise*25-(Math.sin(x*.12)*Math.cos(y*.21)+1)*5;
  if(kind==='stone')shade=(x%32<1||y%32<1)?175:220+noise*24;
  if(kind==='asphalt')shade=103+noise*67+(noise>.94?22:0);
  if(kind==='metal')shade=y%8===0?164:211+noise*24;
  const i=(y*size+x)*4;data.set([shade,shade,shade,255],i);
 }
 const texture=new T.DataTexture(data,size,size);texture.wrapS=texture.wrapT=T.RepeatWrapping;const repeat={brick:[4,6],tile:[4,5],stone:[4,4],plaster:[2,2],metal:[4,2]}[kind]||[1,1];texture.repeat.set(...repeat);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;return texture;
}
