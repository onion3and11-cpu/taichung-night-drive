// Inside Claude: people who may open this page meet in its room; scores and saves use the page's own database.
export async function join(online){const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]),use=n=>wait(globalThis.claude.use(n).catch(()=>null),70000);
 const [room,db,user]=await Promise.all([use('room'),use('db'),use('user')]);const id=user?await user.id?.().catch(()=>null):null;if(!room&&!(db&&id))return null;let paused=false,stop=null;
 const listen=()=>{stop=room.onPeers(c=>{for(const p of [...c.joined,...c.updated])if(!p.sameTab&&p.kind!=='agent'&&p.presence&&Number.isFinite(p.presence.x))online.hear(p.peer,p.presence);for(const p of c.left)online.leave(p.peer)},()=>{for(const id of [...online.peers.keys()])online.leave(id)})};if(room)listen();
 const keep=data=>({...data,e:data.e||null});
 // Everyone who can open the page shares its one room, so there is no private one to offer here.
 const link={kind:'claude',room:!!room,duo:false,send(d){if(room&&!paused)room.presence(keep(d)).catch(()=>{})},pause(v){paused=v;if(!room)return;if(v){room.presence({x:null,z:null,on:0}).catch(()=>{});stop?.();stop=null}else if(!stop)listen()}};
 if(db&&id){let mine=null;link.score=async s=>{const next=JSON.stringify(s);if(next===mine)return;await db.doc('ranks/'+id).set({...s,at:Date.now()});mine=next};
  link.ranks=async()=>{const q=await db.collection('ranks').get();return q.docs.map(d=>({...d.data(),mine:d.id===id}))};
  const doc=db.doc('data/users/'+id+'/main');link.store=s=>doc.set(s);link.fetch=async()=>{const s=await doc.get();return s.exists?s.data():null}}
 return link}
