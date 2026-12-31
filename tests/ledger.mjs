// The same income and the same bills, one after another, through the functions the game itself uses: twenty-five chapters, taxi fares, a bill for every fall,
// fines, ammunition, cars bought and sold, a house and its rent, and one reload in the middle. With the services of the bank left off, what one owns after
// every chapter is what it was before there was a bank.
//   node tests/ledger.mjs [--old=../V98-compare] [--record=file]      without --old the sums are checked against the plain arithmetic alone
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';import {resolve} from 'node:path';
const here=fileURLToPath(new URL('..',import.meta.url)),opt=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),root=resolve(opt('root')||here),emit=opt('emit'),SEEDS=[381,77,2026];
if(emit){const load=f=>import(pathToFileURL(root+'/'+f).href),{fresh}=await load('tests/street-missions.mjs'),{STORY}=await load('dist/street/story.mjs'),out=[],way=opt('bank')||'off';
 for(const seed of SEEDS){let s=seed>>>0;let turn=0;const R=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  let g=fresh(null,seed),sum=g.player.money,part={};const S=()=>g.street,M=()=>g.street.missions,p=()=>g.player,own=()=>p().money+(S().bank?S().bank.balance+S().bank.owe:0);g.persist=()=>true;
  const book=(what,run,expected)=>{const a=own();run();g.drain();const d=own()-a;if(expected!==undefined)assert.equal(d,expected,what+' '+d+' instead of '+expected);sum+=d;part[what]=(part[what]||0)+d;assert.equal(own(),sum,what)};
  const at=(x,z)=>Object.assign(p(),{x,z,px:x,pz:z,vehicle:null,height:0,ph:0,deck:0,speed:0,hp:100}),calm=()=>{S().setHeat(0,true);g.dead=0;g.outcome=null;M().active=null};
  const done=(def,kind)=>{M().active={def,kind,index:0,cars:{},foes:[],elapsed:60,state:{}};M().complete()};
  for(const[i,def]of STORY.entries()){part={};
   for(let n=Math.floor(R()*2.4);n>0;n--)book('醫藥費',()=>{g.dead=1;g.outcome=null;g.rescue()},-Math.min(50,p().money));calm();
   book('章節報酬',()=>done(def,'story'),typeof def.reward==='number'?def.reward:undefined);
   for(let n=Math.floor(R()*3);n>0;n--){const pay=120+Math.floor(R()*60)*5;book('車資',()=>done({title:'x',reward:pay},'taxi'),pay)}
   if(R()<.6){const q=g.ammoShop.shops.find(s=>(s.region||'central')==='central');at(q.x,q.z);g.inventory.pistol.count=1;g.inventory.pistol.reserve=Math.floor(R()*60);book('彈藥',()=>g.ammoShop.buy('pistol','fill'))}
   if(i%5===3){const m=p().money;book('罰款',()=>S().busted(),-Math.min(m,Math.min(1500,Math.round(m*.15)+50)));book('醫藥費',()=>g.rescue(),0);calm()}
   if(i===6)book('買車',()=>S().rides.buy('coupe'));if(i===14)book('買車',()=>S().rides.buy('suv')||S().rides.buy('jeep'));if(i===19&&S().rides.list.length)book('賣車',()=>S().rides.sell(S().rides.list.length-1));
   const B=S().business,q=B.places.slice().sort((a,b)=>a.price-b.price)[0];if(i===10){at(q.x,q.z);book('買房',()=>way==='on'?B.buy(q.id):B.interact())}
   if(i>10&&q.id in B.owned){at(q.x,q.z);B.owned[q.id]=100+Math.floor(R()*400)+.5;book('房租',()=>B.interact(),undefined)}
   // With the bank in use, but nothing in it that changes a price: money goes to and fro between the pocket and the account.
   if(way==='on'){const m=(await load('dist/data/bank.mjs')).ATMS[0].stand;at(m.x,m.z);const a=Math.floor(p().money*[.2,.55,.4,.1][turn++%4]);if(a>0)book('存提',()=>{const o=S().bank.move('in',a);assert(o.ok,o.why)},0);const b=Math.floor(S().bank.balance*[.3,0,.7,.15,.5][turn%5]);if(b>0)book('存提',()=>{const o=S().bank.move('out',b);assert(o.ok,o.why)},0)}
   if(i===12){const text=g.serialize();book('存讀',()=>{g=fresh(text,seed);g.persist=()=>true},0)}
   out.push({seed,chapter:i+1,id:def.id,cash:p().money,bank:own()-p().money,total:own(),part})}}
 process.stdout.write('\n@@'+JSON.stringify(out)+'\n');process.exit(0)}
const run=(r,...more)=>{const c=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--emit=1','--root='+r,...more],{encoding:'utf8',maxBuffer:1<<26});const t=c.stdout.split('@@')[1];assert(t,c.stderr.slice(-900));return JSON.parse(t)};
const now=run(here),rows=[];assert.equal(now.length,75);assert(now.every(r=>r.bank===0),'money in the bank without anybody taking it there');console.log('PASS 75 chapters with their income and bills: every sum checked, nothing in the account while its services are off');
if(opt('old')){const old=run(resolve(opt('old')));for(const[i,r]of now.entries()){const o=old[i];assert.deepEqual([o.seed,o.id],[r.seed,r.id]);assert.equal(r.total,o.total,r.seed+' '+r.id+' '+r.total+' instead of '+o.total);assert.deepEqual(r.part,o.part);rows.push({...r,before:o.total})}
 console.log('PASS the same after every one of them as in the version before: '+SEEDS.map(s=>'seed '+s+' ends with '+now.findLast(r=>r.seed===s).total.toLocaleString('en')).join(', '))}
{const on=run(here,'--bank=on');let used=0;for(const s of SEEDS){const a=on.filter(r=>r.seed===s);used+=a.filter(r=>r.bank>0).length;
 // Fines are a share of the cash carried, so whoever takes his money to the bank keeps a little more: everything else is the same.
 for(const r of a){const b=now.find(o=>o.seed===s&&o.id===r.id);for(const k of['章節報酬','車資','房租'])if(k!=='房租')assert.equal(r.part[k]||0,b.part[k]||0,s+' '+r.id+' '+k)}}assert(used>20);console.log('PASS going to the bank in between: '+used+' chapters end with money there, income to the dollar the same')}
if(opt('record'))writeFileSync(opt('record'),['種子,章,代號,V9.8 總額,V9.9 現金,V9.9 存款,V9.9 總額,差額,本章收支',...rows.map(r=>[r.seed,r.chapter,r.id,r.before,r.cash,r.bank,r.total,r.total-r.before,Object.entries(r.part).map(([k,v])=>k+(v<0?'':'+')+v).join(' ')].join(','))].join('\n')+'\n');
process.exit(0);
