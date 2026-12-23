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
function browser(){if(installed)return;let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;offer('安裝成 App',async()=>{const p=ask;ask=null;offer('',null);await p.prompt()})});addEventListener('appinstalled',()=>{offer('',null);say('')});
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)&&!framed)say('想要全螢幕：按瀏覽器的「分享」，再選「加入主畫面」。')}
if(button){browser();if(window.claude?.use)hosted().catch(()=>{});
 // Offline copy. Only on the player's own site; Claude's pages do not allow it and do not need it.
 if('serviceWorker'in navigator&&!framed&&!window.claude&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){const had=!!navigator.serviceWorker.controller;let fresh=false;
  // A new version is fetched in the background. On the title screen it takes over at once; during play it waits for the next start.
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||fresh)return;fresh=true;if(!document.body.classList.contains('playing'))location.reload();else say('新版已經下載好，下次打開就是新版。')});
  navigator.serviceWorker.register('sw.js').then(r=>{const look=()=>r.update().catch(()=>{});setInterval(look,36e5);document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()})}).catch(()=>{})}}
