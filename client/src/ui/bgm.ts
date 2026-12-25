// @ts-nocheck
import {cfg} from './settings';
// BGM: ゆったりしたラウンジ風のオリジナル曲(その場で合成)
export function bindBgm(getAudio){
 let bus=null,next=0,step=0,noise=null;
 const hz=n=>440*Math.pow(2,(n-69)/12),beat=60/92,eighth=beat/2;
 const CHORDS=[[48,[64,67,71,74]],[45,[64,67,69,72]],[50,[65,69,72,76]],[43,[65,69,71,76]]],TUNE=[76,0,79,0,0,74,72,0,0,0,69,72,0,0,0,0,77,0,76,0,0,72,69,0,71,0,0,74,0,0,0,0];
 const note=(ac,f,t,dur,vol,type='sine',attack=.02)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(bus);o.start(t);o.stop(t+dur)};
 const brush=(ac,t,dur,vol,freq)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type='highpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(bus);s.start(t);s.stop(t+dur)};
 setInterval(()=>{const a=getAudio();if(!a||!cfg.bgm||document.hidden){if(bus){const b=bus;bus=null;b.gain.setTargetAtTime(0,b.context.currentTime,.15);setTimeout(()=>b.disconnect(),800)}return}
  const[ac,out]=a;if(!bus){bus=ac.createGain();bus.gain.value=0;bus.connect(out);next=ac.currentTime+.1;step=0;noise=ac.createBuffer(1,ac.sampleRate*.2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  // 試合中は音量を下げる
  bus.gain.setTargetAtTime(cfg.bgmv/100*(document.body.classList.contains('home')?.55:.3),ac.currentTime,.4);
  if(next<ac.currentTime)next=ac.currentTime+.05;
  while(next<ac.currentTime+.35){const bar=Math.floor(step/8),i=step%8,[root,chord]=CHORDS[bar%4],t=next+(i%2?eighth*.16:0);
   if(i===0||i===3)chord.forEach((n,k)=>{note(ac,hz(n),t+k*.012,i?.9:1.6,.07);note(ac,hz(n+12),t+k*.012,.35,.012)});
   if(i%2===0)note(ac,hz([root,root+7,root+12,root+7][i/2]-12),t,beat*.9,.22,'triangle');
   if(i===0||i===4)note(ac,55,t,.18,.25,'sine',.005);if(i===2||i===6)brush(ac,t,.14,.06,1800);brush(ac,t,.04,i%2?.018:.03,7000);
   const m=TUNE[step%TUNE.length];if(m&&Math.floor(step/32)%2)note(ac,hz(m),t,.8,.06,'triangle');
   next+=eighth;step++}},100);
}
