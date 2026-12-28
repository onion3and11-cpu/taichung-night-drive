// Was this file started by hand, or taken in by another test? Works for Windows drive letters, blanks, Chinese names and links.
import {realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const real=p=>{try{return realpathSync.native(p)}catch{return p}};
export function sameFile(url,arg,{windows=process.platform==='win32',cwd=process.cwd()}={}){
 if(!arg)return false;const P=windows?path.win32:path.posix,here=windows===(process.platform==='win32'),tidy=p=>{const q=P.normalize(P.resolve(cwd,p));const r=here?real(q):q;return windows?r.toLowerCase():r};
 return tidy(fileURLToPath(url,{windows}))===tidy(arg)}
export const isMain=url=>sameFile(url,process.argv[1]);
