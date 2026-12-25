import {SPOTS} from './spots.mjs';
import {LOCAL} from './goods.mjs';
// One thing to do in each county, named after something people really go there for. Hosts and lines are invented.
const c=(id,county,title,kind,o)=>({id,county,title,kind,pay:300,...o,...SPOTS[id],food:LOCAL.find(f=>f.county===county)?.id});
const all=[
 c('taipei','臺北市','高架夜跑','race',{mode:'foot',n:5,step:95,text:'跑完一圈，跟上光圈',host:'號碼布別好。這座城市半夜最好跑。',done:'終點的水是冰的，掌聲是真的。',pay:520}),
 c('newtaipei','新北市','平溪放天燈','lantern',{text:'看準風停的時候放手',rounds:3,host:'四面都要寫。寫錯字沒關係，神明看得懂。',done:'三盞燈一起上去，越來越小，最後和星星分不清楚。',verb:'放手'}),
 c('keelung','基隆市','夜釣鎖管','timing',{text:'燈一亮，鎖管就靠過來。浮標沉下去時拉竿',rounds:5,host:'外海浪大，今天在岸邊就有。',done:'五尾，透明的，還在眨眼睛。',verb:'拉竿'}),
 c('taoyuan','桃園市','大溪打陀螺','timing',{text:'繩子拉到底的那一下最有力',rounds:5,host:'這顆六十斤。會打的人，讓它自己站半小時。',done:'陀螺站住了，整個廣場安靜下來聽它轉。',verb:'拉繩'}),
 c('hsinchucity','新竹市','風城放風箏','timing',{text:'風一來就放線',rounds:6,host:'在新竹不用跑，站著就飛了。',done:'線放完了。它比城隍廟的屋頂還高。',verb:'放線'}),
 c('hsinchu','新竹縣','義民祭挑擔','race',{mode:'foot',n:4,step:80,load:true,text:'挑著擔子走完一段，別跑太急',host:'輪到我們庄了。飯是熱的，不要灑出來。',done:'一百年來每個人的肩膀都是這樣練的。',pay:560}),
 c('miaoli','苗栗縣','大湖採草莓','collect',{n:9,time:55,r:24,text:'把熟的草莓採下來',host:'紅到蒂頭的才摘。白屁股的明天再來。',done:'一籃剛剛好，路上吃掉一半也沒人知道。',look:'berry'}),
 c('taichung','臺中市','草悟道鐵馬','race',{mode:'bike',n:6,step:120,text:'騎車繞一圈，任何機車或單車都行',host:'以前這裡是一條水溝。現在是全臺中最會曬太陽的地方。',done:'風是熱的，但是是往前的。',pay:480}),
 c('changhua','彰化縣','炸肉圓','timing',{text:'皮浮起來、變透明就要撈',rounds:6,host:'油要低溫，人也要。急的人做不了肉圓。',done:'六顆都沒破。老闆第一次點頭。',verb:'撈起來'}),
 c('nantou','南投縣','日月潭泳渡','swim',{n:5,step:46,text:'游過每一個浮標',host:'一年一次，幾萬個人一起下水。今天只有你。',done:'爬上岸時，整座潭都是你的。',pay:700}),
 c('yunlin','雲林縣','虎尾布袋戲','show',{text:'在戲臺前面看完這一齣',lines:['「各路英雄請坐好——今晚的主角，還沒到。」','「你就是那個到處借車的？在下只借道，不借車。」','「哼！看掌！」（後臺有人撞到鑼）','「江湖路遠，後會有期。散戲之後，板凳請歸位。」'],host:'前面有位子。小朋友坐前面，大人假裝陪小朋友。',done:'木偶鞠躬，你也鞠躬了。'}),
 c('chiayicity','嘉義市','管樂節打鼓','timing',{text:'跟著拍子敲',rounds:8,fast:1.35,host:'十二月整個城市都在吹喇叭。缺一個打鼓的。',done:'最後一下，全街的人一起停。',verb:'敲'}),
 c('chiayi','嘉義縣','阿里山看日出','sunrise',{text:'等太陽從玉山後面出來',host:'祝山線的人都在搶位子。這裡沒人知道。',done:'大家都舉起手機。你沒有，所以你記得比較久。'}),
 c('tainan','臺南市','鹽水蜂炮','dodge',{time:24,text:'站在圈裡，閃過飛來的炮',host:'安全帽戴好，毛巾圍好。被炸到的人今年會發。',done:'衣服上十幾個洞，每個都算運氣。',pay:900}),
 c('kaohsiung','高雄市','港邊吊貨櫃','timing',{text:'對準了再放',rounds:5,host:'一個貨櫃四十呎。放歪了整條船都要重來。',done:'五個疊得整整齊齊，船長按了一聲喇叭。',verb:'放下'}),
 c('pingtung','屏東縣','拉黑鮪魚','mash',{time:18,power:24,text:'一直按，別讓牠把線拉走',host:'五月的黑鮪比車還重。手套戴兩層。',done:'兩百三十公斤。碼頭上的人都圍過來了。',verb:'拉',pay:760}),
 c('yilan','宜蘭縣','頭城搶孤','mash',{time:17,power:22,text:'柱子抹了牛油，一直往上爬',host:'十幾層樓高，全是油。上去的人說風景很好。',done:'旗子拿到了。下來比上去難。',verb:'往上爬',pay:760}),
 c('hualien','花蓮縣','峽谷馬拉松','race',{mode:'foot',n:6,step:110,text:'沿著路跑完六個點',host:'聽到水聲就對了。水在下面，天在上面，你在中間。',done:'最後一個彎之後，整個峽谷都在回音。',pay:680}),
 c('taitung','臺東縣','鹿野熱氣球','balloon',{text:'坐上熱氣球，升到六十公尺',high:60,host:'早上五點的風最乖。上去以後不要大聲講話，雲會跑。',done:'縱谷像一條沒摺好的棉被。',pay:800}),
 c('penghu','澎湖縣','花火節','fireworks',{text:'抬頭看',time:24,host:'每年夏天，海會被點亮好幾次。',done:'最後一發的回音，過了三秒才從海那邊回來。'}),
 c('kinmen','金門縣','中秋博狀元','dice',{text:'擲六顆骰子，四點越多越好',host:'六顆骰子一個碗。先說好，狀元餅要分給大家。',done:'',verb:'擲骰子'}),
 c('lienchiang','連江縣','追藍眼淚','collect',{n:8,time:60,r:26,night:true,text:'把沙灘上發光的貝殼撿起來',host:'關掉手電筒。等一下，海會自己亮。',done:'腳印也在發光，一步一步，走回燈塔那邊。',look:'glow'})
];
export const COUNTY_PLAY=all;
export const playById=Object.fromEntries(all.map(d=>[d.id,d]));
