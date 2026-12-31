import {GARRISON} from '../data/depots.mjs';
import {MODELS} from './Models.mjs';
import {STATIONS} from './Radio.mjs';
import {STORY,CAST,SIDE} from './story.mjs';
import {modelOf} from './Models.mjs';
import {phrase} from './Mobile.mjs';
import {face,FACES} from '../ui/PeopleUI.mjs';
import {RAMPS,TRAPS} from './Extras.mjs';
import {distance} from '../core.mjs';
import {SIGHT} from './Sight.mjs';
import {WORKSHOPS} from '../data/workshops.mjs';
import {VENUES} from '../data/venues.mjs';
import {Gauge} from './Gauge.mjs';
import {Panel} from './Flight.mjs';
const $=id=>document.getElementById(id);
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// One hint at a time, the first time it is useful. K marks a key; phones get their own wording.
const K=t=>'<kbd>'+t+'</kbd>';
// The first time one sits in each of the armed ones: what it has, how to change it, and how to hit something that flies.
const armed=(id,pc,phone)=>['arms-'+id,g=>g.activeVehicle()?.model===id&&!!g.street.cannon.nose,pc,phone],FIRE=K('左鍵')+'／'+K('J')+' 開火　'+K('K')+' 換武器';
// A key and the word for what it does stay on one line: 「K 換武器」 used to break between the two.
export const together=html=>html.replace(/((?:<kbd[^>]*>[^<]*<\/kbd>[\s／]*)+)([^<\s　：、，。；]{1,6})/g,'<span class="tight">$1$2</span>');
const LESSONS=[
 armed('tank',`${FIRE}：戰車砲、車頂防空機槍<br>直升機在高處就換防空，準星跟著它；戰車砲會在它旁邊引爆`,'按「射擊」開火，黃色按鈕在戰車砲和車頂防空機槍之間切換。直升機在高處就換防空，準星跟著它。'),
 armed('lynx',`${FIRE}：加特林、防空飛彈<br>飛彈只鎖空中的敵機，準星停在它身上 1.2 秒再發射`,'按「射擊」開火，黃色按鈕切換加特林和防空飛彈。飛彈只鎖空中的敵機，準星停在它身上 1.2 秒再發射。'),
 armed('flyfish',`按住 ${K('左鍵')}／${K('J')} 連發，火箭落在準星的地方<br>準星對著飛機或抬高指向天空，就改成對空直射`,'按住「射擊」連發，火箭落在準星的地方。準星對著飛機或抬高指向天空，就改成對空直射。'),
 armed('heli',`${K('K')} 依序換機砲、追蹤飛彈、手持武器<br>機砲跟著準星走，機頭大致朝向敵機就行`,'黃色按鈕依序換機砲、追蹤飛彈、手持武器。機砲跟著準星走，機頭大致朝向敵機就行。'),
 armed('kite',`${FIRE}：導彈、機砲<br>敵機在機頭正前方鎖得快；準星跟著它、它還在前方也能鎖`,'按「射擊」開火，黃色按鈕切換導彈和機砲。敵機在機頭正前方鎖得快；準星跟著它、它還在前方也能鎖。'),
 armed('jet',`按 ${K('K')} 換上機砲，${K('左鍵')}／${K('J')} 連射<br>機頭差幾度會自己補上`,'點「機砲」換上，按住「射擊」連射。機頭差幾度會自己補上。'),
 armed('whale',`${FIRE}：快砲、防空連射<br>防空連射幾乎能朝正上方打`,'按「射擊」開火，黃色按鈕切換快砲和防空連射。防空連射幾乎能朝正上方打。'),
 ['shoulder',(g,p)=>p.weapon==='rocket'&&!p.vehicle,`火箭筒舉著對準空中的敵機 1.5 秒就會鎖定<br>${K('右鍵')} 舉起，沒鎖定照樣直射`,'火箭筒舉著對準空中的敵機 1.5 秒就會鎖定，沒鎖定照樣直射。']
];
const TIPS=[
 ['drive',(g,p)=>p.vehicle,`${K('W')} 油門　${K('S')} 煞車　${K('A')} ${K('D')} 轉向<br>${K('空白鍵')} 甩尾`,'右邊是油門和煞車，左邊拖曳控制方向。'],
 ['job',(g,p,c)=>c>16&&!g.street.missions.active&&g.street.missions.next&&g.street.missions.done.length===0,`小地圖上寫著「霞」的圓點是第一份工作。開過去停好，按 ${K('E')}`,'小地圖上寫著「霞」的圓點是第一份工作。開過去停好，再點按鈕。'],
 ['exit',(g,p,c)=>p.vehicle&&c>32&&Math.abs(p.speed)<2,`${K('F')} 下車`,'停穩後會出現「下車」。'],
 ['walk',(g,p)=>!p.vehicle&&!p.fly,`${K('W')} ${K('A')} ${K('S')} ${K('D')} 走動，滑鼠看四周<br>${K('Shift')} 衝刺　${K('空白鍵')} 跳`,'左邊拖曳走動，推到底是衝刺。右邊拖曳看四周。'],
 ['take',(g,p)=>!p.vehicle&&g.vehicles.some(v=>v.active!==false&&!v.owned&&!v.burnt&&distance(v,p)<9),`靠近任何一台車按 ${K('F')} 就能開走。<br>路邊停的車會響警報`,'靠近任何一台車，會出現「上車」。路邊停的車會響警報。'],
 ['stores',(g,p,c)=>!p.vehicle&&!g.street.stores?.room&&!!g.street.stores?.near()&&!g.street.stores.near().v.venue,`店面都可以進去。站在玻璃門前按 ${K('E')}`,'店面都可以進去。走到玻璃門前，點「進入」。'],
 ['hall',(g,p)=>!p.vehicle&&!!g.street.stores?.near()?.v.venue,`這座場館可以走進去，免費、全天開放。站在門前按 ${K('E')}`,'這座場館可以走進去，免費、全天開放。走到門前，點「進入」。'],
 ['work',(g)=>g.street.stores?.focus?.k==='view',`看著作品按 ${K('E')} 讀說明牌，再按一次收起來`,'走近作品，點「看說明牌」；再點一次收起來。'],
 ['shelf',(g)=>!!g.street.stores?.focus&&g.street.stores.focus.k!=='view',`看著架上的東西按 ${K('E')} 購買。走回門口就會出去`,'走近架上的東西，會出現購買按鈕。走回門口就會出去。'],
 ['wheel',(g,p,c)=>!p.vehicle&&c>45,`按住 ${K('Tab')} 選武器，滾輪換同類的`,'長按右邊的武器名稱，可以打開武器輪盤。'],
 ['radio',(g,p,c)=>p.vehicle&&c>55,`${K('Q')} 換電台，按住 ${K('Q')} 選台`,'點「電台」換台，長按可以選台。'],
 ['wanted',(g)=>g.specialActors.alert.level>0,'離開警察的視線，星星會開始閃。<br>撐到星星消失就沒事了'],
 ['garage',(g)=>g.specialActors.alert.level>1,'小地圖上的「改」是改裝廠。<br>警察沒看到的時候開進去，換個顏色就能脫身'],
 ['workshop',(g,p,c)=>p.vehicle&&!g.activeVehicle()?.craft&&c>24,`地圖上的「改」是改裝廠：修理、性能、烤漆。<br>開進地上的光圈停好，按 ${K('E')} 選要做什麼`,'地圖上的「改」是改裝廠：修理、性能、烤漆。開進地上的光圈停好，點按鈕選要做什麼。'],
 ['bank',(g)=>!g.street.missions.active&&g.street.missions.done.length>0&&g.player.money>=1000&&!g.specialActors.alert.level,'錢放身上，被抓會罰。地圖上的「銀」和「ATM」可以存錢。<br>不存也沒關係，現金一樣能用'],
 ['ramp',(g,p)=>p.vehicle&&RAMPS.some(r=>distance(r,p)<75),'跳台從箭頭那一端上去，速度夠快就飛得過去。<br>另一端是實心的背板，會撞上'],
 ['trap',(g,p)=>p.vehicle&&TRAPS.some(r=>distance(r,p)<60),'前面有測速照相。這座城市會記住你最快的一次'],
 ...LESSONS,
 ['show',(g,p)=>GARRISON.some(q=>q.display&&distance(q,p)<70),'公園裡的戰車、裝甲車和火箭車是展示品，開不走。<br>想開就去地圖上標「軍」的營區，或在「我的車」買'],
 ['army',(g,p)=>GARRISON.some(q=>!q.display&&distance(q,p)<230),'地圖上的「軍」是營區，停著戰車和裝甲車。<br>開得走，但會立刻被四星通緝。在「我的車」買就沒事'],
 ['heli',(g)=>g.activeVehicle()?.model==='heli',`${K('空白鍵')} 上升　${K('Shift')} 下降　${K('W')} ${K('S')} 前後<br>${K('A')} ${K('D')} 轉向。高處按 ${K('F')} 可以跳傘`,'右邊的按鈕是上升和下降，左邊搖桿往前推就會前進。'],
 ['plane',(g)=>MODELS[g.activeVehicle()?.model]?.air==='wing',`${K('W')} 加速　${K('S')} 減速　${K('空白鍵')} 拉高　${K('Shift')} 壓低<br>放開會自己保持平飛。降落時按住 ${K('S')} 和 ${K('Shift')}`,'右邊按鈕是加速和減速，左邊搖桿往上拉高、往下壓低、左右轉彎。放開會自己保持平飛。'],
 ['boat',(g)=>!!MODELS[g.activeVehicle()?.model]?.water,'外海浪比較大。靠近碼頭再下船，不然要用游的'],
 ['swim',(g,p)=>p.swim,'水裡不能用武器。往岸邊游就會自己爬上去'],
 ['chopper',(g)=>g.street.chopper.active,'直升機的燈照到你，警察就知道你在哪。<br>騎樓底下它看不見'],
 ['west',(g,p)=>p.x<-1900,'翻過大肚山就是海。<br>山上有機場，港口有船，都可以開'],
 ['sale',(g,p)=>g.street.business.places.some(q=>distance(q,p)<22),`淺藍色的圈是可以買的房子，走進去按 ${K('E')}。<br>買了會一直進帳，也可以在那裡醒來`,'淺藍色的圈是可以買的房子，走進去點按鈕。買了會一直進帳。'],
 ['bag',(g,p,t)=>t>70&&!g.street.missions.active,`${K('M')} 打開隨身選單：導航、吃東西、叫車、換裝備<br>${K('Z')} 吃點東西　${K('X')} 穿防彈衣　${K('N')} 地圖`,'右上角「選單」可以導航、吃東西、叫車和打開背包。'],
 ['county',(g,p)=>g.street.counties.list.some(d=>distance(d,p)<70),'橘色的圈是這個縣市才有的活動。<br>二十二個縣市各有一個，還能帶走當地名產'],
 ['deck',(g,p)=>p.deck>3,'高架橋和國道都能開上來。想下去就找匝道，或是翻過護欄'],
 ['cake',(g,p)=>g.street.extras.cakes.some(c=>distance(c,p)<26),'附近有一盒太陽餅。全城一共三十盒']
];
export class StreetHUD{
 constructor(game,actions){this.game=game;this.actions=actions;this.gauge=new Gauge(game);this.panel=new Panel(game);this.cardUntil=0;this.queue=[];this.money=game.player.money;this.key='';this.radioUntil=0;this.featQueue=[];try{this.told=new Set(JSON.parse(localStorage.getItem('taichung-tips-v6'))||[])}catch{this.told=new Set()}this.tipNext=0;this.lights=[...Array(5)].map((_,i)=>$('alert'+i));
  $('subtitle').onclick=()=>game.street.missions.skipLine();$('missionList').addEventListener('click',e=>{const play=e.target.closest('[data-play]');if(play){const d=game.street.counties.list.find(d=>d.id===play.dataset.play);if(d){game.street.waypoint={x:d.x,z:d.z,name:d.title,r:6};actions.closeMenu();actions.route?.();actions.toast('導航到'+d.county+'：'+d.title)}return}const b=e.target.closest('[data-story]');if(!b)return;if(b.dataset.story==='cancel')game.street.missions.cancel();actions.closeMenu();actions.events()})}
 card(kind,small,title,detail,time=4.2){$('bigCard').dataset.kind=kind;$('cardSmall').textContent=small;$('cardTitle').textContent=title;$('cardDetail').textContent=phrase(detail,document.body.dataset.controls);$('bigCard').classList.remove('hidden');this.cardUntil=performance.now()+time*1000}
 // Where am I? The name of the place, large, while the picture comes back.
 wake(w){const c=$('wakeCard');if(!c)return;c.children[0].textContent=w.kind==='law'?'離開':w.kind==='home'?'回到家':'醒來的地方';c.children[1].textContent=w.name;c.children[2].textContent=(w.cost?(w.kind==='care'?'醫藥費 NT$':'花了 NT$')+w.cost+(w.bike==='brought'||w.bike==='stay'?'　':''):'')+(w.bike==='brought'?'你的機車停在旁邊，地圖上標「機」':w.bike==='stay'?'你的機車還在附近，地圖上標「機」':'');c.classList.remove('hidden','on');void c.offsetWidth;c.classList.add('on');clearTimeout(this.wakeTimer);this.wakeTimer=setTimeout(()=>c.classList.add('hidden'),4200)}
 event(e){const t=e.type;if(t==='searching'||t==='spotted'){const b=$('alertBar');b.classList.remove('told-searching','told-spotted');void b.offsetWidth;b.classList.add('told-'+t)}if(t==='recover'&&e.wake?.name)this.wake(e.wake);
  if(t==='mission-start')this.card('start',e.sub,e.title,'',3);
  else if(t==='count')this.feat(e.n?String(e.n):'出發','');
  else if(t==='mission-pass'&&e.bought)this.card('pass','房子是你的了',e.title,e.note,5);
  else if(t==='mission-pass')this.card('pass',e.ending||'完成',e.title,'+NT$'+e.reward.toLocaleString()+(e.note?'　'+e.note:e.ending?'　城市仍然開放':e.next?'　下一章：'+CAST[e.next.giver].name:''),e.ending?9:5);
  else if(t==='roadblock')this.feat('前面有路障','');
  else if(t==='feat'){if(e.small)this.feat(e.title,e.detail);else this.card('pass','',e.title,e.detail,3.4)}
  else if(t==='near')this.feat('擦身而過'+(e.n>1?' ×'+e.n:''),'');
  else if(t==='damage'){$('hurt').classList.add('now');clearTimeout(this.hurtTimer);this.hurtTimer=setTimeout(()=>$('hurt').classList.remove('now'),130);return false}
  else if(t==='mission-fail')this.card('fail','失敗 · '+e.reason,e.title,this.game.dead?'醒來後可以重試':'按 E／互動重試',5);
  else if(t==='busted')this.card('fail','','被帶走了','交保 NT$'+e.fine.toLocaleString(),3.4);
  else if(t==='cash'){$('cashPop').textContent=e.text;$('cashPop').classList.remove('hidden');this.cashUntil=performance.now()+1500}
  else return false;return true}
 feat(title,detail){const n=$('feat');n.classList.add('hidden');void n.offsetWidth;n.children[0].textContent=title;n.children[1].textContent=detail;n.classList.remove('hidden');this.featUntil=performance.now()+2300}
 tips(now){const g=this.game,p=g.player,n=$('help'),mobile=document.body.dataset.controls==='mobile';if(this.tipUntil){if(now>this.tipUntil||g.dead||g.metro?.active){this.tipUntil=0;n.classList.add('hidden');this.tipNext=now+5000}return}if(now<this.tipNext||g.dead||g.boarding||g.metro?.active||g.region?.id!=='central'||!$('bigCard').classList.contains('hidden'))return;this.from=this.from??g.clock;
  const t=TIPS.find(t=>!this.told.has(t[0])&&t[1](g,p,g.clock-this.from));if(!t)return;this.told.add(t[0]);try{localStorage.setItem('taichung-tips-v6',JSON.stringify([...this.told]))}catch{}n.innerHTML=together(mobile&&t[3]?t[3]:t[2]);n.classList.remove('hidden');this.tipUntil=now+7500}
 radio(s){$('radioName').textContent=s.name;$('radioBy').textContent=s.by;$('radioTag').classList.remove('hidden');this.radioUntil=performance.now()+2600}
 text(id,v){const n=$(id);if(n.textContent!==v)n.textContent=v}
 update(){const g=this.game,s=g.street;if(!s)return;const now=performance.now(),m=s.missions,a=g.specialActors.alert,p=g.player;
  if(this.cardUntil&&now>this.cardUntil){this.cardUntil=0;$('bigCard').classList.add('hidden')}if(now>(this.featUntil||0))$('feat').classList.add('hidden');this.tips(now);document.body.dataset.dead=g.dead>0?'yes':'no';document.body.dataset.low=p.hp<26&&!g.dead?'yes':'no';if(now>this.radioUntil)$('radioTag').classList.add('hidden');if(now>(this.cashUntil||0))$('cashPop').classList.add('hidden');
  const l=m.line;$('subtitle').classList.toggle('hidden',!l||g.dead>0);if(l){this.text('subWho',l.name);if(this.speaker!==l.name){this.speaker=l.name;const id=Object.keys(CAST).find(k=>CAST[k].name===l.name),f=$('subFace');f.classList.toggle('hidden',!FACES.includes(id));f.innerHTML=face(id,74)}this.text('subText',l.text);$('subtitle').style.setProperty?.('--who',l.color)}
  $('alertBar').classList.toggle('hidden',!a.level);$('alertBar').classList.toggle('searching',!!a.lost);for(let i=0;i<5;i++)this.lights[i].classList.toggle('on',i<a.level);if(a.level){this.text('alertText',a.lost?'搜索中，別被看見':['','有人報警','巡邏車追捕','警方開火','全區圍捕','最高警戒'][a.level]);$('alertSearch').style.width=Math.round((1-a.search)*100)+'%'}
  const hold=s.pursuit.arrest;$('arrestBar').classList.toggle('hidden',hold<.04);$('arrestFill').style.width=Math.round(hold*100)+'%';
  const target=g.target(),dist=target?Math.round(Math.hypot(target.x-p.x,target.z-p.z)):null,o=m.objective(),offer=!o&&m.offers()[0],away=g.ammoShop?.navigation||g.metro?.navigation;if(!away||o){this.text('missionTitle',o?o.title:offer?offer.name.split('：').pop():g.region?.id==='central'?'自由夜行':'站前漫遊');
  this.text('missionHint',o?o.text+(dist!==null&&dist>12?' · '+dist+' m':''):offer?'去找'+offer.name.split('：')[0]+' · '+dist+' m':target?target.name+' · '+dist+' m':'')}this.text('missionProgress',o?'任務中':m.next?m.done.length+' / '+STORY.length:'全部完成');{const key=$('missionTitle').textContent+(o?o.text:'');if(key!==this.key){this.key=key;this.keyUntil=now+9000}document.querySelector?.('.mission-brief')?.classList.toggle('quiet',!!g.dead||!o&&!away&&now>this.keyUntil||!$('bigCard').classList.contains('hidden')&&$('bigCard').dataset.kind!=='start')}
  const timed=o&&(o.time!==null||o.elapsed!==null);$('missionTimer').classList.toggle('hidden',!timed);if(timed){this.text('missionTimer',o.time!==null?clock(Math.max(0,o.time)):clock(o.elapsed));$('missionTimer').classList.toggle('late',o.time!==null&&o.time<12)}
  $('armorFill').style.width=(p.armor||0)+'%';const v=g.activeVehicle();{const kind=v&&modelOf(v),air=!!kind?.air||!!p.chute||!v&&p.height>6;document.body.dataset.air=air?'yes':'no';document.body.dataset.craft=v?.craft?v.model:'no';$('altitude').classList.toggle('hidden',!air);if(air)this.text('altitude','離地 '+Math.round(Math.max(0,p.height-(s.craft.floor(p,p.height,.6)||0)))+' m');this.panel.update(v);$('nitroTrack').classList.toggle('hidden',!v?.mods?.nitro);if(v?.mods?.nitro){$('nitroFill').style.width=Math.round((v.n??1)*100)+'%';$('nitroFill').classList.toggle('low',!!v.nos)}}if(!v)this.gauge.seat=null;this.gauge.update(now);{const U=s.unstuck,on=U.ready&&U.cool<=0,box=$('unstick'),mobile=document.body.dataset.controls==='mobile';box?.classList.toggle('hidden',!on);$('unstickHold')?.classList.toggle('hidden',!on);if(on&&box?.children){const t=U.held>0?'脫困中　放開取消':mobile?'卡住了？長按「脫困」':'卡住了？按住 Y 兩秒脫困';if(box.children[0]&&box.children[0].textContent!==t)box.children[0].textContent=t;const bar=box.children[1]?.children?.[0];if(bar)bar.style.width=Math.round(U.part*100)+'%'}}
  const prompt=s.prompt();if(prompt&&!g.metro?.active){$('prompt').classList.remove('hidden');this.text('prompt',(document.body.dataset.controls==='mobile'?'點互動　':'E　')+prompt)}}
 collection(){const x=this.game.street.extras,row=(name,got,all,note)=>`<div><b>${name}</b><em>${got} / ${all}</em><span class="track"><s style="--v:${Math.round(got/all*100)}%"></s></span><small>${note}</small></div>`,top=Math.max(0,...Object.values(x.traps));return`<div class="collect">${row('太陽餅',x.got.size,x.cakes.length,'走近 70 公尺，小地圖會出現黃點')}${row('跳台',x.jumps.size,RAMPS.length,x.leap?'最遠 '+x.leap.toFixed(1)+' 公尺':'飛出 14 公尺才算')}${row('測速照相',Object.keys(x.traps).length,TRAPS.length,top?'最快 '+top+' km/h':'每一支都記得你最快的一次')}</div>`}
 estate(){const b=this.game.street.business,n=Object.keys(b.owned).length;return`<div class="estate"><b>房產 ${n} / ${b.places.length}</b>${b.places.map(q=>`<span class="${q.id in b.owned?'got':''}"><i>${q.name}</i><em>${q.id in b.owned?'可收 NT$'+Math.floor(b.owned[q.id]).toLocaleString():'NT$'+q.price.toLocaleString()}</em><small>每小時 ${q.rate}</small></span>`).join('')}</div>`}
 renderMissions(){const g=this.game,m=g.street?.missions;if(!m)return'';const next=m.next,active=m.active;
  const rows=STORY.map((c,i)=>{const done=m.done.includes(c.id),current=c===next;return`<div class="chapter ${done?'done':current?'current':'locked'}"><span>${c.no}</span><div><b>${done||current?c.title:'尚未解鎖'}</b><small>${done||current?c.brief:'完成上一章後開放'}</small></div><em>${done?'完成':current?'NT$'+c.reward.toLocaleString():''}</em></div>`}).join('');
  const st=g.street.stamps,stamps=`<div class="stamps"><b>城市印記 ${st.got} / ${st.all.length}</b>${st.all.map(l=>`<span class="${g.player.visited.includes(l.name)?'got':''}">${l.name}</span>`).join('')}</div>`;const trip=g.street.journey.html()+(g.street.counties?.html()||'');return`${active?`<div class="active-job"><div><small>進行中</small><b>${active.def.title}</b></div><button data-story="cancel">放棄任務</button></div>`:''}<div class="chapter-list">${rows}</div>${trip}<div class="side-list"><div><i style="background:#e7b27a">包</i><b>長途貨運</b><small>每個大城鎮都有貨運站（小地圖上的「包」）。把貨送到別的縣市，越遠錢越多，早到另外加錢。${g.street.journey.hauls?' 累計 '+g.street.journey.hauls+' 趟。':''}</small></div><div><i style="background:${SIDE.courier.color}">送</i><b>${SIDE.courier.title}</b><small>${SIDE.courier.brief}${m.deliveries?' 累計 '+m.deliveries+' 單。':''}</small></div><div><i style="background:${SIDE.taxi.color}">客</i><b>${SIDE.taxi.title}</b><small>${SIDE.taxi.brief}${m.fares?' 累計 '+m.fares+' 趟。':''}</small></div><div><i style="background:${SIDE.sprint.color}">賽</i><b>${SIDE.sprint.title}</b><small>${SIDE.sprint.brief}${m.best?' 最佳 '+m.best.toFixed(1)+' 秒。':''}</small></div><div><i style="background:${SIDE.race.color}">${SIDE.race.mark}</i><b>${SIDE.race.title}</b><small>${SIDE.race.brief}${m.wins?' '+m.wins+' 勝。':''}</small></div><div><i style="background:${SIDE.order.color}">${SIDE.order.mark}</i><b>${SIDE.order.title}</b><small>${SIDE.order.brief}${m.orders?' 累計 '+m.orders+' 台。':''}</small></div><div><i style="background:${SIDE.hill.color}">${SIDE.hill.mark}</i><b>${SIDE.hill.title}</b><small>${SIDE.hill.brief}${m.hills?' '+m.hills+' 勝。':''}</small></div><div><i style="background:${SIDE.air.color}">${SIDE.air.mark}</i><b>${SIDE.air.title}</b><small>${SIDE.air.brief}${m.airBest?' 最佳 '+m.airBest.toFixed(1)+' 秒。':''}</small></div></div>${this.estate()}${this.collection()}${stamps}`}
}
// Mission layers for both maps, drawn above the roads.
export function drawStreet(g,at,game,overview,w,h,far=false){const s=game.street;if(!s||game.region?.id!=='central')return;const m=s.missions,a=game.specialActors.alert,p=game.player,scale=Math.abs(at({x:1,z:0})[0]-at({x:0,z:0})[0]);
 if(a.level&&a.lost&&a.lastKnown){const[x,y]=at(a.lastKnown);g.fillStyle='rgba(120,170,235,.17)';g.strokeStyle='rgba(150,195,245,.6)';g.lineWidth=1.5;g.beginPath();g.arc(x,y,SIGHT.ring*scale,0,Math.PI*2);g.fill();g.stroke()}
 const badge=(o,color,mark)=>{let[x,y]=at(o);const edge=11,out=x<edge||x>w-edge||y<edge||y>h-edge;if(out&&overview)return;x=Math.max(edge,Math.min(w-edge,x));y=Math.max(edge,Math.min(h-edge,y));g.fillStyle='#14201f';g.beginPath();g.arc(x,y,overview?13:9,0,Math.PI*2);g.fill();g.fillStyle=color;g.beginPath();g.arc(x,y,overview?11:7.4,0,Math.PI*2);g.fill();if(mark){g.fillStyle='#14201f';g.font='bold '+(mark.length>1?overview?9:6.5:overview?13:9)+'px sans-serif';g.textAlign='center';g.fillText(mark,x,y+(overview?5:3.2))}};
 for(const o of m.offers()){if(far&&o.kind!=='story')continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(overview||o.kind==='story'||d<95)badge(o,o.color,o.mark)}
 for(const q of WORKSHOPS)if(overview||a.level&&Math.hypot(q.x-p.x,q.z-p.z)<1500)badge(q,'#8fd3c6','改');if(overview)for(const q of GARRISON)badge(q,q.display?'#d8d2bf':'#b9c98b',q.display?'展':'軍');if(overview)for(const v of VENUES)badge(v.entry,'#e7b3a0','館');if(overview)for(const q of s.bank?.places()||[])badge(q,q.kind==='atm'?'#cfe3b4':'#8fd3a6',q.kind==='atm'?'ATM':'銀');if(overview&&!far){for(const q of s.business.places)badge(q,q.id in s.business.owned?'#8fd3a6':'#b9d6e8','房');for(const v of s.craft.list)if(v.active&&!v.burnt&&!v.occupied)badge(v,'#f1e6cb',MODELS[v.model]?.water?'船':'飛')}
 for(const v of game.vehicles){if(v.active===false)continue;const police=v.crew>0,foe=v.driver;if(!police&&!foe)continue;const[x,y]=at(v);if(x<0||x>w||y<0||y>h)continue;g.fillStyle=foe?'#ff7358':Math.floor(game.clock*5)%2?'#7db4ff':'#ff6a60';g.fillRect(x-4,y-4,8,8)}
 for(const e of game.entities){if(!e.active||e.hp<=0||!(e.responder||e.mission&&!e.leave))continue;const[x,y]=at(e);if(x<0||x>w||y<0||y>h)continue;g.fillStyle=e.responder?'#8ec6e4':'#ff7358';g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fill()}
 for(const q of game.duoBlips||[])badge(q.at,q.color,q.name);const way=s.waypoint;if(way&&way.duo!=='mate')badge(way,'#f1e6cb','★');const t=m.marker();if(t)badge(t,t.hot?'#ff7358':'#ffc35e','')}
