// 臺中夜行 online server: serves the game, lets players see each other, keeps rankings and cloud saves.
// Node 18 or newer, no packages to install:  node server/server.mjs
import http from 'node:http';
import {createHash,randomBytes,randomInt} from 'node:crypto';
import {readFile,writeFile,rename,mkdir,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep,join} from 'node:path';
import {gzipSync} from 'node:zlib';
const here=fileURLToPath(new URL('.',import.meta.url)),ROOT=resolve(process.env.GAME_DIR||join(here,'..','dist')),DATA=resolve(process.env.DATA_DIR||join(here,'data')),PORT=Number(process.env.PORT)||8080,HOST=process.env.HOST||'0.0.0.0',ROOM=24,MAX_PEOPLE=Number(process.env.MAX_PLAYERS)||400,ALLOW=(process.env.ALLOW_ORIGIN||'').split(',').map(s=>s.trim()).filter(Boolean);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.woff':'font/woff','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8'};
// ---- stored data: one small file for rankings, one file per cloud save --------------------------------------------
const secret=t=>createHash('sha256').update('night:'+t).digest('hex').slice(0,40),NUM={wins:1e5,leap:150,speed:320,drift:1e6,sprint:9999,money:999999};
const text=v=>[...String(v??'').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('')||'夜行人';
let ranks={},dirty=false,writing=null,soon=null;await mkdir(join(DATA,'saves'),{recursive:true});try{const r=JSON.parse(await readFile(join(DATA,'ranks.json'),'utf8'));if(r&&typeof r==='object')ranks=r}catch{}
const write=async(file,body)=>{const t=file+'.'+process.pid+'.tmp';await writeFile(t,body);await rename(t,file)};
// One write at a time. Whoever asks to save while one is under way waits for that one and then writes what is newer.
const flush=async()=>{while(writing)await writing;if(!dirty)return;writing=put();try{await writing}finally{writing=null}};
// Written shortly after a change, because a window that is closed or a process that is killed gives no warning.
const later=()=>{dirty=true;soon??=setTimeout(()=>{soon=null;flush()},400);soon.unref?.()};
const put=async()=>{dirty=false;const l=Object.entries(ranks);if(l.length>5000)ranks=Object.fromEntries(l.sort((a,b)=>(b[1].at||0)-(a[1].at||0)).slice(0,4000));await write(join(DATA,'ranks.json'),JSON.stringify(ranks)).catch(e=>{dirty=true;console.error('ranks not saved:',e.message)})};setInterval(flush,5000).unref();
// ---- a small allowance per address, refilled steadily -------------------------------------------------------------
const pots=new Map(),allow=(key,cost=1,size=40,rate=2)=>{const now=Date.now()/1000;let p=pots.get(key);if(!p){if(pots.size>20000)pots.clear();pots.set(key,p={n:size,t:now})}p.n=Math.min(size,p.n+(now-p.t)*rate);p.t=now;if(p.n<cost)return false;p.n-=cost;return true};
const who=req=>process.env.TRUST_PROXY?String(req.headers['x-forwarded-for']||'').split(',').pop().trim()||req.socket.remoteAddress:req.socket.remoteAddress;
const body=(req,max)=>new Promise((ok,no)=>{let n=0;const l=[];req.on('data',c=>{n+=c.length;if(n>max){no(Error('large'));req.destroy()}else l.push(c)});req.on('end',()=>ok(Buffer.concat(l).toString('utf8')));req.on('error',no)});
const origin=req=>{const o=req.headers.origin;if(!o)return true;try{if(new URL(o).host===req.headers.host)return true}catch{}return ALLOW.includes(o)};
async function api(req,res,path){const o=req.headers.origin;if(o&&ALLOW.includes(o)){res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','content-type,x-night-token');res.setHeader('Access-Control-Allow-Methods','GET,POST')}
 const send=(code,v)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(v===undefined?'':JSON.stringify(v))};if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}if(!origin(req))return send(403,{error:'origin'});
 if(path==='hello')return send(200,{game:'taichung-night-drive',v:1,players:people.size,duo:1});if(!allow('api:'+who(req)))return send(429,{error:'slow down'});
 const token=String(req.headers['x-night-token']||'');if(!/^[a-z0-9]{24,64}$/.test(token))return send(401,{error:'token'});const id=secret(token);
 if(path==='rank'&&req.method==='GET'){const pick=new Set();for(const k of Object.keys(NUM))Object.entries(ranks).filter(([,r])=>r[k]>0).sort((a,b)=>k==='sprint'?a[1][k]-b[1][k]:b[1][k]-a[1][k]).slice(0,20).forEach(([i])=>pick.add(i));if(ranks[id])pick.add(id);return send(200,[...pick].map(i=>{const{at,...r}=ranks[i];return{...r,mine:i===id}}))}
 if(path==='rank'&&req.method==='POST'){const b=JSON.parse(await body(req,2000)),r={name:text(b.name),at:Date.now()};for(const[k,max]of Object.entries(NUM))if(Number.isFinite(b[k])&&b[k]>0)r[k]=Math.min(max,b[k]);ranks[id]=r;later();return send(200,{ok:true})}
 if(path==='save'){const file=join(DATA,'saves',id+'.json');if(req.method==='GET'){try{const raw=await readFile(file,'utf8');res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(raw)}catch{res.writeHead(204);res.end()}return}
  if(req.method==='POST'){const b=JSON.parse(await body(req,260000));if(typeof b.raw!=='string'||!Number.isFinite(b.at)||!Number.isFinite(JSON.parse(b.raw).money))return send(400,{error:'save'});await write(file,JSON.stringify({raw:b.raw,at:b.at}));return send(200,{ok:true})}}
 send(404,{error:'path'})}
