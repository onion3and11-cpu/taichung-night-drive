// The ten-minute playtest: node tools/playtest/serve.mjs   then open http://127.0.0.1:8098
// It hands out the very same game files on an address of its own. A browser keeps saves per address, so whatever happens here never
// touches the progress of the game on port 8000. Choosing a starting point writes an ordinary save there and opens the game.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROUTE} from './route.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(here,'../../dist'),stops=JSON.parse(fs.readFileSync(path.join(here,'stops.json'))),KEY='taichung3d-station-v1';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/json','.woff2':'font/woff2','.ico':'image/x-icon'};
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),total=ROUTE.reduce((n,r)=>n+r.minutes,0);
const page=()=>`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>臺中夜行　${total} 分鐘試玩路線</title>
<style>body{margin:0;background:#f1e6cb;color:#26302b;font:17px/1.75 "Noto Sans TC","Microsoft JhengHei",sans-serif}main{max-width:820px;margin:0 auto;padding:44px 22px 70px}h1{font:900 34px/1.3 "Noto Serif TC","PMingLiU",serif;margin:0 0 8px}article{border-top:2px solid #24493d;padding:22px 0 26px;margin-top:26px}h2{font:900 23px/1.4 "Noto Serif TC","PMingLiU",serif;margin:0}p{margin:6px 0}ol{margin:12px 0 18px;padding-left:1.5em}li{margin:4px 0}small{color:#5d6a5f;font-size:15px}button{font:700 17px/1 inherit;font-family:inherit;padding:14px 22px;border:0;border-radius:4px;background:#24493d;color:#f1e6cb;cursor:pointer}button:hover,button:focus-visible{background:#8c3b2c}</style>
<main><h1>${total} 分鐘試玩路線</h1><p>每一站都是獨立的測試存檔，跟你平常玩的進度分開，不會互相影響。按「從這裡開始」就會打開遊戲，再按遊戲裡的「繼續」。要換下一站，按瀏覽器的上一頁或重新打開這一頁。</p>
${ROUTE.map(r=>{const s=stops.find(s=>s.id===r.id);return`<article><h2>${esc(s.name)}</h2><p>${esc(s.note)}</p><small>約 ${r.minutes} 分鐘　${esc(r.where)}</small><ol>${r.steps.map(t=>'<li>'+esc(t)+'</li>').join('')}</ol><button data-stop="${s.id}">從這裡開始</button></article>`}).join('')}</main>
<script>const S=${JSON.stringify(Object.fromEntries(stops.map(s=>[s.id,s.raw]))).replace(/</g,'\\u003c')};document.addEventListener('click',e=>{const id=e.target.dataset?.stop;if(!id)return;localStorage.setItem('${KEY}',S[id]);location.href='/'})</script></html>`;
export function serve({port=0,host='127.0.0.1'}={}){return new Promise(done=>{const server=http.createServer((q,r)=>{const u=new URL(q.url,'http://x'),p=decodeURIComponent(u.pathname),send=(d,t)=>{r.writeHead(200,{'content-type':t,'cache-control':'no-store'});r.end(d)};
  if(p==='/route'){send(page(),types['.html']);return}
  const file=path.join(dist,path.normalize(p==='/'?'/index.html':p));if(!file.startsWith(dist)||p==='/sw.js'){r.writeHead(404);r.end();return}
  fs.readFile(file,(e,d)=>{if(e){r.writeHead(404);r.end();return}send(p==='/'?d.toString('utf8').replace(/<script[^>]*src="app\.mjs[^>]*><\/script>/,''):d,types[path.extname(file)]||'application/octet-stream')})});server.listen(port,host,()=>done({port:server.address().port,close:()=>server.close()}))})}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const n=Number(process.argv.find(a=>a.startsWith('--port='))?.slice(7)||8098);if(n===8000){console.error('8000 是正式遊戲的位址，請換一個。');process.exit(1)}const s=await serve({port:n});console.log('試玩路線：http://127.0.0.1:'+s.port+'/route')}
