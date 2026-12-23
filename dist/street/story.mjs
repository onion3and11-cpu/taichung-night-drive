// Original story, characters and dialogue for 臺中夜行. All people, teams and shops are fictional.
export const CAST={
 xia:{name:'阿霞',role:'霞姐機車行',coat:'#b5483f',color:'#ef8f6b',mark:'霞'},
 ye:{name:'老葉',role:'夜班車隊調度',coat:'#c9963a',color:'#f0c25c',mark:'葉'},
 man:{name:'小蔓',role:'地下電台主持人',coat:'#3f6f86',color:'#6fd0d6',mark:'蔓'},
 de:{name:'阿德',role:'逢甲夜班車隊',coat:'#4d78a8',color:'#8fb6ff',mark:'德'},
 shen:{name:'沈董',role:'合昇開發',color:'#d9b7ff'},
 coach:{name:'總教頭',role:'夜行九局隊',color:'#ff7a68'},
 you:{name:'阿夜',role:'你',color:'#f4ecd6'},
 radio:{name:'警用頻道',role:'',color:'#8ec6e4'}
};
export const GIVERS={
 xia:{x:-44,z:114.6,yaw:Math.PI},
 ye:{x:-404,z:114.6,yaw:Math.PI},
 man:{x:-652,z:114.6,yaw:Math.PI},
 de:{x:-1400,z:-409.6,yaw:0}
};
export const GARAGE={x:-44,z:106,name:'霞姐機車行'};
const taxi='#e2ac34';
export const STORY=[
 {id:'first',giver:'xia',no:'一',title:'第一單',brief:'替霞姐把一盒零件送到中山路。',reward:300,steps:[
  {t:'say',lines:[['xia','阿夜？回來也不講一聲。車還會騎吧？'],['xia','這盒化油器送去中山路給老葉。兩分鐘，他脾氣不好。'],['you','我回來才十分鐘，就有工作了。']]},
  {t:'go',at:{x:-150,z:207},r:7,time:120,name:'老葉的收件點',text:'把零件送到中山路'},
  {t:'say',lines:[['ye','零件是對的，人也是對的。'],['ye','我那邊缺一個敢開夜路的司機。有空來找我。']]}]},
 {id:'borrow',giver:'xia',no:'二',title:'借回來的紅車',brief:'客人的紅色跑車被人開走，停在公園路。把它開回來。',reward:600,steps:[
  {t:'say',lines:[['xia','客人寄放的紅色跑車，被夜行九局隊「借」走了。'],['xia','車停在公園路，旁邊有兩個人顧。你去把它借回來。'],['you','借回來的意思是，不用問他們。']]},
  {t:'car',key:'red',model:'coupe',color:'#c23a35',x:-228,z:5,yaw:-Math.PI/2},
  {t:'foes',list:[{x:-222,z:11,kind:'slugger'},{x:-236,z:10.6,kind:'runner'}],passive:true},
  {t:'enter',key:'red',name:'紅色跑車',text:'坐上紅色跑車'},
  {t:'heat',level:2},
  {t:'say',lines:[['radio','公園路有車輛防盜警報，附近巡邏車前往查看。'],['you','九局隊居然還裝了防盜器。']]},
  {t:'evade',cap:2,text:'甩開警車'},
  {t:'deliver',key:'red',at:{x:-44,z:107},r:7,name:'霞姐機車行',cap:2,text:'把跑車開回機車行'},
  {t:'say',lines:[['xia','一道刮痕兩百。算了，今天心情好。']]}]},
 {id:'toll',giver:'xia',no:'三',title:'騎樓下的帳本',brief:'九局隊挨家收「加油費」。趕走他們，帶回帳本。',reward:700,quiet:true,steps:[
  {t:'say',lines:[['xia','繼光街的早餐店打來，九局隊又去收「加油費」。'],['xia','他們有一本帳，誰家付多少都寫在裡面。'],['you','那本帳，今天換人保管。']]},
  {t:'go',at:{x:-132,z:146},r:24,name:'繼光街',text:'前往繼光街'},
  {t:'foes',list:[{x:-134,z:160,kind:'runner'},{x:-120.6,z:162,kind:'slugger'},{x:-134.5,z:172,kind:'catcher'}],text:'趕走收帳的人',wait:true},
  {t:'pick',at:{x:-134,z:167},name:'帳本',text:'撿起帳本'},
  {t:'go',at:{x:-44,z:109},r:8,name:'霞姐機車行',text:'把帳本帶回去'},
  {t:'say',lines:[['xia','七十四家店……連賣豆花的都不放過。'],['xia','這不是幾個小混混在搞，上面有人在算帳。']]}]},
 {id:'fare',giver:'ye',no:'四',title:'末班車之後',brief:'開老葉的計程車，載一位會計離開市區。',reward:900,steps:[
  {t:'say',lines:[['ye','有個客人，付現金，只問一件事：司機嘴巴緊不緊。'],['ye','車在路邊。人在三民路等。']]},
  {t:'car',key:'cab',model:'taxi',color:taxi,x:-414,z:107.5,yaw:-Math.PI/2},
  {t:'enter',key:'cab',name:'老葉的計程車',text:'坐上計程車'},
  {t:'deliver',key:'cab',at:{x:-540,z:212},r:8,name:'上車地點',text:'到三民路接客人'},
  {t:'say',lines:[['ye','無線電先關掉。她是九局隊的會計，今晚不想幹了。'],['you','後面那台車，從剛才就跟著我們。']]},
  {t:'tail',list:[{model:'van',color:'#26323a',at:{x:-540,z:285}},{model:'sedan',color:'#26323a',at:{x:-620,z:208}}]},
  {t:'deliver',key:'cab',at:{x:26,z:138},r:9,time:150,name:'臺中車站',text:'甩開追車，趕到臺中車站'},
  {t:'say',lines:[['ye','她搭上車了。留了一句話：總教頭會從運鈔開始查。'],['ye','所以，我們要先查到那台運鈔的車。']]}]},
 {id:'van',giver:'ye',no:'五',title:'白色廂型車',brief:'攔下替九局隊運錢的廂型車。',reward:1200,quiet:true,steps:[
  {t:'say',lines:[['ye','白色廂型車，每晚繞中區收一圈錢。現在剛過民族路。'],['ye','撞它、打它的輪胎都行。別讓它跑出兩百公尺。']]},
  {t:'chase',key:'van',model:'van',color:'#e4e2da',x:-300,z:104.8,yaw:Math.PI/2,max:15.5,hp:100,text:'攔下白色廂型車',name:'白色廂型車'},
  {t:'pickAt',key:'van',name:'錢袋',text:'拿走錢袋'},
  {t:'say',lines:[['you','錢袋底下還有一張車票。日期是後天。'],['ye','他要跑。去找小蔓，讓全城的人都聽到。']]}]},
 {id:'signal',giver:'man',no:'六',title:'全城收聽',brief:'在三個屋簷下裝好發射器，讓電台蓋過整個中區。',reward:1300,steps:[
  {t:'say',lines:[['man','你就是阿夜？聲音比我想的還累。'],['man','三個發射器，九十秒內全部裝好。第一顆開機後，訊號就會被盯上。'],['you','所以我最好一直移動。']]},
  {t:'race',points:[{x:-545,z:30},{x:-325,z:8},{x:-325,z:200}],time:100,name:'發射點',text:'裝好發射器'},
  {t:'heat',level:3},
  {t:'say',lines:[['radio','中區出現不明廣播訊號，機車或汽車一輛，攔查。'],['man','收到訊號了，很乾淨。現在換你變乾淨。']]},
  {t:'evade',cap:3,text:'離開警方視線'}]},
 {id:'evidence',giver:'man',no:'七',title:'證物袋',brief:'帳本影本鎖在一輛巡邏車上。把整台車開回來。',reward:1600,steps:[
  {t:'say',lines:[['man','有人把帳本的影本交給警察，結果它躺在一台沒人開的巡邏車裡。'],['man','與其等它消失，不如我們先把車借走。'],['you','這次連「借」字都很勉強。']]},
  {t:'car',key:'patrol',model:'cruiser',color:'#e6e9e6',x:-722.5,z:62,yaw:Math.PI},
  {t:'enter',key:'patrol',name:'巡邏車',text:'開走巡邏車'},
  {t:'heat',level:3},
  {t:'say',lines:[['radio','巡邏車遭竊。所有單位注意，自由路。'],['man','三十秒，我讓他們的無線電只聽得到我的歌單。']]},
  {t:'survive',time:26,cap:3,text:'撐過去，別被攔下'},
  {t:'cool',level:2},
  {t:'evade',cap:3,text:'甩開剩下的警車'},
  {t:'deliver',cap:3,key:'patrol',at:{x:-652,z:106},r:8,name:'地下電台',text:'把車開到小蔓那裡'},
  {t:'say',lines:[['man','有了。最後一頁的簽名，寫得還真漂亮。'],['man','總教頭今晚在三民路。球季該結束了。']]}]},
 {id:'final',giver:'man',no:'八',title:'最後一局',brief:'在三民路攔下總教頭，結束九局隊的生意。',reward:4000,quiet:true,steps:[
  {t:'say',lines:[['man','他們全員到齊。這一局打完，你就把車票拿來給我看。'],['xia','活著回來。你還欠我一道刮痕的錢。']]},
  {t:'go',at:{x:-545,z:150},r:26,name:'三民路',text:'前往三民路'},
  {t:'say',lines:[['coach','你就是那個到處「借」東西的？'],['coach','兄弟們，上壘。']]},
  {t:'foes',list:[{x:-535.5,z:166,kind:'runner'},{x:-554.5,z:168,kind:'slugger'},{x:-536,z:178,kind:'closer'},{x:-554,z:182,kind:'pitcher'}],text:'擊退第一波',wait:true},
  {t:'foes',list:[{x:-535.5,z:128,kind:'closer'},{x:-554.5,z:126,kind:'captain'},{x:-536,z:122,kind:'catcher'}],text:'後面又來一車人',wait:true},
  {t:'foes',list:[{x:-554.5,z:188,kind:'boss'}],text:'擊敗總教頭',wait:true},
  {t:'pick',at:{x:-554.5,z:186},name:'車票',text:'拿走車票'},
  {t:'heat',level:3},
  {t:'evade',cap:3,text:'離開現場，甩開警方'},
  {t:'go',at:{x:26,z:138},r:9,name:'臺中車站',text:'回到臺中車站'},
  {t:'say',lines:[['xia','車票呢？'],['you','在這。單程的，沒人要用了。'],['man','各位聽眾，現在時間深夜。今晚中區的騎樓，燈都還亮著。']]}],ending:'第一部完'},
 // ---- second part: who the money was for -------------------------------------------------------------------
 {id:'towers',giver:'man',no:'九',title:'七期的燈',brief:'帳本最後一頁的簽名，還有一個。跟著那台黑頭車，別讓他發現。',reward:1800,steps:[
  {t:'say',lines:[['man','帳本的最後一頁有兩個簽名。一個是總教頭，另一個是「合昇開發」。'],['man','他們的黑頭車每晚從惠來路出發，繞一圈才回家。跟著它。'],['you','跟車我會。不被看到，比較難。']]},
  {t:'go',at:{x:-1290,z:103},r:26,name:'惠來路口',text:'前往惠來路口'},
  {t:'car',key:'black',model:'sedan',color:'#15191c',x:-1338,z:62,yaw:0,driver:true},
  {t:'follow',key:'black',max:10.5,path:[{x:-1335,z:100},{x:-1452,z:100},{x:-1570,z:100},{x:-1570,z:-30},{x:-1570,z:-150},{x:-1455,z:-150},{x:-1352,z:-150}],name:'黑頭車',text:'跟著黑頭車，保持距離'},
  {t:'say',lines:[['you','它停在一片空地前面。旁邊掛著一整條街的模型。'],['man','那是繼光街，沒有騎樓的繼光街。他們要拆的是我們。']]}]},
 {id:'fengjia',giver:'de',no:'十',title:'逢甲不塞車',brief:'贏了阿德的車隊，他就把整隊人借給你。',reward:2200,quiet:true,steps:[
  {t:'say',lines:[['de','小蔓說你開車還可以。「還可以」在逢甲不算數。'],['de','繞兩條街一圈，贏我三個人。輸了就去幫我排雞排。']]},
  {t:'car',key:'mine',model:'coupe',color:'#e8b23a',x:-1388,z:-396.6,yaw:-Math.PI/2},
  {t:'enter',key:'mine',name:'比賽用車',text:'坐上黃色跑車'},
  {t:'rivals',list:[{model:'coupe',color:'#3f8f86',at:{x:-1398,z:-403.4}},{model:'sedan',color:'#a5485a',at:{x:-1388,z:-403.4}},{model:'coupe',color:'#7a5fa0',at:{x:-1406,z:-396.6}}],max:15.5,yaw:-Math.PI/2,points:[{x:-1455,z:-400},{x:-1562,z:-400},{x:-1570,z:-290},{x:-1570,z:-160},{x:-1455,z:-150},{x:-1345,z:-150},{x:-1335,z:-270},{x:-1335,z:-392},{x:-1400,z:-400}],r:13,name:'檢查點',text:'第一個回到起點'},
  {t:'say',lines:[['de','……你轉彎的時候都不想一下的嗎？'],['de','好，車隊的電話你留著。沈董那群人，我們也看不順眼。']]}]},
 {id:'witness',giver:'ye',no:'十一',title:'會走路的證據',brief:'會計回來了。把她送到歌劇院，路上會有人攔。',reward:2400,steps:[
  {t:'say',lines:[['ye','還記得末班車那位會計嗎？她把正本帶回來了。'],['ye','有個記者在歌劇院等。你開車，她拿證據。']]},
  {t:'car',key:'cab',model:'taxi',color:taxi,x:-414,z:107.5,yaw:-Math.PI/2},
  {t:'enter',key:'cab',name:'老葉的計程車',text:'坐上計程車'},
  {t:'deliver',key:'cab',at:{x:-545,z:212},r:9,name:'上車地點',text:'到三民路接會計'},
  {t:'say',lines:[['ye','人上車了。別開小路，他們連巷子都有人。'],['you','後照鏡裡三台車，都沒開大燈。']]},
  {t:'tail',list:[{model:'van',color:'#1f262b',at:{x:-545,z:285}},{model:'coupe',color:'#1f262b',at:{x:-640,z:208}},{model:'sedan',color:'#1f262b',at:{x:-450,z:208}}]},
  {t:'deliver',key:'cab',at:{x:-1452,z:106},r:11,time:210,name:'國家歌劇院',text:'甩開追車，把會計送到歌劇院'},
  {t:'say',lines:[['ye','記者拿到了。明天早上見報。'],['ye','今晚他們一定會先動手。去找霞姐。']]}]},
 {id:'yard',giver:'xia',no:'十二',title:'拆除隊',brief:'三台工程車今晚要開進繼光街。讓它們停在半路。',reward:2800,quiet:true,steps:[
  {t:'say',lines:[['xia','他們等不到天亮，三台工程車已經停在五權路。'],['xia','車裡都是器材，沒有人。你懂我意思。'],['you','懂。修車的人叫我去拆車。']]},
  {t:'go',at:{x:-730,z:-110},r:44,name:'五權路',text:'前往五權路'},
  {t:'car',key:'t1',model:'van',color:'#c7862c',x:-735.6,z:-120,yaw:0},{t:'car',key:'t2',model:'van',color:'#c7862c',x:-735.6,z:-134,yaw:0},{t:'car',key:'t3',model:'van',color:'#c7862c',x:-735.6,z:-148,yaw:0},
  {t:'foes',list:[{x:-740.5,z:-118,kind:'slugger'},{x:-740.5,z:-136,kind:'closer'},{x:-719.6,z:-130,kind:'runner'},{x:-719.6,z:-146,kind:'pitcher'}],passive:true},
  {t:'wreck',keys:['t1','t2','t3'],name:'工程車',text:'毀掉工程車'},
  {t:'heat',level:3},
  {t:'say',lines:[['radio','五權路連續爆炸，所有單位前往。'],['xia','聲音我這裡都聽得到。快走！']]},
  {t:'evade',cap:3,text:'離開現場，甩開警方'}]},
 {id:'flight',giver:'de',no:'十三',title:'整條路都在飛',brief:'沈董的司機帶著合約往七期跑。追上他之前，先學會飛。',reward:3200,quiet:true,steps:[
  {t:'say',lines:[['de','沈董的司機開一台改過的跑車，直線沒人追得上。'],['de','所以別走直線。我在大道上擺了跳台，先飛一次給我看。']]},
  {t:'car',key:'fly',model:'coupe',color:'#d9573f',x:-1372,z:-396.6,yaw:-Math.PI/2},
  {t:'enter',key:'fly',name:'改裝跑車',text:'坐上改裝跑車'},
  {t:'jump',min:14,at:{x:-1570,z:20},yaw:0,name:'河南路跳台',text:'從河南路跳台飛出 14 公尺'},
  {t:'say',lines:[['de','四個輪子都離地了！好，他剛開上臺灣大道，去吧。']]},
  {t:'chase',key:'boss',model:'coupe',color:'#e9e5da',x:-1530,z:104.8,yaw:Math.PI/2,max:17.5,hp:120,text:'攔下白色跑車',name:'白色跑車',lost:'跑車跑掉了'},
  {t:'pickAt',key:'boss',name:'合約',text:'拿走合約'},
  {t:'say',lines:[['you','整條繼光街，一戶三萬。連豆花攤都有報價。'],['de','拿去給小蔓念，念到全臺中都睡不著。']]}]},
 {id:'dawn',giver:'man',no:'十四',title:'天亮以前',brief:'沈董今晚要離開臺中。這條街等不到明天。',reward:8000,quiet:true,steps:[
  {t:'say',lines:[['man','電台今晚只播一個節目：念合約，一戶一戶念。'],['man','沈董在七期收東西，他請了所有還能打的人。'],['xia','車我修好了。你活著開回來就好，刮痕不算錢。']]},
  {t:'go',at:{x:-1225,z:72},r:24,name:'七期大樓',text:'前往七期大樓'},
  {t:'say',lines:[['shen','年輕人，你知道這條街值多少嗎？'],['you','知道。你開三萬。']]},
  {t:'foes',list:[{x:-1236,z:52,kind:'runner'},{x:-1214,z:52,kind:'slugger'},{x:-1240,z:44,kind:'closer'},{x:-1210,z:44,kind:'pitcher'}],text:'擊退保鏢',wait:true},
  {t:'foes',list:[{x:-1238,z:40,kind:'closer'},{x:-1225,z:36,kind:'captain'},{x:-1212,z:40,kind:'catcher'},{x:-1230,z:32,kind:'closer'}],text:'大門又出來一批人',wait:true},
  {t:'say',lines:[['man','他從側門跑了！白色轎車，往臺灣大道！']]},
  {t:'chase',key:'shen',model:'sedan',color:'#f1eee4',x:-1190,z:104.8,yaw:Math.PI/2,max:17,hp:150,text:'攔下沈董',name:'沈董的車',lost:'沈董跑掉了'},
  {t:'heat',level:4},
  {t:'say',lines:[['radio','臺灣大道二段發生追撞，全區警力支援。'],['man','不用打了。早報已經在印，你只要撐到他們的長官看到。']]},
  {t:'survive',time:45,cap:4,text:'撐到早報出來'},
  {t:'cool',level:2},
  {t:'evade',cap:3,text:'甩開剩下的警車'},
  {t:'time',value:5.4},
  {t:'go',at:{x:-226,z:-24},r:9,name:'臺中公園',text:'到湖邊去，大家都在等你'},
  {t:'say',lines:[['ye','早報，頭版。沈董的照片拍得不錯。'],['de','雞排我請，排隊的是我的人。'],['xia','天亮了。還不回去開店？'],['man','各位聽眾，早安。這裡是還沒拆的臺中。']]}],ending:'全劇終'}
];
export const SIDE={
 courier:{id:'courier',title:'深夜外送',color:'#9fd29a',mark:'送',at:{x:-200,z:114.6},brief:'連送三單。越快，小費越多。'},
 sprint:{id:'sprint',title:'中區計時賽',color:'#e79ad0',mark:'賽',at:{x:-300,z:85.2},brief:'繞中區一圈，挑戰自己的最佳時間。'},
 race:{id:'race',title:'逢甲街頭賽',color:'#8fb6ff',mark:'拼',at:{x:-1424,z:-409.6},brief:'三條路線輪流跑，每次都有三個對手。第一名拿獎金。'},
 order:{id:'order',title:'霞姐的車單',color:'#c9b27a',mark:'單',at:{x:-66,z:114.6},brief:'她缺哪一種車，你就去街上找一台開回來。車況越好錢越多。'},
 taxi:{id:'taxi',title:'計程車',color:'#f0c25c',mark:'客',brief:'坐上任何計程車，停穩後按 E 開始載客。'}
};
// Street races: a start line with a grid, then the corners. The three take turns.
export const RACES=[
 {title:'逢甲一圈',yaw:-Math.PI/2,grid:[{x:-1398,z:-403.4},{x:-1388,z:-403.4},{x:-1406,z:-396.6}],start:{x:-1388,z:-396.6},max:16.5,points:[[-1455,-400],[-1562,-400],[-1570,-290],[-1570,-160],[-1455,-150],[-1345,-150],[-1335,-270],[-1335,-392],[-1400,-400]]},
 {title:'福星往大道',yaw:-Math.PI/2,grid:[{x:-1398,z:-403.4},{x:-1388,z:-403.4},{x:-1406,z:-396.6}],start:{x:-1388,z:-396.6},max:17.5,points:[[-1562,-400],[-1570,-200],[-1570,0],[-1562,100],[-1452,100],[-1335,100]]},
 {title:'惠來長直線',yaw:Math.PI/2,grid:[{x:-1386,z:-396.6},{x:-1396,z:-396.6},{x:-1378,z:-403.4}],start:{x:-1396,z:-403.4},max:18.5,points:[[-1343,-400],[-1335,-270],[-1335,-150],[-1335,0],[-1335,92],[-1225,100],[-1123,100]]}
].map(r=>({...r,points:r.points.map(([x,z])=>({x,z}))}));
export const WANTED=['coupe','taxi','van','sedan','racer','cruiser'];
export const DROPS=[[-60,206],[-128,190],[-325,40],[-325,180],[-440,107],[-545,40],[-545,230],[-640,107],[-730,40],[-730,180],[-450,0],[-730,-120],[-545,-140],[-380,-440],[-800,-215],[-900,-300],[-1000,107],[-1115,20],[-1115,212],[-1225,107],[-1335,-60],[-1450,107],[-1455,212],[-1570,30],[-1455,-150],[-1520,-400],[-1200,-150],[-1000,-150],[-250,-215],[-128,-330],[-200,5],[-620,5],[-250,107],[-100,94]].map(([x,z])=>({x,z}));
export const CIRCUIT=[[-420,100],[-545,40],[-545,0],[-420,0],[-325,30],[-325,100],[-220,100],[-128,30],[-300,100]].map(([x,z])=>({x,z}));