// ---- the game's files ------------------------------------------------------------------------------------------------
const cache=new Map();
async function file(req,res,path){const f=resolve(ROOT,'.'+path+(path.endsWith('/')?'index.html':''));if(f!==ROOT&&!f.startsWith(ROOT+sep)){res.writeHead(403);res.end();return}
 let s;try{s=await stat(f)}catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');return}let c=cache.get(f);if(!c||c.m!==s.mtimeMs){const raw=await readFile(f),e=extname(f);c={m:s.mtimeMs,raw,type:TYPES[e]||'application/octet-stream',tag:'"'+createHash('sha1').update(raw).digest('base64url').slice(0,20)+'"',gz:/\.(m?js|css|html|webmanifest|svg|json)$/.test(f)?gzipSync(raw,{level:7}):null};cache.set(f,c)}
 const h={'Content-Type':c.type,'Cache-Control':'no-cache',ETag:c.tag,'X-Content-Type-Options':'nosniff',Vary:'Accept-Encoding'};if(req.headers['if-none-match']===c.tag){res.writeHead(304,h);res.end();return}const zip=c.gz&&/\bgzip\b/.test(req.headers['accept-encoding']||''),out=zip?c.gz:c.raw;if(zip)h['Content-Encoding']='gzip';h['Content-Length']=out.length;res.writeHead(200,h);res.end(req.method==='HEAD'?undefined:out)}
