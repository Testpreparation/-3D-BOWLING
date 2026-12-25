import {bindBgm} from './bgm';
import {bindFx} from './fx';
import {setFarHit} from '../three/Scene';
import {cfg} from './settings';
export function bindApp($:(id:string)=>any){
 let ac:any=null,roll:any=null,hit=false,marks=0,strikes=0,last=0,crash:any=null,vol:any=null,on=true,best=0;
 try{on=localStorage.getItem('bowl-sound')!=='0';best=+localStorage.getItem('bowl-best')||0}catch(e){}
 const save=(k:string,v:any)=>{try{localStorage.setItem(k,v)}catch(e){}};
 const label=()=>{$('snd').textContent='サウンド: '+(on?'オン':'オフ');$('best').textContent='ベストスコア '+best};
 const audio=()=>{if(!ac){const A=window.AudioContext||(window as any).webkitAudioContext;if(A)ac=new A()}if(ac){ac.resume();if(!out)bus()};return on&&ac};
 const noise=(dur:number,freq:number,vol:number,delay=0,loop=false)=>{const n=ac.sampleRate,b=ac.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+delay;s.buffer=b;s.loop=loop;f.type=loop?'lowpass':'bandpass';f.frequency.value=freq;
  g.gain.setValueAtTime(vol,t);if(!loop)g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(out);s.start(t);if(!loop)s.stop(t+dur);return s};
 // client/public/audio/ に録音ファイルがあれば使い、なければ合成音
 const buf:any={};let loaded=false;
 const load=()=>{if(loaded||!ac)return;loaded=true;for(const n of['roll','pins','strike','spare'])fetch(`audio/${n}.mp3`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>ac.decodeAudioData(b)).then(d=>{buf[n]=d}).catch(()=>{})};
 const play=(n:string,loop=false)=>{if(!buf[n])return null;const src=ac.createBufferSource();src.buffer=buf[n];src.loop=loop;src.connect(out);src.start();return src};
 // 出力: 音割れを防ぐコンプレッサーと、会場の残響
 let out:any=null;
 const bus=()=>{const rate=ac.sampleRate,comp=ac.createDynamicsCompressor(),rev=ac.createConvolver(),wet=ac.createGain(),ir=ac.createBuffer(2,rate*1.2,rate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  out=ac.createGain();out.gain.value=cfg.vol/100;cfg.setVol=()=>{out.gain.value=cfg.vol/100};rev.buffer=ir;wet.gain.value=.18;out.connect(comp);out.connect(rev);rev.connect(wet);wet.connect(comp);comp.connect(ac.destination)};
 const voice=(freq:number,delay:number,vol:number,dur:number)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;o.frequency.value=freq;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur)};
 // 木のピン: 倍音ではない複数の共鳴で「コーン」
 const knock=(delay:number)=>{const f=520+Math.random()*140;[[1,.45,.18],[2.32,.3,.11],[4.1,.16,.06]].forEach(([m,v,d])=>voice(f*m,delay,v,d));noise(.025,3200,.5,delay)};
 // レーンを転がる低い轟き
 const rumble=()=>{const rate=ac.sampleRate,b=ac.createBuffer(1,rate*2,rate),d=b.getChannelData(0);let last=0;
  for(let i=0;i<d.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.5*(.8+.2*Math.sin(i/rate*Math.PI*14))}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=420;g.gain.setValueAtTime(.001,ac.currentTime);g.gain.exponentialRampToValueAtTime(.9,ac.currentTime+.15);s.connect(f);f.connect(g);g.connect(out);s.start();return s};
 // ボタンの操作音
 addEventListener('click',e=>{if((e.target as any).closest?.('button')&&cfg.ui&&audio())voice(880,0,.12,.08)});
 // 環境音: 場内のざわめきと、離れたレーンのピンの音
 let hum:any=null;
 setInterval(()=>{const live=ac&&on&&cfg.amb&&!document.hidden;
  if(!live){if(hum){hum.stop();hum=null}return}
  if(!hum){const rate=ac.sampleRate,b=ac.createBuffer(1,rate*4,rate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.5}
   hum=ac.createBufferSource();const f=ac.createBiquadFilter(),g=ac.createGain();hum.buffer=b;hum.loop=true;f.type='lowpass';f.frequency.value=520;g.gain.value=.035;hum.connect(f);f.connect(g);g.connect(out);hum.start()}
 },1000);
 const far=()=>{if(!(ac&&on&&cfg.amb&&buf.pins&&!document.hidden))return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf.pins;s.playbackRate.value=.85+Math.random()*.3;f.type='lowpass';f.frequency.value=900+Math.random()*900;g.gain.value=.028+Math.random()*.035;s.connect(f);f.connect(g);g.connect(out);s.start()};
 setFarHit(far);
 // 着地の「ドン」と、ガターに落ちた時の「ガコン」
 document.addEventListener('bowl',(e:any)=>{if(!audio())return;
  if(e.detail==='land'){voice(72,0,.8,.22);voice(128,0,.4,.12);noise(.07,420,.9)}
  else{voice(165,0,.6,.3);voice(247,.015,.3,.22);noise(.09,850,1);noise(.07,620,.7,.13);noise(.06,540,.45,.25);noise(.05,480,.25,.36)}});
 bindFx($,()=>audio()&&[ac,out]);
 bindBgm(()=>ac&&on&&out&&[ac,out]);
 const quiet=()=>{if(roll){roll.stop();roll=null}};
 addEventListener('pointerdown',()=>{audio();load()});addEventListener('keydown',audio);
 $('snd').onclick=()=>{on=!on;save('bowl-sound',on?'1':'0');if(!on)quiet();label()};
 const de=document.documentElement;$('full').hidden=!de.requestFullscreen;
 $('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else de.requestFullscreen().then(()=>(screen.orientation as any)?.lock?.('landscape')).catch(()=>{})};
 new MutationObserver(()=>{
  if($('go').textContent==='投球中'){hit=false;if(cfg.roll&&audio())roll=play('roll',true)||rumble();return}
  quiet();const all=[...document.querySelectorAll('#sb i')].map(e=>(e as HTMLElement).dataset.m),x=all.filter(m=>m==='X').length,n=x+all.filter(m=>m==='/').length;
  if(n>marks){const k=x>strikes;$('banner').textContent=k?'STRIKE!':'SPARE!';$('banner').hidden=!cfg.banner;setTimeout(()=>{$('banner').hidden=true},3000);
   if(cfg.fan&&audio()&&!play(k?'strike':'spare'))void 0}
  marks=n;strikes=x;
  if($('go').textContent==='新しいゲーム'){const t=JSON.parse($('sb').dataset.rank).find((p:any)=>!p.n.startsWith('CPU ')).t;if(t>best&&!cfg.bumper){best=t;save('bowl-best',t)}label()}
 }).observe($('go'),{childList:true});
 label();cfg.resetBest=()=>{best=0;save('bowl-best',0);label()};
 // n: いま動いているピンの本数。1〜4本は「コン」と1本ずつ、5本以上は録音の衝突音
 return(n:number)=>{if(!hit){hit=true;last=0;crash=null}if(n<=last)return;
  if(!last){quiet();if(cfg.vib&&navigator.vibrate)navigator.vibrate(30)}
  const added=n-last;last=n;if(!audio())return;
  if(n>=5&&buf.pins){if(!crash){crash=ac.createBufferSource();crash.buffer=buf.pins;vol=ac.createGain();crash.connect(vol);vol.connect(out);crash.start();if(cfg.vib&&navigator.vibrate)navigator.vibrate(80)}vol.gain.value=Math.min(1,n/10)}
  else for(let i=0;i<added;i++)knock(i*.05)};
}
