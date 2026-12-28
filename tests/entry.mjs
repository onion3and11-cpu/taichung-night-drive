// The long tests must really run when they are started, from any folder, and must stay quiet when another test takes them in.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sameFile} from './fixtures/main.mjs';
const W={windows:true,cwd:'C:\\遊戲 專案'};
for(const[file,arg,want]of[['C:\\遊戲 專案\\tests\\street-missions.mjs','tests\\street-missions.mjs',true],['C:\\遊戲 專案\\tests\\street-missions.mjs','tests/street-missions.mjs',true],['C:\\遊戲 專案\\tests\\street-missions.mjs','c:\\遊戲 專案\\tests\\street-missions.mjs',true],['C:\\a%20b#1\\tests\\x.mjs','C:\\a%20b#1\\tests\\x.mjs',true],['C:\\遊戲 專案\\tests\\street-missions.mjs','C:\\遊戲 專案\\tests\\stairs.mjs',false],['C:\\遊戲 專案\\tests\\street-missions.mjs',undefined,false]])assert.equal(sameFile(pathToFileURL(file,{windows:true}).href,arg,W),want,file+' '+arg);
console.log('PASS Windows paths: drive letters, slashes, blanks, Chinese names');
const root=fileURLToPath(new URL('../',import.meta.url)),dir=mkdtempSync(path.join(tmpdir(),'夜 行 測試 ')),run=(...a)=>spawnSync(process.execPath,a,{cwd:dir,encoding:'utf8',maxBuffer:1e8});
try{for(const d of['dist','tests'])cpSync(path.join(root,d),path.join(dir,d),{recursive:true});
 const book=path.join(dir,'紀錄.jsonl'),r=run('tests/street-missions.mjs','--quick','-v','--from=south','--record='+book);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/381 south ok/);assert.match(r.stdout,/RAN 1 chapters, \d+ retries, seeds 381/);const rows=readFileSync(book,'utf8').trim().split('\n').map(JSON.parse);assert(rows.some(x=>x.id==='south'&&x.ok&&x.chapter===25)&&rows.at(-1).done&&rows.at(-1).chapters===1);console.log('PASS started from a folder with Chinese and blanks in its name: the chapter ran and was written down');
 const abs=run(path.join(dir,'tests','stairs.mjs'),'closed');assert.equal(abs.status,0,abs.stderr);assert.match(abs.stdout,/PASS/);
 try{symlinkSync(path.join(dir,'tests'),path.join(dir,'連結'),'junction');const l=run('連結/stairs.mjs','closed');assert.match(l.stdout,/PASS/,l.stderr)}catch(e){if(e.code!=='EPERM')throw e}
 writeFileSync(path.join(dir,'tests','takes-in.mjs'),"import {fresh} from './street-missions.mjs';import './stairs.mjs';import './air-fire.mjs';if(typeof fresh!=='function')process.exit(3);console.log('only this');process.exit(0)");const q=run('tests/takes-in.mjs');assert.equal(q.status,0,q.stderr);assert.equal(q.stdout.trim(),'only this');console.log('PASS taken in by another test, they do not start themselves')
}finally{rmSync(dir,{recursive:true,force:true})}
