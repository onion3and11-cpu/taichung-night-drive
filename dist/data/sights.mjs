// Places worth stopping for. Models face +z before turning. Everything is a reduced game version of the real place.
import {townById,TOWNS} from './geo.mjs';
import {ROUTES,LINES,index} from './routes.mjs';
import {DRIVES} from './venues.mjs';
const T=(id,dx,dz)=>({x:townById[id].x+dx,z:townById[id].z+dz}),H=Math.PI/2;
const at=(route,f)=>{const p=ROUTES.find(r=>r.id===route).points,i=Math.max(1,Math.min(p.length-2,Math.round(f*(p.length-1)))),a=p[i-1],b=p[i+1];return{x:p[i].x,z:p[i].z,yaw:Math.atan2(b.x-a.x,b.z-a.z)}};
const S=(id,name,county,pos,w,d,m,to,desc,story,food=null,o={})=>({id,name,county,x:pos.x+to[0],z:pos.z+to[1],modelX:pos.x,modelZ:pos.z,w,d,m,kind:'sight',desc,story,food,...o});
const pad={pad:true};
export const SIGHTS=[
 S('tp101','臺北 101','臺北市',T('taipei',630,288),66,66,[{m:'tp101'}],[0,-60],'竹節般一節一節往上疊的高樓。','霓虹是從樓上往下看的，愛是從樓下往上找的。保全說：頂樓風大，別許願。','鼎泰小籠'),
 S('memorial','中正紀念堂','臺北市',T('taipei',-280,276),76,76,[{m:'memorial'},{m:'gate_blue',z:58}],[0,64],'白牆藍瓦，廣場大到可以練迴轉。','清晨有人練太極，傍晚有人練舞。中間那幾個小時，廣場是鴿子的。'),
 S('brickhall','總統府','臺北市',T('taipei',-470,136),46,84,[{m:'brickhall',yaw:H}],[34,0],'紅磚與白石帶的老官署。','塔樓的影子每天下午會掃過整條大道。站太久，憲兵會問你在等誰。'),
 S('octhall','西門紅樓','臺北市',T('taipei',-630,32),24,48,[{m:'octhall',z:8}],[0,28],'八角形的老市場。','有人在這裡看完人生第一場電影，也有人在這裡等一個沒來的人。','芋圓冰'),
 S('grandhotel','圓山大飯店','臺北市',T('taipei',-220,-560),72,36,[{m:'grandhotel'}],[0,30],'金色大屋頂蹲在河邊的小山上。','傳說地下有一條密道。櫃台小姐只回一句：電梯在右手邊。',null,pad),
 S('wheel','大直摩天輪','臺北市',T('taipei',320,-548),60,20,[{m:'ferriswheel'}],[0,22],'一圈剛好講完一個秘密。','最高點會停十秒。十秒不夠告白，但夠後悔。',null,pad),
 S('redfort','紅毛城','新北市',T('tamsui',-42,-30),44,22,[{m:'redfort',x:-13}],[0,16],'換過好幾面旗子的紅色方堡。','每一任主人都把牆漆得更紅一點。海風不管這些，照樣把它吹白。','阿給'),
 S('queenrock','野柳女王頭','新北市',{x:8085,z:-8298},44,38,[{m:'queenrock'}],[0,26],'被海風雕了四千年的脖子。','她的脖子每年細一點。排隊拍照的人說，早點來總是對的。',null,pad),
 S('teahouse','九份茶樓','新北市',T('jiufen',7,5),26,20,[{m:'teahouse',x:1.5}],[0,14],'紅燈籠掛滿整面山牆。','金子挖完了，剩下霧、樓梯，和一壺第三泡才好喝的茶。','芋圓'),
 S('lanterns','十分天燈場','新北市',{x:9250,z:-7120},30,24,[{m:'skylantern',y:1.2,x:-4,s:1.6},{m:'skylantern',y:1.9,x:1,z:3,s:1.6},{m:'skylantern',y:.8,x:6,z:-2,s:1.6}],[0,15],'把願望寫在紙上，點火，放手。','老闆說四面都要寫滿，不然願望會飛歪。',null,{...pad,act:'lantern'}),
 S('harbourrow','正濱彩色屋','基隆市',{x:8338,z:-7748},76,16,[{m:'harbourrow',yaw:Math.PI}],[0,-12],'漁港邊一排調色盤。','下雨天的時候，倒影比房子還鮮豔。基隆人說：所以天天都很鮮豔。','鼎邊趖',pad),
 S('airterminal','桃園機場','桃園市',{x:3800,z:-7180},124,42,[{m:'airterminal',yaw:Math.PI,x:9}],[0,-32],'出境大廳的燈永遠不關。','接機口的牌子上寫過三百種語言的「歡迎回家」。',null,pad),
 S('chenghuang','新竹城隍廟','新竹市',T('hsinchu',10,-85),40,44,[{m:'temple'}],[0,28],'廟埕底下就是小吃街。','城隍爺管陰也管陽，廟口的攤子管飽。','米粉貢丸湯'),
 S('yimin','新埔義民廟','新竹縣',{x:3240,z:-5780},40,44,[{m:'temple'}],[0,28],'客家庄輪流挑飯來拜的大廟。','兩百年來，十五個庄頭輪著煮。輪到的那一年，全村都瘦了。','柿餅',pad),
 S('brokenbridge','龍騰斷橋','苗栗縣',{x:1310,z:-3380},76,14,[{m:'brokenbridge'}],[0,16],'地震震斷的紅磚拱橋。','沒人把它修好，也沒人捨得拆。苗栗人說，斷了也是一種站法。',null,pad),
 S('ciji','豐原慈濟宮','臺中市',T('fengyuan',-80,-30),26,34,[{m:'temple_small'}],[0,22],'廟東小吃的那座廟。','拜完媽祖往右轉，三十公尺內可以吃完三餐。','蚵仔煎'),
 S('bigbuddha','八卦山大佛','彰化縣',{x:-2810,z:1960},26,28,[{m:'buddha_seated',yaw:-H}],[-24,0],'坐在山邊看彰化平原。','考試前學生會來拜。祂沒說會不會過，只是一直坐著。',null,pad),
 S('roundhouse','彰化扇形車庫','彰化縣',T('changhua',-95,-75),66,60,[{m:'roundhouse',z:14,s:.92}],[0,34],'十二道軌道圍著一座轉車臺。','老火車頭進場時會轉半圈，像老演員謝幕。','肉圓'),
 S('tianhou','鹿港天后宮','彰化縣',T('lukang',-40,-20),40,44,[{m:'temple'}],[0,28],'香火把樑木燻成了黑金色。','一府二鹿三艋舺。鹿港人停頓了一下，才說那是很久以前。','蝦猴酥'),
 S('centerstone','地理中心碑','南投縣',T('puli',-65,-30),16,14,[{m:'centerstone'}],[0,12],'全臺灣的正中間。','站在這裡，離哪一片海都一樣遠。埔里人因此特別會煮湯。','紹興香腸'),
 S('sunmoon','日月潭','南投縣',{x:1480,z:2658},40,44,[{m:'temple'}],[0,28],'湖北邊的廟，臺階正對著水。','划船的人說湖心有一座島，島上住著白鹿。白鹿說牠只是路過。','紅茶蛋',pad),
 S('cienta','慈恩塔','南投縣',{x:1790,z:2730},18,18,[{m:'pagoda'}],[0,14],'環湖最高的一支筆。','塔頂剛好到海拔一千公尺，差的那幾公尺是心意。',null,pad),
 S('wuling','合歡山武嶺','南投縣',{x:4725,z:612},34,16,[{m:'summitsign'}],[0,12],'公路能開到最高的地方。','三二七五公尺。空氣很薄，泡麵很香。','泡麵',pad),
 S('chaotian','北港朝天宮','雲林縣',T('beigang',45,-5),40,44,[{m:'temple'}],[0,28],'屋脊上站滿了交趾陶的神仙。','元宵那幾天，整個鎮都是煙。神轎走到哪，炮就炸到哪。','鴨肉羹'),
 S('woodtown','檜意森活村','嘉義市',T('chiayi',140,-95),50,32,[{m:'woodtown'}],[0,24],'日式木屋裡全是檜木味。','伐木的人早就下山了，味道還留在牆裡。','火雞肉飯'),
 S('tropic','北回歸線標','嘉義縣',{x:-2320,z:6260},18,18,[{m:'tropic'}],[0,14],'一腳熱帶，一腳亞熱帶。','夏至那天中午，影子會躲到腳底下。',null,pad),
 S('foresttrain','阿里山小火車','嘉義縣',T('alishan',0,-24),40,14,[{m:'foresttrain',yaw:H}],[0,14],'紅色小火車繞著山轉圈。','螺旋上山，之字下坡。火車喘，你也喘。','高山茶'),
 S('giantree','阿里山神木','嘉義縣',T('alishan',-10,34),24,20,[{m:'giantree'}],[0,-16],'比縣志還老的紅檜。','它看過的日出比你看過的廣告還多。'),
 S('chikan','赤崁樓','臺南市',T('tainan',-185,-80),40,36,[{m:'chikan'}],[0,24],'兩座樓閣，九隻馱碑的石龜。','石龜背上刻的字已經沒幾個人讀得完，石龜倒是都聽過一遍。','擔仔麵'),
 S('anping','安平古堡','臺南市',T('tainan',-340,35),50,44,[{m:'whitefort'}],[0,27],'三層紅磚臺，一座白塔。','以前塔下就是海。海走遠了，蝦捲留下來。','蝦捲'),
 S('chimei','奇美博物館','臺南市',T('tainan',-340,272),96,56,[{m:'domehall',z:-4}],[0,34],'草地盡頭的白色圓頂。','館裡最安靜的是小提琴展間，每一把都在等人。'),
 S('kh85','高雄 85 大樓','高雄市',T('kaohsiung',-30,290),68,46,[{m:'kh85'}],[0,28],'一個「高」字站在港邊。','半夜兩點，頂樓的燈還亮著一格。沒有人知道那是誰。'),
 S('pier2','駁二藝術特區','高雄市',T('kaohsiung',-400,284),92,46,[{m:'warehouses',z:-3}],[0,30],'舊倉庫裡住著大公仔。','鐵軌還在，只是現在跑的是小孩。','木瓜牛奶'),
 S('dragontiger','蓮池潭龍虎塔','高雄市',T('zuoying',-70,-30),46,20,[{m:'pagoda7',x:-13},{m:'pagoda7',x:13}],[0,16],'從龍口進，從虎口出。','走反了也沒事，再走一次就好。','酸菜白肉鍋'),
 S('goldbuddha','佛光山大佛','高雄市',{x:-1700,z:10880},34,34,[{m:'buddha_gold'}],[0,26],'金色大佛看著高屏溪。','四周的鐘聲會慢慢把引擎聲蓋過去。','素麵',pad),
 S('citygate','恆春古城','屏東縣',T('hengchun',-15,-10),48,14,[{m:'citygate'}],[0,16],'城門現在還有車在鑽。','落山風一來，招牌先走，帽子後走，人站著。','綠豆蒜'),
 S('eluanbi','鵝鑾鼻燈塔','屏東縣',{x:1312,z:16748},34,26,[{m:'lighthouse'}],[0,-20],'臺灣最南邊的光。','燈每十秒轉一圈。往南看，就只剩海了。',null,pad),
 S('duoliang','多良車站','臺東縣',{x:2266,z:12441},20,14,[],[0,0],'站台下面就是太平洋。','一天沒幾班車停，但每天都有人來等海。',null,{...pad,soft:true}),
 S('balloons','鹿野高臺','臺東縣',{x:3560,z:9420},60,40,[{m:'balloon',x:-18},{m:'balloon',x:4,z:-10,y:9},{m:'balloon',x:22,z:6,y:4}],[0,22],'清晨升起來的熱氣球。','縱谷的風很準時。氣球比鬧鐘有用。','紅烏龍',pad),
 S('sanxiantai','三仙台','臺東縣',{x:5774,z:8240},24,24,[{m:'eightarch',yaw:H,x:98}],[-8,0],'八個拱，走一趟像海浪。','傳說三位神仙在島上歇過腳。你走完八個拱，也會想歇。',null,{...pad,deck:{x:98,len:194,w:4.6}}),
 S('taroko','太魯閣牌樓','花蓮縣',at('t8a',.035),26,10,[{m:'mountaingate',yaw:'road'}],[0,0],'過了這道門，就是峽谷。','立霧溪切了幾百萬年才切出這條縫。開慢一點，算是尊重。',null,{road:'t8a',soft:true,modelYaw:at('t8a',.035).yaw}),
 S('qingshui','清水斷崖','花蓮縣',at('t9c',.80),10,10,[],[4.2,0],'山直接掉進太平洋。','左邊一千公尺的山，右邊一千公尺的海。中間是你和方向盤。',null,{soft:true}),
 S('eastgate','花蓮慈惠堂','花蓮縣',T('hualien',-120,-85),26,34,[{m:'temple_small'}],[0,22],'山和海中間的一座廟。','花蓮人說颱風都先從這裡登陸，所以這裡的神最會熬夜。','扁食'),
 S('lanyang','蘭陽博物館','宜蘭縣',{x:8960,z:-5800},64,44,[{m:'wedgemuseum'}],[-33,8],'像一塊斜插進地裡的石頭。','外牆是照四季譜寫的。站遠一點，牆會唱歌。',null,pad),
 S('hotspring','礁溪溫泉','宜蘭縣',T('jiaoxi',5,0),44,32,[{m:'hotspring'}],[0,20],'街邊就能把腳放進去。','下雨、冷、剛騎完九彎十八拐——溫泉是為這種時候準備的。','溫泉番茄',{act:'spring'}),
 S('heartweir','七美雙心石滬','澎湖縣',{x:-8750,z:6880},24,20,[{m:'heartweir',z:20,x:10}],[0,-10],'退潮時海裡浮出兩顆心。','抓魚的石牆疊了三百年，後來大家都來這裡抓照片。',null,{...pad,soft:true}),
 S('juguang','莒光樓','金門縣',T('jincheng',-15,0),32,24,[{m:'islandtower'}],[0,18],'郵票上的那一棟。','風獅爺看著海，莒光樓看著風獅爺。','貢糖'),
 S('mazu','馬祖天后宮','連江縣',T('nangan',0,-30),26,34,[{m:'temple_small',z:-1}],[0,20],'海上來的神，住在海邊。','四、五月的夜裡，海會自己發藍光。','老酒麵線'),
 S('greenlight','綠島燈塔','臺東縣',{x:6132,z:11240},34,26,[{m:'lighthouse'}],[0,20],'白色燈塔守著黑潮。','夜裡只聽得到浪和機車。',null,pad),
 S('tatala','蘭嶼拼板舟','臺東縣',{x:6900,z:15480},16,14,[{m:'tatala'}],[0,-12],'不用一根釘子的船。','飛魚來的季節，海是有規矩的。看，不要碰。',null,pad)
];
const FAR={tp101:2600,kh85:2600,grandhotel:900,wheel:900,brickhall:500,memorial:500,bigbuddha:500,goldbuddha:900,airterminal:500,cienta:500,balloons:900,redfort:200,sanxiantai:500};for(const s of SIGHTS)s.far=FAR[s.id]||0;
export const sightById=Object.fromEntries(SIGHTS.map(s=>[s.id,s]));
export const COUNTIES=[...new Set(['臺中市',...SIGHTS.map(s=>s.county)])];
// Short access lanes join the places outside town to the nearest road.
const joinRoad=(s,ahead=null)=>{let d=1e9,b=null;const see=(p,k=0)=>{const x=p.x-s.x,z=p.z-s.z,e=Math.hypot(x,z)+k;if(e<d&&!(ahead&&x*ahead.x+z*ahead.z<-2)){d=e;b=p}};for(const r of ROUTES)for(let i=2;i<r.points.length-2;i++)if(!(r.y[i]>.05)&&!r.slip&&!r.median&&!(r.tunnel&&r.s[i]>r.tunnel[0]-60&&r.s[i]<r.tunnel[1]+60))see(r.points[i]);
 for(const t of TOWNS)for(const r of t.roads)for(const v of[Math.max(r.start+3,Math.min(r.end-3,r.axis==='x'?s.x:s.z)),r.start+3,r.end-3])see(r.axis==='x'?{x:v,z:r.fixed}:{x:r.fixed,z:v});return b&&{b,d:Math.hypot(b.x-s.x,b.z-s.z)}};
