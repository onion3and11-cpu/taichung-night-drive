// Pictures and numbers without a screen, for whoever has Playwright: node tools/art-check/shoot.mjs --root=../taichung-night-drive-v9.6 --out=folder [--views=a,b] [--q=0,1,2] [--measure=300] [--size=1280x720] [--look=old] [--hud=1]
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {serve} from './serve.mjs';
import {SCENES,SIZE} from './scenes.mjs';
const o=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d,{chromium}=createRequire(process.env.PLAYWRIGHT||process.cwd()+'/')('playwright');
const out=path.resolve(o('out','art-check')),[w,h]=(o('size')?.split('x').map(Number))||SIZE,n=+o('measure',0),s=await serve({root:o('root')?path.resolve(o('root')):undefined});fs.mkdirSync(out,{recursive:true});let bad=0;
async function one(view,q){const b=await chromium.launch({args:['--use-gl=angle','--use-angle='+(process.env.ANGLE||'swiftshader'),'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--js-flags=--expose-gc']});
 try{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&err.push(m.text().slice(0,400)));await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await p.goto(`http://127.0.0.1:${s.port}/?view=${view}&q=${q}&look=${o('look','')}&hud=${o('hud','')}`);await p.waitForFunction(()=>window.CHECK?.ready,null,{timeout:560000});const name=`${view}-q${q}${o('tag','')}`,rep=await p.evaluate(()=>CHECK.report());
  if(o('pictures','1')!=='0')await p.screenshot({path:path.join(out,name+'.png')});if(process.env.AFTER)for(const[i,js]of JSON.parse(process.env.AFTER).entries()){await p.evaluate(js);await p.screenshot({path:path.join(out,name+'-'+i+'.png')})}
  // In short pieces, so that a slow machine is not taken for a page that has stopped.
  // The finished frame is not shown while timing, or the browser would spend time on putting it on a page nobody sees.
  if(n){await p.evaluate(()=>{document.getElementById('world').style.display='none'});const t=[],calls=[],tris=[];for(let left=n,first=true;left>0;first=false){if(first)await p.evaluate(()=>CHECK.measure(0,30));const k=Math.min(50,left),r=await p.evaluate(k=>CHECK.measure(k,0),k);t.push(...r.t);calls.push(...r.c);tris.push(...r.g);left-=k}const mid=(a,k)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*k))];rep.speed={frames:t.length,median:+mid(t,.5).toFixed(1),p95:+mid(t,.95).toFixed(1),calls:mid(calls,.5),triangles:mid(tris,.5)}}
  rep.errors=err.filter(e=>!/offline|TUNNEL|ERR_FAILED|vibrate/.test(e));bad+=rep.errors.length;fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(rep,null,1));console.log(name,JSON.stringify({at:rep.player,cam:rep.camera,buffer:rep.buffer,traffic:rep.traffic,...rep.frameDraw,...rep.speed,errors:rep.errors}))}finally{await b.close().catch(()=>{})}}
for(const view of o('views',Object.keys(SCENES).join()).split(','))for(const q of o('q','0,1,2').split(','))for(let go=1;;go++)try{await one(view,q);break}catch(e){console.log('again',view,q,String(e.message).split('\n')[0]);if(go>3)throw e}
s.close();process.exit(bad?1:0);
