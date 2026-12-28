// Installing the game: a desktop app from Claude, a home-screen app from a browser, and offline play on an ordinary web host.
const $=id=>document.getElementById(id),button=$('installApp'),note=$('installNote');
const offer=(text,run)=>{button.textContent=text;button.hidden=!run;button.onclick=run||null};
const say=text=>{note.textContent=text;note.hidden=!text};
const framed=window.top!==window.self,installed=navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
async function hosted(){const desktop=await window.claude?.use?.('desktop').catch(()=>null);if(!desktop)return false;
 if(desktop.app?.dock){icon().then(data=>desktop.app.dock.setIcon(data)).catch(()=>{})}
 const show=state=>{if(state==='available')offer('安裝成電腦 App',async()=>{const r=await desktop.install.request().catch(()=>'failed');if(r==='installed'){say('正在安裝，完成後會出現在你的應用程式裡。');offer('',null)}else if(r==='failed')say('這次沒有裝成功，可以再按一次。')});
  else if(state==='installed'&&desktop.install.open&&!desktop.app?.dock)offer('開啟電腦 App',()=>desktop.install.open().catch(()=>{}));else offer('',null)};
 show(await desktop.install?.state().catch(()=>'unavailable'));return true}
function icon(){return new Promise((done,fail)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(i,0,0,256,256);done(c.toDataURL('image/png'))};i.onerror=fail;i.src='icons/icon-512.png'})}
// Where the install command is, for browsers that cannot be asked or have not said yet that they can.
export function steps(ua=navigator.userAgent,touch=navigator.maxTouchPoints||0){
 if(/Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(ua))return'這是 App 裡的小瀏覽器，不能安裝。請改用 Chrome 或 Safari 打開這個網址。';
 if(/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&touch>1)return'按瀏覽器的「分享」，再選「加入主畫面」。';
 if(/Android/.test(ua))return'點瀏覽器右上角的 ⋮，選「安裝應用程式」或「加到主畫面」。';
 if(/Firefox\//.test(ua))return'Firefox 不一定能安裝。請用 Chrome 或 Edge 打開這個網址，再按一次。';
 if(/Edg\//.test(ua))return'點右上角的 ⋯，選「應用程式」，再選「將此網站安裝為應用程式」。裝過的話，從開始功能表搜尋「臺中夜行」。';
 if(/Chrome\//.test(ua))return'按網址列右邊的安裝圖示；沒看到的話，點右上角 ⋮，在「儲存並分享」裡選「安裝」。裝過的話，從開始功能表或應用程式清單搜尋「臺中夜行」。';
 if(/Macintosh/.test(ua)&&/Safari\//.test(ua))return'在上方選單選「檔案」，再選「加入 Dock」。';
 return'請用 Chrome 或 Edge 打開這個網址，再按一次。'}
// The button stays on the title screen until the game runs as an app: it asks the browser if it can, and explains where to click if it cannot.
function browser(){if(installed||framed||window.claude?.use)return;const label=/iPhone|iPad|iPod|Android/.test(navigator.userAgent)?'安裝到主畫面':'安裝到桌面';
 const show=()=>offer(label,async()=>{const ask=window.installAsk;if(!ask){say(steps());return}window.installAsk=null;try{await ask.prompt();const r=await ask.userChoice;say(r?.outcome==='accepted'?'正在安裝，完成後會出現在桌面或應用程式清單。':'')}catch{say(steps())}});
 show();addEventListener('installready',()=>say(''));addEventListener('appinstalled',()=>{window.installAsk=null;offer('',null);say('裝好了。之後從桌面或應用程式清單打開。')})}
if(button){browser();if(window.claude?.use)hosted().catch(()=>{});
 // Offline copy. Only on the player's own site; Claude's pages do not allow it and do not need it.
 if('serviceWorker'in navigator&&!framed&&!window.claude&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){const had=!!navigator.serviceWorker.controller;let fresh=false;
  // A new version is asked for on every start, because the browser may put that off for as long as the game keeps talking to it, and fetched in the background. On the title screen it takes over at once; during play it waits for the next start.
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||fresh)return;fresh=true;if(!document.body.classList.contains('playing'))location.reload();else say('新版已經下載好，下次打開就是新版。')});
  navigator.serviceWorker.register('sw.js').then(r=>{const look=()=>r.update().catch(()=>{});if(r.active)look();setInterval(look,36e5);document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()})}).catch(()=>{})}}
