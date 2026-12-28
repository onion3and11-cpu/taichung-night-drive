// After an update nobody may get old and new files mixed: every module is asked for with the mark of its own contents.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const dist=path.join(path.dirname(fileURLToPath(import.meta.url)),'../dist'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),at=html.indexOf('<script type="importmap">'),map=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
assert(at>0&&at<html.indexOf('rel="modulepreload"')&&at<html.search(/<script type="module"/),'the map has to come first');
const mark=f=>createHash('sha256').update(fs.readFileSync(path.join(dist,f))).digest('hex').slice(0,8);
for(const[k,v]of Object.entries(map)){const f=k.slice(2);assert.equal(v,k+'?v='+mark(f),f+': run node scripts/build-app.mjs')}
const seen=new Set(),visit=f=>{if(seen.has(f))return;seen.add(f);for(const m of fs.readFileSync(path.join(dist,f),'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g))visit(path.posix.join(path.posix.dirname(f),m[1]))};visit('main.mjs');visit('app.mjs');
for(const f of seen)if(!['main.mjs','app.mjs'].includes(f))assert(map['./'+f],f+' has no mark');for(const f of['main.mjs','app.mjs'])assert(html.includes('src="'+f+'?v='+mark(f)+'"'),f);
let n=0;for(const m of html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)){n++;assert(Object.values(map).includes('./'+m[1]),m[1]+' would be fetched twice')}assert(n>150);
assert(/ignoreSearch:true/.test(fs.readFileSync(path.join(dist,'sw.js'),'utf8')),'the offline copy has to answer to them');
console.log('PASS '+(seen.size)+' modules are asked for by the mark of their contents, '+n+' of them ahead of time; old and new files cannot be mixed');
