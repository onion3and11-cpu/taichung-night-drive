// The starting points of the ten-minute playtest are ordinary saves: each loads where the route says, and the game itself knows nothing about them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {fresh,layout} from './street-missions.mjs';
import {fits} from '../dist/core.mjs';
import {ROUTE} from '../tools/playtest/route.mjs';
import {VENUES} from '../dist/data/venues.mjs';
import {serve} from '../tools/playtest/serve.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),stops=JSON.parse(fs.readFileSync(path.join(root,'tools/playtest/stops.json')));
assert.deepEqual(stops.map(s=>s.id),ROUTE.map(r=>r.id));assert.equal(ROUTE.reduce((n,r)=>n+r.minutes,0),10);
const want={garage:['sedan',34],boulevard:['comet',100],museum:[null],museum2:[null],chopper:[null],takeoff:['kite',100],airborne:['kite',63]};
for(const s of stops){const g=fresh(s.raw,5,{buildings:layout.buildings}),p=g.player,v=g.activeVehicle(),[model,hp]=want[s.id];assert.equal(v?.model??null,model,s.id);if(v)assert(Math.abs(v.hp-hp)<1,s.id+' '+v.hp);
 assert(!g.wanted&&!g.specialActors.alert.level&&p.money===20000&&p.hp===100&&!(p.inv>1e6),s.id+': nothing extra');if(!v)assert(fits(p.x,p.z,0,'foot',g.boxes),s.id+' stands in a wall');
 const x=p.x,z=p.z;for(let i=0;i<60;i++)g.step(1/60,{});assert(g.player.hp===100&&!g.dead,s.id);if(s.id!=='airborne')assert(Math.hypot(p.x-x,p.z-z)<2,s.id+' was moved');else assert(p.height>120&&p.vehicle===v.id,'fell out of the sky');
 if(s.id==='chopper'){assert(g.vehicles.some(v=>v.active!==false&&v.model==='lynx'&&Math.hypot(v.x-p.x,v.z-p.z)<6),'no lynx beside the player')}
 for(const[id,name]of[['gmus','國立臺灣美術館'],['tmus','臺中市立美術館']])if(s.id===(id==='gmus'?'museum':'museum2')){const v=VENUES.find(v=>v.id===id);assert(Math.hypot(v.x-p.x,v.z-p.z)<18);Object.assign(p,{x:v.entry.x,z:v.entry.z});assert.match(g.street.prompt(),new RegExp(name))}}
const dist=path.join(root,'dist'),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
for(const f of walk(dist).filter(f=>/\.(mjs|js|html|css)$/.test(f)))assert(!/playtest/.test(fs.readFileSync(f,'utf8')),f+' mentions the playtest');
const s=await serve(),at='http://127.0.0.1:'+s.port,r=await(await fetch(at+'/route')).text(),home=await(await fetch(at+'/')).text();for(const q of ROUTE)assert(r.includes('data-stop="'+q.id+'"'));assert(home.includes('main.mjs')&&!/<script[^>]*src="app\.mjs/.test(home));assert.equal((await fetch(at+'/sw.js')).status,404);assert.equal((await fetch(at+'/..%2fpackage.json')).status,404);s.close();
console.log('PASS '+stops.length+' starting points of the playtest load as ordinary saves; the game holds no shortcut; served on an address of its own');process.exit(0);
