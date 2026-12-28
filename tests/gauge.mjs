// The durability shown beside the speed: the number, the bar and what a hit took off, for every kind of vehicle.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fresh} from './street-missions.mjs';
const el=()=>{const c=new Set();return{textContent:'',style:{},dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x),toggle(x,on){on?c.add(x):c.delete(x)}}}},ids={};globalThis.document={getElementById:i=>ids[i]||(ids[i]=el())};
const {Gauge,condition}=await import('../dist/street/Gauge.mjs'),{MODELS,modelOf}=await import('../dist/street/Models.mjs');
const g=fresh(),p=g.player,c=g.vehicles.find(v=>v.id==='car0'),G=new Gauge(g);let now=0;const show=()=>{now+=16;G.update(now);return{text:ids.vehicleHealth.textContent,width:ids.vehicleFill.style.width,low:ids.vehicleFill.classList.contains('low'),worn:ids.vehicleFill.classList.contains('worn'),pop:ids.vehicleLoss.classList.contains('hidden')?'':ids.vehicleLoss.textContent}};
for(const v of g.vehicles)v.occupied=false;p.vehicle=c.id;Object.assign(c,{occupied:true,active:true,burnt:false});let n=0;
for(const m of Object.keys(MODELS)){c.model=m;for(const[hp,num,cls]of[[100,100,''],[84,84,''],[61,61,''],[60,60,'worn'],[45.4,45,'worn'],[30,30,'worn'],[29.4,29,'low'],[3,3,'low'],[.3,1,'low'],[0,0,'low']]){c.hp=hp;now+=5000;const s=show();assert(s.text.includes(num+'%'),m+' '+hp+': '+s.text);assert.equal(s.width,num+'%');assert.equal(s.low,cls==='low');assert.equal(s.worn,cls==='worn');if(num<30)assert(/⚠|損毀/.test(s.text),'only a colour says so: '+s.text);assert.equal(ids.speedometer.attrs['aria-label'].startsWith(modelOf(c).name),true);n++}}
console.log('PASS '+n+' readings for '+Object.keys(MODELS).length+' models: number, bar and colour agree, low ones are marked in words too');
// A blow is shown as the points really lost, for whatever armour.
for(const m of['sedan','tank','bus','scooter','heli','patrolboat'].filter(m=>MODELS[m])){c.model=m;c.hp=100;now+=5000;show();const was=c.hp;g.street.damageVehicle(c,20);const s=show(),lost=was-c.hp;if(lost>=.5)assert.equal(s.pop,'−'+Math.max(1,Math.round(lost))+'%',m);now+=2000;assert.equal(show().pop,'','it stays for ever');}
// Repair, another seat and walking away.
c.model='sedan';c.hp=40;now+=5000;show();c.hp=100;let s=show();assert.equal(s.text,'車況 100%');assert.equal(s.pop,'');const b=g.vehicles.find(v=>v.id==='bike0');b.hp=52;c.occupied=false;p.vehicle=b.id;b.occupied=true;s=show();assert.equal(s.text,'車況 52%');assert.equal(s.pop,'','changing seats is not damage');p.vehicle=null;b.occupied=false;G.update(now+16);assert(ids.vehicleLoss.classList.contains('hidden'));console.log('PASS repairs, changing seats and getting out');
// Nothing in the style sheets takes it away again.
for(const f of['street.css','city.css','touch.css']){const t=readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');for(const r of t.matchAll(/([^{}]*)\{([^{}]*)\}/g))if(/vehicleHealth|\.durability|vehicle-track/.test(r[1]))assert(!/display:\s*none/.test(r[2]),f+' hides it: '+r[1].trim())}
console.log('PASS no style sheet hides the durability on any layout');process.exit(0);
