// Two players: starts the bundled server on this computer, prints the addresses to open, and opens the first one. Nothing to install besides Node.js.
// node start-duo.mjs            this computer and others on the same network
// node start-duo.mjs --local    this computer only (two windows side by side)
import {fork,spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {networkInterfaces} from 'node:os';
import {fileURLToPath} from 'node:url';
const local=process.argv.includes('--local'),quiet=process.argv.includes('--no-open')||process.env.NO_OPEN,host=local?'127.0.0.1':'0.0.0.0',here=fileURLToPath(new URL('./',import.meta.url));
const free=port=>new Promise(ok=>{const s=createServer();s.once('error',()=>ok(false));s.listen(port,host,()=>s.close(()=>ok(true)))});
const wanted=[Number(process.env.PORT)||8000,8090,8091,8092];let port=0;for(const p of wanted)if(await free(p)){port=p;break}
if(!port){console.log('8000、8090 到 8092 都被占用了，請先關掉其他視窗再試。');process.exit(1)}
const game=fork(fileURLToPath(new URL('./server/server.mjs',import.meta.url)),[],{cwd:here,silent:true,env:{...process.env,PORT:String(port),HOST:host,DATA_DIR:process.env.DATA_DIR||fileURLToPath(new URL('./duo-data/',import.meta.url))}});
let said=false;game.stderr.on('data',c=>process.stderr.write(c));game.on('exit',c=>process.exit(c||0));
const home=l=>Object.values(networkInterfaces()).flat().filter(i=>i&&i.family==='IPv4'&&!i.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address);
game.stdout.on('data',()=>{if(said)return;said=true;const mine='http://127.0.0.1:'+port+'/',lan=local?[]:home();
 console.log(['','  臺中夜行　雙人伺服器開好了，這個視窗不要關。','','  你這台電腦：        '+mine,...lan.map(a=>'  同一個 Wi-Fi 的朋友：http://'+a+':'+port+'/'),'  同一台電腦開第二個：http://localhost:'+port+'/　（另一份存檔，不會蓋到第一個）','','  進遊戲後按 N 打開選單，到「連線與排行」→「雙人私房」。一個人開房拿 6 碼，另一個人輸入，兩邊核對號碼後按確認。',...(port!==8000?['  8000 已經有人在用，這次改用 '+port+'，看到的是另一份進度。']:['  這裡和單機版用同一個網址，進度會接續。先關掉單機版的視窗。']),...(lan.length?['  Windows 第一次會問要不要讓 Node.js 通過防火牆，勾「私人網路」朋友才連得到；只在這台玩可以按取消。']:[]),'  要結束請按 Ctrl+C。',''].join('\n'));
 if(!quiet){const[c,a]=process.platform==='win32'?['cmd',['/c','start','',mine]]:process.platform==='darwin'?['open',[mine]]:['xdg-open',[mine]];try{spawn(c,a,{stdio:'ignore',detached:true}).on('error',()=>{}).unref()}catch{}}});
let ending=false;const end=()=>{if(ending)return;ending=true;try{game.send('stop')}catch{}setTimeout(()=>process.exit(0),3000).unref()};for(const s of['SIGINT','SIGTERM','SIGHUP','SIGBREAK'])try{process.on(s,end)}catch{}process.on('message',m=>{if(m==='stop')end()});
