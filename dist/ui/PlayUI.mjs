const $=id=>document.getElementById(id);
// The strip shown while doing something in a county: a moving marker, a filling bar, dice, or a countdown.
export class PlayUI{
 constructor(game,actions){this.game=game;this.key='';$('playGo').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();actions.play()});$('playStop').onclick=()=>{game.street.counties.leave();actions.events()}}
 update(){const C=this.game.street?.counties,n=C?.now,box=$('play');const on=!!n&&!this.game.dead;box.classList.toggle('hidden',!on);if(!on){this.key='';return}const d=n.d,key=d.id;if(key!==this.key){this.key=key;$('playTitle').textContent=d.title;$('playText').textContent=d.text;box.dataset.kind=n.kind==='lantern'?'timing':n.kind;$('playGo').textContent=d.verb||'';$('playGo').hidden=!d.verb;$('playDice').innerHTML='<i></i>'.repeat(6)}
  if(box.dataset.kind==='timing'){$('playZone').style.left=(n.zone-n.wide/2)*100+'%';$('playZone').style.width=n.wide*100+'%';$('playMark').style.left=C.bar*100+'%';box.dataset.hit=n.hold>0?n.ok?n.perfect?'perfect':'yes':'no':''}
  if(n.kind==='mash'||n.kind==='balloon'){$('playFill').style.width=Math.round(n.k*100)+'%'}
  if(n.kind==='dice'){const faces=[...$('playDice').children];faces.forEach((f,i)=>{const v=n.roll>0?1+Math.floor((n.t*13+i*7)%6):n.dice?.[i]||0;if(f.dataset.v!==String(v))f.dataset.v=v})}
  const s=n.points?n.i+' / '+n.points.length:n.things?n.score+' / '+n.things.length:n.kind==='dice'?n.result?.name||'':d.rounds?Math.min(n.round,d.rounds)+' / '+d.rounds:n.kind==='dodge'?'中了 '+n.miss+' 發':n.kind==='balloon'?Math.round(this.game.player.height||0)+' m':'';const time=n.time!==null&&['race','swim','collect','mash','dodge'].includes(n.kind)?'　'+Math.ceil(n.time)+' 秒':'';$('playScore').textContent=s+time}
}
