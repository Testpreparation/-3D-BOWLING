// @ts-nocheck
export function bindExtras($,o){
 const load=()=>{try{return JSON.parse(localStorage.getItem('sx-records'))||[]}catch(e){return[]}};
 const isCpu=n=>n.startsWith('CPU '),go=()=>$('go').textContent,cls=document.body.classList;
 const make=(tag,id,html,parent=document.body)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;parent.appendChild(e);return e};
 // ---- 成績と実績 ----
 const GOALS=[['初ストライク','ストライクを出す（赤いボール解放）',r=>r.some(g=>g.x>0),1],['初スペア','スペアを取る',r=>r.some(g=>g.sp>0)],['100点','1試合で100点以上（緑のボール解放）',r=>r.some(g=>g.s>=100),2],['150点','1試合で150点以上（黒のボール解放）',r=>r.some(g=>g.s>=150),3],['ターキー','3連続ストライク（紫のボール解放）',r=>r.some(g=>g.run>=3),4],['200点','1試合で200点以上',r=>r.some(g=>g.s>=200)],['常連','10試合遊ぶ',r=>r.length>=10],['王者','CPU「強い」に勝つ',r=>r.some(g=>g.win&&g.cpu==='強い')]];
 const unlocked=()=>{const r=load();return[0,...GOALS.filter(g=>g[3]&&g[2](r)).map(g=>g[3])]};
 const lock=()=>{const u=unlocked(),sel=$('set-color');[...sel.options].forEach(p=>{p.disabled=!u.includes(+p.value);p.textContent=p.textContent.replace('🔒 ','');if(p.disabled)p.textContent='🔒 '+p.textContent});if(!u.includes(+sel.value)){sel.value=0;sel.dispatchEvent(new Event('input'))}};
 const record=()=>{const rank=JSON.parse($('sb').dataset.rank||'[]'),me=rank.find(p=>!isCpu(p.n)),cpu=rank.find(p=>isCpu(p.n)),row=[...document.querySelectorAll('#sb tr')].find(t=>t.querySelector('td')&&!isCpu(t.querySelector('th').textContent));
  if(!me||!row||rank.filter(p=>!isCpu(p.n)).length!==1)return;const m=[...row.querySelectorAll('i')].map(i=>i.getAttribute('data-m')).filter(Boolean);let run=0,best=0;m.forEach(k=>{run=k==='X'?run+1:0;best=Math.max(best,run)});
  const r=load();r.push({t:Date.now(),s:me.t,x:m.filter(k=>k==='X').length,sp:m.filter(k=>k==='/').length,run:best,cpu:cpu?cpu.n.slice(4):'',win:!!cpu&&me.t>cpu.t});try{localStorage.setItem('sx-records',JSON.stringify(r.slice(-100)))}catch(e){}};
 const page=make('section','stats2','');page.className='scr';page.hidden=true;
 const show=()=>{const r=load(),n=r.length,avg=n?Math.round(r.reduce((a,g)=>a+g.s,0)/n):0,vs=r.filter(g=>g.cpu);
  page.innerHTML=`<h2>成績と実績</h2><div class="nums">${[['試合',n],['平均',avg],['最高',Math.max(0,...r.map(g=>g.s))],['ストライク/試合',n?(r.reduce((a,g)=>a+g.x,0)/n).toFixed(1):0],['CPU勝敗',vs.filter(g=>g.win).length+'-'+vs.filter(g=>!g.win).length]].map(([k,v])=>`<p><b>${v}</b><small>${k}</small></p>`).join('')}</div>
  <ul>${r.slice(-5).reverse().map(g=>`<li>${new Date(g.t).toLocaleDateString('ja-JP')}　${g.s}点${g.cpu?'　CPU '+g.cpu+(g.win?' に勝ち':' に負け・引分'):''}</li>`).join('')||'<li>まだ記録はありません</li>'}</ul>
  <ul>${GOALS.map(g=>`<li class="${g[2](r)?'got':''}"><b>${g[2](r)?'★':'☆'} ${g[0]}</b>　${g[1]}</li>`).join('')}</ul><button class="big" id="stback">戻る</button>`;
  page.hidden=false;$('stback').onclick=()=>page.hidden=true};
 const sbtn=make('button','statsbtn','成績',$('mset').parentNode);$('mset').before(sbtn);sbtn.onclick=show;
 $('mset').addEventListener('click',lock);$('dset').addEventListener('click',lock);lock();
 // ---- CPUの強さ ----
 let level='普通';try{level=localStorage.getItem('sx-cpu')||level}catch(e){}
 const bar=make('div','cpubar','<span>CPUの強さ</span>'+['弱い','普通','強い'].map(l=>`<button data-l="${l}">${l}</button>`).join(''),$('smode'));
 const pick=l=>{level=l;$('smode').dataset.cpu=l;try{localStorage.setItem('sx-cpu',l)}catch(e){}bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.l===l)))};
 bar.onclick=e=>{if(e.target.dataset.l)pick(e.target.dataset.l)};pick(level);
 // ---- CPUの投球 ----
 let timer=0;const turn=()=>{const th=document.querySelector('#sb tr.now th');return th&&isCpu(th.textContent)?th.textContent:''};
 const think=()=>{clearTimeout(timer);const name=go()==='投げる'&&!$('go').disabled&&$('wstat').hidden?turn():'';cls.toggle('cpu',!!name);if(!name)return;
  timer=setTimeout(function act(){if(go()!=='投げる'||turn()!==name)return;if(cls.contains('home')||cls.contains('tut')||!$('drawer').hidden){timer=setTimeout(act,500);return}
   const e={'弱い':[.2,1.5,.5],'普通':[.09,.7,.2],'強い':[.025,.2,.05]}[name.slice(4)],g=()=>Math.random()+Math.random()-1,up=o.pinMeshes.filter(p=>p.visible);
   let x=.05,a=-.3;if(up.length&&up.length<10){x=0;a=Math.atan2(up.reduce((s,p)=>s+p.position.x,0)/up.length,18.6)*180/Math.PI}
   $('x').value=x+g()*e[0];$('a').value=a+g()*e[1];$('r').value=g()*e[2];$('s').value=7.4+g()*e[2]*2;$('go').click()},1400)};
 addEventListener('keydown',e=>{if(cls.contains('cpu')&&e.code!=='Escape')e.stopImmediatePropagation()},true);
 // ---- リプレイ ----
 let frames=[],playing=0;const rbtn=make('button','replay','▶ リプレイ');rbtn.hidden=true;
 const snap=()=>[o.ball,...o.pinMeshes].map(m=>[...m.position.toArray(),...m.quaternion.toArray(),m.visible]);
 const put=f=>[o.ball,...o.pinMeshes].forEach((m,i)=>{m.position.fromArray(f[i]);m.quaternion.fromArray(f[i],3);m.visible=f[i][7]});
 const rec=()=>{if(go()==='投球中'){if(frames.length<900)frames.push(snap());requestAnimationFrame(rec)}};
 const view=n=>document.querySelector(`[data-v=${n}]`).click();
 const stop=()=>{if(!playing)return;cancelAnimationFrame(playing);playing=0;cls.remove('replaying');view('aim')};
 rbtn.onclick=()=>{const end=snap(),t0=performance.now(),dur=frames.length*1000/60;rbtn.hidden=true;cls.add('replaying');o.V.side=[[1.7,1.1,-14.6],[0,.15,-18.6],40];
  const step=now=>{const i=Math.max(0,Math.floor((now-t0)/(dur*1.6)*frames.length));if(i>=frames.length){put(end);stop();return}put(frames[i]);view('side');playing=requestAnimationFrame(step)};playing=requestAnimationFrame(step)};
 new MutationObserver(()=>{const t=go();
  if(t==='投球中'){stop();frames=[];rec()}
  rbtn.hidden=!(t.startsWith('次')&&frames.length&&!cls.contains('netplay'));
  if(t==='新しいゲーム')setTimeout(()=>{record();lock()},0);
  think()}).observe($('go'),{childList:true,attributes:true,attributeFilter:['disabled']});
}
