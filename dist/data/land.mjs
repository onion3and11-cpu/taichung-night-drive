// The shape of the whole island: height of the ground, what covers it, and where the water is.
import {LAND,DATA} from '../art/landData.mjs';
import {bytes,inflate} from '../art/Unpack.mjs';
export const {w:LW,h:LH,s:LS,x:LX,z:LZ}=LAND,SEA=-1.6;
const src=bytes(DATA),raw=inflate(src,0,src.length,LAND.n),N=LW*LH;
export const HEIGHT=new Float32Array(N),COVER=new Uint8Array(N),WET=new Uint8Array(N);
{const row=new Int32Array(LW);for(let j=0,k=0;j<LH;j++){let v=0;for(let i=0;i<LW;i++,k++){const z=raw[k]|raw[k+N]<<8;row[i]+=z&1?-(z+1>>1):z>>1;v+=row[i];HEIGHT[k]=v/16-2;const c=raw[k+2*N];COVER[k]=c&15;WET[k]=c>>4}}}
export function rise(x,z){const u=(x-LX)/LS,v=(z-LZ)/LS;if(!(u>=0&&v>=0&&u<LW-1&&v<LH-1))return SEA;const i=u|0,j=v|0,f=u-i,g=v-j,k=j*LW+i;return(HEIGHT[k]*(1-f)+HEIGHT[k+1]*f)*(1-g)+(HEIGHT[k+LW]*(1-f)+HEIGHT[k+LW+1]*f)*g}
export function wetness(x,z){const u=(x-LX)/LS,v=(z-LZ)/LS;if(!(u>=0&&v>=0&&u<LW-1&&v<LH-1))return 0;const i=u|0,j=v|0,f=u-i,g=v-j,k=j*LW+i;return((WET[k]*(1-f)+WET[k+1]*f)*(1-g)+(WET[k+LW]*(1-f)+WET[k+LW+1]*f)*g)/15}
// 0 sea, 1 plain, 2 woods, 3 high woods, 4 alpine grass, 5 summit, 6 beach, 7 town, 8 tea, 9 palms, 10 fish pond, 11 cliff, 12 gravel
export function coverAt(x,z){const i=Math.round((x-LX)/LS),j=Math.round((z-LZ)/LS);return i<0||j<0||i>=LW||j>=LH?0:COVER[j*LW+i]}
export const slopeAt=(x,z)=>Math.hypot(rise(x+12,z)-rise(x-12,z),rise(x,z+12)-rise(x,z-12))/24;