const server=http.createServer(async(req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://x').pathname);if(path.startsWith('/api/'))await api(req,res,path.slice(5));else if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end()}else await file(req,res,path)}catch(e){if(!res.headersSent)res.writeHead(400);res.end()}});
server.headersTimeout=15000;server.requestTimeout=30000;
// ---- live players: a room holds 24; everyone in it hears everyone else ten times a second -------------------------------
const people=new Map(),rooms=new Map();let next=1;
const frame=(data,op=1)=>{const b=Buffer.from(data),n=b.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):(()=>{const x=Buffer.alloc(10);x[0]=128|op;x[1]=127;x.writeBigUInt64BE(BigInt(n),2);return x})();return Buffer.concat([h,b])};
const FIELD={n:v=>text(v),s:v=>v==='f'?'f':'m',o:v=>Number.isInteger(v)&&v>=0&&v<10?v:0,on:v=>v?1:0,x:v=>+v,z:v=>+v,y:v=>+v,h:v=>+v,v:v=>+v,m:v=>/^[a-z]{0,12}$/.test(v)?v:'',c:v=>/^#[0-9a-f]{6}$/i.test(v)?v:'',w:v=>/^[a-zA-Z]{0,16}$/.test(v)?v:'fist',d:v=>v?1:0};
function accept(d,mate=false){if(!d||typeof d!=='object')return null;const o={};for(const[k,f]of Object.entries(FIELD)){const v=f(d[k]);if(typeof v==='number'&&!Number.isFinite(v))return null;o[k]=v}if(Math.abs(o.x)>2e4||Math.abs(o.z)>2e4||Math.abs(o.y)>1e3||Math.abs(o.v)>400||Math.abs(o.h)>1e3)return null;if(d.e&&/^[a-z]{1,10}$/.test(d.e.k)&&Number.isFinite(d.e.t))o.e={k:d.e.k,t:d.e.t};
 // How somebody is doing is for a team mate only. In a public room it is dropped here, whatever a page sends.
 if(mate&&Array.isArray(d.t)&&d.t.length===TOP.length&&d.t.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=TOP[i]))o.t=d.t;return o}
const TOP=[100,100,5,9,100]; // health, armour, stars, where (0 street, 1 raised road, 2 indoors, 3 train, 4 water, 5 air), vehicle
// ---- two people in a room of their own -----------------------------------------------------------------------------------
// An invitation is six characters, good once and for five minutes. Both see the other's name and the same check number and say yes; then they are in a
// room nobody else is told about. Who one is in it depends on a secret handed to each alone, never on a name, a code or the token for cloud saves.
const CODE=(Number(process.env.DUO_CODE_SECONDS)||300)*1000,HOLD=(Number(process.env.DUO_HOLD_SECONDS)||30)*1000,ASK=60000,LETTERS='23456789ABCDEFGHJKMNPQRSTUVWXYZ',invites=new Map(),teams=new Set(),seats=new Map();
const tell=(me,s,more)=>me.send?.(JSON.stringify({duo:{s,...more}}));
const enter=me=>{let room=[...rooms.values()].find(r=>r.size<ROOM);if(!room){room=new Set();room.key=next+++'r';rooms.set(room.key,room)}me.mode='public';me.room=room;me.data=null;me.fresh=false;const now=[...room].filter(p=>p.data).map(p=>[p.tag,p.data]);room.add(me);if(now.length)me.send(JSON.stringify({p:now}))};
// Out of whatever room one is in: the others are told to take the picture away, and nothing of the last position is kept.
const quit=me=>{const room=me.room;me.room=null;me.data=null;me.fresh=false;if(!room)return;room.delete(me);if(!room.key)return;if(!room.size)rooms.delete(room.key);const m=JSON.stringify({g:[me.tag]});for(const p of room)p.send(m)};
const spend=(code,why)=>{const i=invites.get(code);if(!i)return;i.why=why;i.host=null;setTimeout(()=>invites.delete(code),60000).unref()};
// Whatever was being arranged is off. `why` is what the other one is told.
const drop=(me,why)=>{if(me.code){spend(me.code,'late');me.code=null}const o=me.with;me.with=null;clearTimeout(me.wait);me.yes=false;if(o){o.with=null;o.yes=false;clearTimeout(o.wait);o.mode='still';tell(o,'off',{why})}if(me.mode==='wait'||me.mode==='ask')me.mode='still'};
const end=(team,why,by=null)=>{if(!teams.delete(team))return;for(const s of team.seats){clearTimeout(s.timer);seats.delete(s.key);const p=s.me;s.me=null;if(!p)continue;quit(p);p.team=null;p.seat=null;p.tag=p.id;p.mode='still';tell(p,'off',{why:p===by?'mine':why})}};
const sit=(me,seat)=>{seats.delete(seat.key);seat.key=randomBytes(18).toString('base64url');seats.set(seat.key,seat);clearTimeout(seat.timer);seat.timer=null;seat.me=me;me.seat=seat;me.team=seat.team;me.mode='duo';me.tag=seat.tag;me.data=null;me.fresh=false;me.room=seat.team.room;me.room.add(me)};
const greet=(seat,back)=>{const me=seat.me,mate=seat.team.seats.find(s=>s!==seat);tell(me,'on',{key:seat.key,id:mate.tag,name:mate.name,no:seat.no,...(back?{back:1}:{}),...(mate.me?{}:{away:1})});if(mate.me){if(back)tell(mate.me,'back');if(mate.me.data)me.send(JSON.stringify({p:[[mate.tag,mate.me.data]]}))}};
const form=(a,b)=>{const team={room:new Set(),seats:[]};teams.add(team);for(const[no,p]of[[1,a],[2,b]]){clearTimeout(p.wait);p.with=null;p.yes=false;team.seats.push({team,no,key:'',tag:'t'+next++,name:p.name,me:null,timer:null})}sit(a,team.seats[0]);sit(b,team.seats[1]);for(const s of team.seats)greet(s)};
const MARK={ping:1,meet:1,unmeet:1,take:1,untake:1,here:1,say:1};
function duo(me,d){const q=d.q;if(!allow('duo:'+me.id,1,12,2))return;if(q==='make'||q==='join')me.name=text(d.n);
 if(q==='make'){if(me.mode==='duo')return;if(!allow('make:'+me.ip,1,12,.1))return tell(me,'no',{why:'slow'});drop(me,'no');quit(me);let c;do c=Array.from({length:6},()=>LETTERS[randomInt(LETTERS.length)]).join('');while(invites.has(c));me.code=c;me.mode='wait';invites.set(c,{host:me,until:Date.now()+CODE});tell(me,'wait',{code:c,left:Math.round(CODE/1000)});return}
 if(q==='join'){if(me.mode==='duo')return;const c=String(d.code||'').toUpperCase();if(!allow('join:'+me.ip,1,12,.15))return tell(me,'no',{why:'slow'});const i=/^[A-Z0-9]{6}$/.test(c)?invites.get(c):null;if(i?.host&&i.until<Date.now()){const h=i.host;spend(c,'late');h.code=null;if(h.mode==='wait'){h.mode='still';tell(h,'off',{why:'late'})}}
  if(!i?.host||i.host===me){return tell(me,'no',{why:i?.host===me?'self':i?.why||'code'})}
  // The first one to name it has it; whoever comes second is told so.
  const h=i.host;spend(c,'taken');h.code=null;drop(me,'no');quit(me);me.with=h;h.with=me;me.mode=h.mode='ask';me.yes=h.yes=false;h.host=true;me.host=false;const no=randomInt(10,100);tell(h,'ask',{name:me.name,no,host:1});tell(me,'ask',{name:h.name,no});h.wait=setTimeout(()=>{if(h.with===me){drop(h,'late');tell(h,'off',{why:'late'})}},ASK);h.wait.unref();return}
 if(q==='yes'){const o=me.with;if(me.mode!=='ask'||!o)return;me.yes=true;if(o.yes)form(me.host?me:o,me.host?o:me);else tell(o,'yes');return}
 if(q==='no'){if(me.mode==='wait'||me.mode==='ask'){drop(me,'no');tell(me,'off',{why:'mine'})}return}
 if(q==='leave'){if(me.team)end(me.team,'left',me);else{drop(me,'no');if(me.mode!=='public')tell(me,'off',{why:'mine'})}return}
 if(q==='public'){if(me.team)end(me.team,'left',me);drop(me,'no');if(me.mode!=='public')enter(me);tell(me,'public');return}
 if(q==='back'){if(me.mode==='duo')return;const s=typeof d.key==='string'&&allow('back:'+me.ip,1,20,.5)?seats.get(d.key):null;if(!s){return tell(me,'off',{why:'late'})}drop(me,'no');quit(me);const old=s.me;if(old){old.team=null;old.seat=null;s.team.room.delete(old);old.room=null;old.mode='still';old.socket.destroy()}sit(me,s);greet(s,true);return}
 if(q==='mark'){const s=me.seat;if(me.mode!=='duo'||!s||!Object.hasOwn(MARK,d.k)||!allow('mark:'+me.id,1,6,1))return;const mate=me.team.seats.find(o=>o!==s)?.me;if(!mate)return;const o={k:d.k};if(d.k==='say'){if(!Number.isInteger(d.w)||d.w<0||d.w>9)return;o.w=d.w}if(d.k==='ping'||d.k==='meet'){const ok=(v,m)=>Number.isFinite(v)&&Math.abs(v)<=m;if(!ok(d.x,2e4)||!ok(d.z,2e4)||!ok(d.y??0,1e3))return;o.x=+(+d.x).toFixed(1);o.z=+(+d.z).toFixed(1);o.y=+(+(d.y||0)).toFixed(1);if(d.t)o.t=text(d.t)}tell(mate,'mark',o)}}
server.on('upgrade',(req,socket)=>{const no=c=>{socket.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`)},ip=who(req),key=req.headers['sec-websocket-key'];socket.on('error',()=>socket.destroy());if(new URL(req.url,'http://x').pathname!=='/live'||!key)return no('404 Not Found');if(!origin(req))return no('403 Forbidden');if(people.size>=MAX_PEOPLE||[...people.values()].filter(p=>p.ip===ip).length>=12||!allow('ws:'+ip,1,20,.5))return no('503 Service Unavailable');
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');socket.setNoDelay(true);
 const me={id:String(next++),ip,socket,room:null,mode:'still',name:'夜行人',data:null,seen:Date.now(),budget:30,t:Date.now()};me.tag=me.id;people.set(me.id,me);me.send=v=>{if(socket.writable&&socket.writableLength<262144)socket.write(frame(v))};
 // What this server can do, said first. A page that comes back to a team asks to stand aside until it has said who it is.
 me.send('{"cap":{"duo":1}}');if(new URL(req.url,'http://x').searchParams.get('duo')!=='1')enter(me);
 // A team mate whose line drops keeps the seat for half a minute. The other one is told at once, and told again when it is over.
 const gone=()=>{if(!people.delete(me.id))return;const s=me.seat;drop(me,'gone');quit(me);if(!s||s.me!==me)return;s.me=null;me.seat=null;const mate=s.team.seats.find(o=>o!==s);if(mate.me)tell(mate.me,'gone',{left:Math.round(HOLD/1000)});s.timer=setTimeout(()=>end(s.team,'timeout'),HOLD)};socket.on('close',gone);socket.on('end',()=>socket.end());
 let buf=Buffer.alloc(0);socket.on('data',c=>{buf=buf.length?Buffer.concat([buf,c]):c;if(buf.length>8192){socket.destroy();return}
  for(;;){if(buf.length<2)return;const op=buf[0]&15,masked=buf[1]&128;let n=buf[1]&127,at=2;if(!masked||!(buf[0]&128)||n===127){socket.destroy();return}if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);at=4}if(n>2048){socket.destroy();return}if(buf.length<at+4+n)return;const mask=buf.subarray(at,at+4),d=Buffer.from(buf.subarray(at+4,at+4+n));for(let i=0;i<n;i++)d[i]^=mask[i&3];buf=buf.subarray(at+4+n);me.seen=Date.now();
   if(op===8){socket.end(frame('',8));gone();return}if(op===9){socket.write(frame(d,10));continue}if(op!==1)continue;const t=Date.now();me.budget=Math.min(30,me.budget+(t-me.t)*.02);me.t=t;if(me.budget<1)continue;me.budget--;let v;try{v=JSON.parse(d.toString('utf8'))}catch{continue}if(v&&typeof v.q==='string'){duo(me,v);continue}if(!me.room)continue;v=accept(v,me.mode==='duo');if(v){me.data=v;me.name=v.n;me.fresh=true}}})});
setInterval(()=>{for(const room of[...rooms.values(),...[...teams].map(t=>t.room)]){const news=[...room].filter(p=>p.fresh);if(!news.length)continue;for(const p of room){const l=news.filter(q=>q!==p).map(q=>[q.tag,q.data]);if(l.length)p.send(JSON.stringify({p:l}))}for(const p of news)p.fresh=false}},100).unref();
setInterval(()=>{const t=Date.now();for(const p of people.values())if(t-p.seen>45000)p.socket.destroy();else if(p.socket.writable)p.socket.write(frame('',9));
 // Repeat everyone's state now and then, so a player standing still is not forgotten.
 for(const p of people.values())if(p.data&&p.mode==='public')p.fresh=true},5000).unref();
// Ctrl+C, Ctrl+Break, a closed console window, a supervisor's signal, or 'stop' from a parent process: save, then leave.
// Windows has no gentle SIGTERM (kill() ends a process at once), so a parent there should send 'stop' instead.
let stopping=false;const stop=async()=>{if(stopping)return;stopping=true;clearTimeout(soon);await flush();process.exit(0)};for(const s of['SIGTERM','SIGINT','SIGHUP','SIGBREAK'])try{process.on(s,stop)}catch{}process.on('message',m=>{if(m==='stop')stop()});
server.listen(PORT,HOST,()=>console.log(`臺中夜行 server: http://localhost:${server.address().port}`));
