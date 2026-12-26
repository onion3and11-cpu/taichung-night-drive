// Opens the game in a headless browser for pictures. Needs:  npm i playwright && npx playwright install chromium
import {chromium} from 'playwright';import {fileURLToPath} from 'url';
import http from 'http';import fs from 'fs';import path from 'path';
export async function open({root=fileURLToPath(new URL('../../dist',import.meta.url)),w=1280,h=720,quality=1,saved=null,touch=false}={}){
 const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp'};
 const srv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){console.log('404',q.url);r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(0);
 const url='http://127.0.0.1:'+srv.address().port+'/';
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push('PE '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CE '+m.text())});
 await page.addInitScript(([q,s])=>{localStorage.setItem('taichung-settings-v3',JSON.stringify({mode:null,quality:q}));if(s)localStorage.setItem('taichung3d-station-v1',s)},[quality,saved]);
 await page.goto(url,{timeout:180000});await page.waitForFunction(()=>!document.getElementById('start').disabled,null,{timeout:120000});
 // module handle
 await page.evaluate(async()=>{const s=document.querySelector('script[type=module]').src;window.M=await import(s)});
 return{page,errors,close:async()=>{await b.close();srv.close()}};
}
