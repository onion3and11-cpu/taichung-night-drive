// Runs every test file and checks what each one said, not only how it ended.
//   node tests/run-all.mjs            everything; the whole story with three seeds (about an hour)
//   node tests/run-all.mjs --quick    the story with one seed
//   node tests/run-all.mjs --only=stairs,cannon    --skip=street-missions    --out=folder
import {spawn} from 'node:child_process';
import {mkdirSync,mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),opt=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),quick=process.argv.includes('--quick'),only=opt('only')?.split(','),skip=opt('skip')?.split(',')||[];
const out=opt('out')||mkdtempSync(path.join(tmpdir(),'night-tests-'));mkdirSync(out,{recursive:true});const names=readdirSync(here).filter(f=>f.endsWith('.mjs')&&f!=='run-all.mjs').map(f=>f.slice(0,-4)).filter(n=>(!only||only.includes(n))&&!skip.includes(n)).sort((a,b)=>(a==='street-missions')-(b==='street-missions')||a.localeCompare(b));
const VM=new Set(['city-scene','scene-smoke']),rows=[];
for(const n of names){const book=path.join(out,'missions.jsonl'),args=[...(VM.has(n)?['--experimental-vm-modules']:[]),path.join(here,n+'.mjs'),...(n==='street-missions'?['-v','--record='+book,...(quick?['--quick']:[])]:[])],t=Date.now(),chunks=[];
 const code=await new Promise(r=>{const c=spawn(process.execPath,args,{cwd:path.dirname(here),stdio:['ignore','pipe','pipe']});c.stdout.on('data',d=>chunks.push(d));c.stderr.on('data',d=>chunks.push(d));c.on('error',()=>r(-1));c.on('close',(k,s)=>r(k??s))});
 const text=Buffer.concat(chunks).toString('utf8');writeFileSync(path.join(out,n+'.log'),text);const said=(text.match(/^\s*(PASS|✔|ok \d)/gm)||[]).length+Number(text.match(/^(?:#|ℹ) pass (\d+)/m)?.[1]||0);let why=code!==0?'ended with '+code:!said?'ended well but reported no check':'';
 if(n==='street-missions'&&!why){const log=readFileSync(book,'utf8').trim().split('\n').map(JSON.parse),end=log.at(-1);if(!end.done||end.chapters!==25*end.seeds.length)why='the story was not played through';else for(const s of end.seeds)if(new Set(log.filter(r=>r.seed===s&&r.ok).map(r=>r.id)).size!==25)why='chapters missing for seed '+s}
 rows.push({name:n,ok:!why,checks:said,seconds:Math.round((Date.now()-t)/1000),why});console.log((why?'FAIL ':'ok   ')+n.padEnd(22)+String(said).padStart(4)+' checks '+String(rows.at(-1).seconds).padStart(5)+' s'+(why?'  '+why:''))}
writeFileSync(path.join(out,'summary.json'),JSON.stringify({node:process.version,platform:process.platform,quick,rows},null,1));const bad=rows.filter(r=>!r.ok);console.log(rows.length-bad.length+' of '+rows.length+' test files passed; logs in '+out);process.exit(bad.length?1:0);
