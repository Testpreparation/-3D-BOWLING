import {cfg} from './settings';
import {score} from '../bowling/ScoreCalculator';
export function bindScreens($:(id:string)=>any,newGame:(names:string[],teams?:string[])=>void){
 let playing=false;
 const show=(id:string|null)=>{for(const s of ['title','menu','help','naming','stats2','settings','drawer','result','smode','mmode','lobby','room','online','wait'])$(s).hidden=s!==id;const home=!!id&&id!=='drawer';document.body.classList.toggle('home',home);document.querySelector<HTMLElement>(`[data-v=${home?'home':'aim'}]`).click()};
 const menu=()=>{const who=$('nick').value.trim()||'PLAYER';$('pname').textContent=who;$('ava').textContent=[...who][0];$('resume').hidden=!playing;show('menu')};
 let names=['PLAYER 1'],teams:string[]=[];
 const start=()=>{setTimeout(()=>document.dispatchEvent(new Event('gamestart')),0);$('loadtip').textContent='ピンをセットしています';$('load').classList.remove('done');setTimeout(()=>$('load').classList.add('done'),900);playing=true;show(null);newGame(names,teams)};
 const fields=()=>{$('names').innerHTML=Array.from({length:+$('count').value},(_,i)=>`<span><input maxlength="10" aria-label="名前${i+1}" value="${i===0&&$('nick').value.trim().replace(/[&<>"]/g,'')||'PLAYER '+(i+1)}"></span>`).join('')};
 $('count').onchange=fields;fields();$('multi').onclick=()=>show($('online')?'online':'room');
 $('onlocal').onclick=()=>show('room');
 // ルーム作成後の待機画面: 個人戦／チーム戦と振り分け
 let base:string[]=[],tm:string[]=[],mode=false;
 let rule=false;
 const lobbyDraw=()=>{$('rstd').setAttribute('aria-pressed',String(!rule));$('rwall').setAttribute('aria-pressed',String(rule));$('solo').setAttribute('aria-pressed',String(!mode));$('team').setAttribute('aria-pressed',String(mode));$('lmsg').textContent=mode?'名前の右のボタンでチームを切り替えます':'';
  $('lmembers').innerHTML=base.map((n,i)=>`<li><span>${n.replace(/[&<>"]/g,'')}</span>${mode?`<button data-i="${i}" class="t${tm[i]}">${tm[i]}チーム</button>`:''}</li>`).join('')};
 $('create').onclick=()=>{base=[...document.querySelectorAll('#names input')].map((e:any,i:number)=>e.value.trim()||'PLAYER '+(i+1));tm=base.map((_,i)=>i%2?'B':'A');lobbyDraw();show('lobby')};
 $('rstd').onclick=()=>{rule=false;lobbyDraw()};$('rwall').onclick=()=>{rule=true;lobbyDraw()};
 $('solo').onclick=()=>{mode=false;lobbyDraw()};$('team').onclick=()=>{mode=true;lobbyDraw()};
 $('lmembers').onclick=(e:any)=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;tm[i]=tm[i]==='A'?'B':'A';lobbyDraw()};
 $('lback').onclick=()=>show('room');
 $('lstart').onclick=()=>{const list=base.map((n,i)=>({n,m:mode?tm[i]:''}));let order=list;
  if(mode){const a=list.filter(p=>p.m==='A'),b=list.filter(p=>p.m==='B');if(!a.length||!b.length){$('lmsg').textContent='両チームに1人以上必要です';return}order=[] as typeof list;while(a.length||b.length){if(a.length)order.push(a.shift());if(b.length)order.push(b.shift())}}
  names=order.map(p=>p.n);teams=order.map(p=>p.m);start();if(rule)document.dispatchEvent(new Event('wallstart'))};
 const nick=$('nick');try{nick.value=localStorage.getItem('bowl-nick')||''}catch(e){}
 show('title');// ニックネームは初回だけ入力する(変更は設定から)
 $('enter').onclick=()=>{if($('nick').value.trim())$('nameok').click();else show('naming')};setTimeout(()=>$('load').classList.add('done'),700);
 $('nameok').onclick=()=>{const v=nick.value.trim();if(!v){nick.focus();return}
  if(matchMedia('(pointer:coarse)').matches&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>(screen.orientation as any)?.lock?.('landscape')).catch(()=>{});try{localStorage.setItem('bowl-nick',v)}catch(e){}names=[v];fields();if($('myname'))$('myname').value=v;menu()};$('enter').disabled=false;$('enter').textContent='タップしてスタート';
 $('start').onclick=()=>{teams=[];names=[nick.value.trim()||'PLAYER 1','CPU '+($('smode').dataset.cpu||'普通')];start()};$('again').onclick=start;
 $('resume').onclick=()=>show(null);
 $('howto').onclick=()=>show('help');
 $('gosolo').onclick=()=>show('smode');$('sback').onclick=$('mback').onclick=menu;
 $('helpback').onclick=$('tomenu').onclick=$('roomback').onclick=$('menubtn').onclick=menu;
 $('sb').onclick=()=>$('sb').classList.toggle('open');
 new MutationObserver(()=>$('sb').classList.toggle('open',$('go').textContent.startsWith('次は'))).observe($('go'),{childList:true});
 // 次の投球・交代は自動で進む
 let auto:any=0;
 new MutationObserver(()=>{clearTimeout(auto);const next=():any=>{if(!$('go').textContent.startsWith('次'))return;
   if(!$('drawer').hidden||document.body.classList.contains('home')||document.body.classList.contains('returning')||document.body.classList.contains('replaying'))auto=setTimeout(next,500);else $('go').click()};
  auto=setTimeout(next,$('go').textContent.startsWith('次は')?Math.max(3000,3000*cfg.wait):Math.max(3000,3000*cfg.wait))}).observe($('go'),{childList:true});
 const net=()=>document.body.classList.contains('netplay');
 $('menubtn').onclick=()=>show('drawer');$('back2game').onclick=()=>show(null);$('dmenu').onclick=menu;
 $('quit').onclick=()=>{if(net())return location.reload();playing=false;menu()};
 // 点数が増えた時だけ、スコア表を中央に1秒表示
 let seen='',popT:any=0;
 new MutationObserver(()=>{const m=[...document.querySelectorAll('#sb i')].map(e=>e.getAttribute('data-m')).join('');
  if(m.length>seen.length){$('sb').classList.add('pop');clearTimeout(popT);popT=setTimeout(()=>$('sb').classList.remove('pop'),3000)}seen=m}).observe($('sb'),{childList:true});
 $('multi').onclick=()=>show('mmode');$('mlocal').onclick=()=>show('room');$('roomback').onclick=()=>show('mmode');
 if($('online'))$('monline').onclick=()=>show('online');
 // 画面表示中はキーボードでの投球を止める
 addEventListener('keydown',e=>{if(['title','menu','help','naming','stats2','settings','drawer','result','smode','mmode','lobby','room','online','wait'].some(s=>!$(s).hidden))e.stopImmediatePropagation()},true);
 new MutationObserver(()=>{if($('go').textContent!=='新しいゲーム')return;playing=false;
  setTimeout(()=>{const rank=JSON.parse($('sb').dataset.rank);$('final').textContent=rank[0].t;
   $('stats').textContent=rank.map((p:any,i:number)=>`${i+1}位　${p.n}　${p.t}点`).join('\n');$('rtable').innerHTML=$('sb').innerHTML;const sums=['A','B'].filter(t=>rank.some((p:any)=>p.m===t)).map(t=>`${t}チーム ${rank.filter((p:any)=>p.m===t).reduce((n:number,p:any)=>n+p.t,0)}点`);if(sums.length)$('stats').textContent=sums.join('　')+'\n'+$('stats').textContent;show('result')},3000)}).observe($('go'),{childList:true});
}
export function sheet(players:any[],cur:number){
 const tri=(m:string)=>m==='X'?'▶\uFE0E◀\uFE0E':m==='/'?'◢\uFE0E':m;
 const head='<tr><th>名前</th>'+Array.from({length:10},(_,i)=>`<th>${i+1}</th>`).join('')+'<th>合計</th></tr>';
 return '<table class="sheet">'+head+players.map((p,n)=>{const s=score(p.rolls,p.flags),name=p.name.replace(/[&<>]/g,'');
  return `<tr class="${n===cur?'now':''}"><th>${p.team?`<em class="${p.team}">${p.team}</em>`:''}${name}</th>`+Array.from({length:10},(_,i)=>{const f=s.frames[i];
   return `<td class="${n===cur&&i===s.frame&&!s.done?'here':''}"><p>${Array.from({length:i<9?2:3},(_,k)=>{const x=i<9&&f&&f.marks[0]==='X';return `<i class="${f&&f.split===k?'sp':''}" data-m="${x?(k?'X':''):f&&f.marks[k]||''}">${tri(x?(k?'X':''):f&&f.marks[k]||'')}</i>`}).join('')}</p><b>${f&&f.total!==null?f.total:''}</b></td>`}).join('')+`<td><b>${s.total}</b></td></tr>`}).join('')+['A','B'].filter(t=>players.some(p=>p.team===t)).map(t=>`<tr class="team"><th><em class="${t}">${t}</em>チーム</th><td colspan="10"></td><td><b>${players.filter(p=>p.team===t).reduce((n,p)=>n+score(p.rolls,p.flags).total,0)}</b></td></tr>`).join('')+'</table>'}
