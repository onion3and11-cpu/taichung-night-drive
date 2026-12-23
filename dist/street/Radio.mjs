// Three original stations, composed as note patterns and synthesised live. No recordings are used.
const hz=n=>440*Math.pow(2,(n-69)/12);
export const STATIONS=[
 {id:'off',name:'電台關閉',by:''},
 {id:'arcade',name:'騎樓 FM',by:'小蔓主持 · 深夜慢拍',bpm:76,swing:.14,chords:[[50,57,60,64],[55,59,62,65],[48,55,59,64],[45,52,57,60]],scale:[62,65,67,69,72,74],kick:[1,0,0,0,0,0,.6,0,0,0,1,0,0,0,0,0],snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],hat:.5,lead:.24,pad:1},
 {id:'signal',name:'末班車電波',by:'合成器夜行曲',bpm:104,swing:0,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,59]],scale:[69,72,74,76,79,81],kick:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],hat:.35,lead:.5,arp:1,bass8:1},
 {id:'market',name:'夜市電子台',by:'越晚越熱',bpm:128,swing:0,chords:[[40,47,52,55],[43,50,55,59],[38,45,50,54],[45,52,57,61]],scale:[64,67,69,71,74,76],kick:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,1],hat:.8,lead:.6,bass8:1,off:1}
];
export class Radio{
 constructor(audio){this.audio=audio;this.index=2;this.step=0;this.next=0;this.seed=11;this.playing=false}
 get station(){return STATIONS[this.index]}
 tune(i){this.index=(i+STATIONS.length)%STATIONS.length;this.step=0;this.next=0;this.melody=null;return this.station}
 cycle(){this.index=(this.index+1)%STATIONS.length;this.step=0;this.next=0;this.melody=null;return this.station}
 setup(){const a=this.audio.context;if(!a||this.bus)return;this.bus=a.createGain();this.bus.gain.value=0;this.tone=a.createBiquadFilter();this.tone.type='lowpass';this.tone.frequency.value=3400;this.bus.connect(this.tone).connect(this.audio.master);this.echo=a.createDelay(1);this.echo.delayTime.value=.29;const fb=a.createGain();fb.gain.value=.28;this.send=a.createGain();this.send.gain.value=.3;this.send.connect(this.echo);this.echo.connect(fb).connect(this.echo);this.echo.connect(this.bus)}
 random(){this.seed=(Math.imul(this.seed,1103515245)+12345)>>>0;return(this.seed>>>8)/16777216}
 note(type,f,t,len,level,cut=0,echo=false){const a=this.audio.context,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.012+(len>.8?.25:0));g.gain.exponentialRampToValueAtTime(.0006,t+len);let out=g;if(cut){const l=a.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(Math.max(120,cut*.3),t+len);g.connect(l);out=l}o.connect(g);out.connect(this.bus);if(echo)out.connect(this.send);o.onended=()=>{o.disconnect();g.disconnect();if(out!==g)out.disconnect()};o.start(t);o.stop(t+len+.03)}
 drum(kind,t,level){const a=this.audio.context,g=a.createGain();g.connect(this.bus);if(kind==='kick'){const o=a.createOscillator();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.11);g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.22)}
  else{const n=a.createBufferSource(),f=a.createBiquadFilter(),len=kind==='hat'?.045:.15;n.buffer=this.audio.noise.buffer;f.type='highpass';f.frequency.value=kind==='hat'?7200:1500;g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+len);n.connect(f).connect(g);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect()};n.start(t,this.random()*2,len+.02)}}
 schedule(t){const s=this.station,i=this.step%16,bar=Math.floor(this.step/16),chord=s.chords[bar%4],beat=60/s.bpm/4,build=bar%16>=12;
  if(i===0&&bar%4===0||!this.melody){let at=2;this.melody=Array.from({length:32},(_,k)=>{if(this.random()>s.lead*(k%4===0?1.25:k%2?.35:.8))return null;at=Math.max(0,Math.min(s.scale.length-1,at+Math.floor(this.random()*3)-1));return s.scale[at]})}
  if(s.kick[i]&&!(build&&i>8&&bar%4===3))this.drum('kick',t,.8*s.kick[i]);if(s.snare[i])this.drum('snare',t,.3);if(this.random()<s.hat*(i%2?.7:1))this.drum('hat',t,s.off&&i%4===2?.16:.07);
  if(i===0){for(const n of chord.slice(1))this.note('triangle',hz(n),t,beat*15,s.pad?.085:.05,900);if(s.pad)this.note('sine',hz(chord[3]+12),t,beat*12,.03,0,true)}
  if(s.bass8?i%2===0&&(!s.off||i%4===2):[0,6,10].includes(i))this.note(s.bass8?'sawtooth':'sine',hz(chord[0]-(s.bass8?0:0)),t,beat*(s.bass8?1.7:4),s.bass8?.13:.24,s.bass8?620:0);
  if(s.arp)this.note('square',hz(chord[[0,2,1,3][i%4]]+12+(i>7?12:0)),t,beat*1.3,.028,1900,true);
  const m=this.melody[(bar%2)*16+i];if(m)this.note(s.id==='arcade'?'sine':'sawtooth',hz(m),t,beat*(s.id==='arcade'?5:2.6),s.id==='arcade'?.12:.05,s.id==='arcade'?0:2300,true)}
 update(on){const a=this.audio.context;if(!a)return;this.setup();const active=on&&this.index>0&&this.audio.enabled;this.bus.gain.setTargetAtTime(active?1.5:0,a.currentTime,.12);if(!active){this.next=0;return}if(this.next<a.currentTime)this.next=a.currentTime+.06;const beat=60/this.station.bpm/4;while(this.next<a.currentTime+.22){this.schedule(this.next+(this.step%2?this.station.swing*beat:0));this.step++;this.next+=beat}}
}