const lane=(s,id,name,{b,d})=>{if(d<14||d>1500)return[];const n=Math.max(2,Math.round(d/14)),pts=Array.from({length:n+1},(_,i)=>{const t=i/n,k=Math.sin(t*Math.PI)*Math.min(14,d*.08);return{x:s.x+(b.x-s.x)*t+(b.z-s.z)/d*k,z:s.z+(b.z-s.z)*t-(b.x-s.x)/d*k}});Object.assign(pts[n],{x:b.x,z:b.z});return[{id,name,width:7,speed:26,lanes:2,type:'street',path:true,rail:false,lane:true,isle:true,points:pts,length:d}]};
export const LANES=SIGHTS.filter(s=>s.pad&&s.county!=='連江縣').flatMap(s=>lane(s,'lane-'+s.id,'往'+s.name,joinRoad(s)));
// Stations out in the fields: the gate faces the town it serves, and a short road leads to it.
export const fieldGate=(l,s)=>{const nx=Math.cos(s.yaw),nz=-Math.sin(s.yaw),near=TOWNS.find(t=>s.x>=t.bounds.minX-60&&s.x<=t.bounds.maxX+60&&s.z>=t.bounds.minZ-60&&s.z<=t.bounds.maxZ+60)||townById[s.town],side=near&&s.town!=='taichung'?Math.sign((near.x-s.x)*nx+(near.z-s.z)*nz)||1:1,off=(s.under?7:l.car==='hsr'?19:12)+4;return{x:s.x+nx*side*off,z:s.z+nz*side*off,yaw:Math.atan2(nx*side,nz*side)}};
for(const l of LINES)for(const s of l.stops){if(s.x>-5350&&s.x<98&&s.z>-1150&&s.z<900||TOWNS.some(t=>s.x>t.bounds.minX&&s.x<t.bounds.maxX&&s.z>t.bounds.minZ&&s.z<t.bounds.maxZ))continue;const g=fieldGate(l,s),f={x:Math.sin(g.yaw),z:Math.cos(g.yaw)},q={x:g.x+f.x*13,z:g.z+f.z*13},j=joinRoad(q,f);if(j&&j.d>26&&j.d<1250&&!(j.b.x>-5350&&j.b.x<98&&j.b.z>-1150&&j.b.z<900))LANES.push(...lane(q,'lane-'+s.id,s.name+'站前路',j))}
// Room to stop and turn round where such a road ends.
const pads=[];for(const l of LANES){const s=sightById[l.id.slice(5)],a=l.points[0],e=l.points[1];let n;if(s){const x=s.x-s.modelX,z=s.z-s.modelZ,d=Math.hypot(x,z)||1;n={x:x/d,z:z/d}}else{const d=Math.hypot(e.x-a.x,e.z-a.z);n={x:(e.x-a.x)/d,z:(e.z-a.z)/d}}const k=s?3.5:1,c={x:a.x+n.x*k,z:a.z+n.z*k};pads.push({...l,id:'pad-'+l.id.slice(5),width:s?13:15,turn:true,length:.2,points:[{x:c.x-n.x*.1,z:c.z-n.z*.1},{x:c.x+n.x*.1,z:c.z+n.z*.1}]})}LANES.push(...pads,...DRIVES);
// Two small airfields besides the one on the hill.
for(const[id,x0,x1,z]of[['tpe',4000,4400,-7300],['mzg',-9270,-8860,5250],['khh',-3440,-3020,12180]]){const n=Math.round((x1-x0)/14);LANES.push({id:'runway-'+id,name:'跑道',width:34,speed:26,lanes:2,type:'street',path:true,rail:false,lane:true,runway:true,isle:true,points:Array.from({length:n+1},(_,i)=>({x:x0+(x1-x0)*i/n,z})),length:x1-x0})}
// Aprons: where the aircraft stand. Drawn in concrete, without markings.
for(const[id,x0,x1,z,w]of[['tpe',3990,4085,-7349,58],['mzg',-9260,-9160,5201,56],['khh',-3290,-3150,12229,58],['hun',7215,7295,2050,56],['ttt',3530,3600,10655,50]]){const n=Math.round((x1-x0)/10);LANES.push({id:'apron-'+id,name:'停機坪',width:w,speed:26,lanes:2,type:'street',path:true,rail:false,lane:true,runway:true,apron:true,isle:true,points:Array.from({length:n+1},(_,i)=>({x:x0+(x1-x0)*i/n,z})),length:x1-x0})}
export const laneAt=index(LANES,48,30);
