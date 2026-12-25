// @ts-nocheck
import {cfg} from './settings';
export function bindFx($,getAudio){
 let ac=null,out=null,clapBuf=null,noiseBuf=null;
 const ready=()=>{const a=getAudio();if(!a||!cfg.fan)return false;[ac,out]=a;
  if(!noiseBuf){const r=ac.sampleRate;noiseBuf=ac.createBuffer(1,r*3,r);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   clapBuf=ac.createBuffer(1,r*.09,r);const c=clapBuf.getChannelData(0);for(let i=0;i<c.length;i++){const t=i/r;c[i]=(Math.random()*2-1)*(t<.012?Math.exp(-((t%.004)*900)):Math.exp(-(t-.012)*75))}}return true};
 const env=(t,a,peak,dur,dest)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(dest||out);return g};
 const osc=(type,f,t,dur,dest,detune=0)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=detune;o.connect(dest);o.start(t);o.stop(t+dur);return o};
 const filt=(type,f,q,dest)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(dest);return b};
 const noiseAt=(t,dur,dest)=>{const s=ac.createBufferSource();s.buffer=noiseBuf;s.connect(dest);s.start(t,Math.random(),dur);return s};
 // 金管: ずらした波形3本と、開いていくフィルター
 const brass=(f,d,dur,vol)=>{const t=ac.currentTime+d,l=filt('lowpass',600,1,env(t,.04,vol,dur));l.frequency.setValueAtTime(500,t);l.frequency.linearRampToValueAtTime(f*7,t+.09);l.frequency.exponentialRampToValueAtTime(f*2,t+dur);[-9,0,9].forEach(c=>osc('sawtooth',f,t,dur,l,c))};
 // ベル: 周波数変調
 const bell=(f,d,vol,dur=1.4)=>{const t=ac.currentTime+d,c=osc('sine',f,t,dur,env(t,.005,vol,dur)),mg=ac.createGain();mg.gain.setValueAtTime(f*2,t);mg.gain.exponentialRampToValueAtTime(1,t+dur*.6);mg.connect(c.frequency);osc('sine',f*3.5,t,dur,mg)};
 // 拍手: 1人ずつ左右に散らす
 const applause=(sec,count,d=.1)=>{for(let i=0;i<count;i++){const u=Math.pow(Math.random(),1.4),t=ac.currentTime+d+u*sec,s=ac.createBufferSource(),p=ac.createStereoPanner(),g=ac.createGain();s.buffer=clapBuf;s.playbackRate.value=.75+Math.random()*.6;p.pan.value=Math.random()*1.6-.8;g.gain.value=(.05+Math.random()*.2)*(1-u*.7);s.connect(filt('bandpass',900+Math.random()*1600,.9,g));g.connect(p);p.connect(out);s.start(t)}};
 // 歓声・どよめき: 声の帯域に絞ったノイズ
 const crowd=(d,dur,vol,from,to)=>{const t=ac.currentTime+d,g=env(t,dur*.3,vol,dur);[1,1.7,2.9].forEach((m,i)=>{const b=filt('bandpass',from*m,5,g);b.frequency.setValueAtTime(from*m,t);b.frequency.linearRampToValueAtTime(to*m,t+dur);noiseAt(t,dur,b)})};
 const sweep=(d,dur,from,to,vol)=>{const t=ac.currentTime+d,b=filt('bandpass',from,2,env(t,dur*.7,vol,dur));b.frequency.setValueAtTime(from,t);b.frequency.exponentialRampToValueAtTime(to,t+dur);noiseAt(t,dur,b)};
 const boom=d=>{const t=ac.currentTime+d,o=osc('sine',110,t,.7,env(t,.008,.8,.7));o.frequency.exponentialRampToValueAtTime(38,t+.5)};
 const SOUND={
  strike(){sweep(0,.35,300,6000,.5);boom(.3);[523,659,784].forEach((f,i)=>brass(f,.3+i*.09,.25,.12));[523,659,784,1047].forEach(f=>brass(f,.6,1.5,.09));[2093,2637,3136,4186].forEach((f,i)=>bell(f,.65+i*.08,.07));crowd(.35,2.2,.5,520,780);applause(2.8,420,.4)},
  spare(){sweep(0,.25,500,4000,.3);[784,988,1175,1568].forEach((f,i)=>bell(f,.2+i*.1,.16));[392,494,587].forEach(f=>brass(f,.55,.9,.07));applause(1.8,220,.4)},
  clear(){[523,659,784].forEach(f=>brass(f,0,.25,.1));[698,880,1047].forEach(f=>brass(f,.25,.25,.1));[784,988,1175].forEach(f=>brass(f,.5,1.1,.1));bell(2349,.55,.09);applause(1.5,160,.4)},
  miss(){crowd(0,1.3,.45,520,300);[311,294,233].forEach((f,i)=>brass(f,i*.28,i===2?.9:.3,.07))}};
 // 光の演出
 const cv=document.createElement('canvas');cv.id='fxc';document.body.appendChild(cv);const g=cv.getContext('2d');let run=0;
 function burst(power){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const id=++run,W=cv.width=innerWidth,H=cv.height=innerHeight,cx=W/2,cy=H*.45,t0=performance.now();
  const parts=Array.from({length:Math.round(240*power)},()=>{const a=Math.random()*Math.PI*2,v=(.15+Math.random()*.75)*W;return{a,v,s:.8+Math.random()*2.4,c:Math.random()<.6?'255,208,110':'255,255,255',l:1.1+Math.random()*1.3,tw:Math.random()*9}});
  const at=(p,t)=>{const k=(1-Math.exp(-2.4*t))/2.4;return[cx+Math.cos(p.a)*p.v*k,cy+Math.sin(p.a)*p.v*k*.75+H*.16*t*t]};
  const step=now=>{if(id!==run)return;const t=(now-t0)/1000;g.clearRect(0,0,W,H);if(t>2.6)return;g.globalCompositeOperation='lighter';
   const fade=Math.max(0,1-t/1.6);g.save();g.translate(cx,cy);g.rotate(t*.35);for(let i=0;i<18;i++){g.rotate(Math.PI/9);const gr=g.createLinearGradient(0,0,W*.7,0);gr.addColorStop(0,`rgba(255,220,150,${.22*fade*power})`);gr.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,0);g.lineTo(W*.7,-W*.03);g.lineTo(W*.7,W*.03);g.fill()}g.restore();
   if(t<.7){g.strokeStyle=`rgba(255,255,255,${1-t/.7})`;g.lineWidth=10*(1-t/.7)+1;g.beginPath();g.arc(cx,cy,30+t*W*.9,0,7);g.stroke()}
   for(const p of parts){if(t>p.l)continue;const a=(1-t/p.l)*(.7+.3*Math.sin(t*22+p.tw)),[x,y]=at(p,t),[px,py]=at(p,Math.max(0,t-.06));g.strokeStyle=`rgba(${p.c},${a})`;g.lineWidth=p.s;g.lineCap='round';g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke()}
   requestAnimationFrame(step)};requestAnimationFrame(step)}
 new MutationObserver(()=>{const t=$('banner').textContent,b=$('banner');b.dataset.kind=t==='MISS'||t==='ガター…'?'low':'high';
  if(t==='STRIKE!'){burst(1);if(ready())SOUND.strike();const m=[...document.querySelectorAll('#sb tr.now i')].map(e=>e.getAttribute('data-m')).filter(Boolean);let n=0;while(m[m.length-1-n]==='X')n++;if(n>1)setTimeout(()=>{b.textContent=n===2?'ダブル！':n===3?'ターキー！':n+'連続！'},1200)}
  else if(t==='SPARE!'){burst(.5);if(ready())SOUND.spare()}else if(t==='CLEAR!'){burst(.7);if(ready())SOUND.clear()}else if(t==='MISS'){if(ready())SOUND.miss()}}).observe($('banner'),{childList:true});
 document.addEventListener('bowl',ev=>{if(ev.detail!=='gutter')return;$('banner').textContent='ガター…';$('banner').hidden=false;setTimeout(()=>{$('banner').hidden=true},1600);setTimeout(()=>{if(ready())SOUND.miss()},500)});
}
