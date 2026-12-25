import {score} from '../bowling/ScoreCalculator';
// hooks: show(状態を反映), roll(投球を再生)
export function bindOnline($:(id:string)=>any,hooks:{show:(s:any,mine:boolean)=>void;roll:(v:number[])=>void}){
 const params=new URLSearchParams(location.search);
 const requested=params.get('server');
 if(requested){
  params.delete('server');
  history.replaceState(null,'',location.pathname+(params.toString()?'?'+params.toString():'')+location.hash);
 }
 // 古いバージョンで保存された接続先は使わず、常に本番サーバーを既定値にする。
 try{localStorage.removeItem('bowling_ws_url')}catch(e){}
 const endpoint=(()=>{
  if(!requested)return 'wss://threed-bowling-online.onrender.com';
  try{
   const u=new URL(requested);
   if(u.protocol==='http:')u.protocol='ws:';
   if(u.protocol==='https:')u.protocol='wss:';
   if(u.protocol!=='ws:'&&u.protocol!=='wss:')return 'wss://threed-bowling-online.onrender.com';
   return u.toString().replace(/\\/+$/,'');
  }catch{return 'wss://threed-bowling-online.onrender.com'}
 })();
 let ws:WebSocket|null=null,you=0,next:any=null;
 const fail=(t:string)=>{$('onmsg').textContent=t;$('online').hidden=false};
 const open=(msg:any)=>{ws?.close();ws=new WebSocket(`${endpoint}/ws`);
  ws.onopen=()=>ws!.send(JSON.stringify(msg));ws.onerror=()=>fail('サーバーに接続できません');
  ws.onmessage=e=>{const m=JSON.parse(e.data);
   if(m.t==='err')return fail(m.text);
   if(m.t==='room'){you=m.you;$('online').hidden=true;$('wait').hidden=false;$('roomcode').textContent=m.code;$('members').innerHTML=m.names.map((x:string,i:number)=>`<button data-i="${i}" ${you?'disabled':''}>${x.replace(/[&<>"]/g,'')}${i===you?'（あなた）':''}　${m.mode?m.teams[i]+'チーム':''}</button>`).join('')+(you||!m.mode?'':'<small>名前を押すとチームを切り替えます</small>');
    $('members').querySelectorAll('button').forEach((b:any)=>{b.onclick=()=>ws?.send(JSON.stringify({t:'team',i:+b.dataset.i}))});$('osolo').disabled=$('oteam').disabled=you!==0;$('osolo').setAttribute('aria-pressed',String(!m.mode));$('oteam').setAttribute('aria-pressed',String(m.mode));$('onstart').hidden=you!==0||m.names.length<2}
   if(m.t==='state'){if(m.you!==undefined)you=m.you;$('wait').hidden=true;$('online').hidden=true;document.body.classList.remove('home');document.querySelector<HTMLElement>('[data-v=aim]')!.click();document.body.classList.add('netplay');$('again').onclick=$('tomenu').onclick=()=>location.reload();apply(m)}
   if(m.t==='shot'){next=m.next;hooks.roll(m.v)}}};
 const apply=(s:any)=>{if(s.over)$('sb').dataset.rank=JSON.stringify(s.names.map((n:string,i:number)=>({n,m:s.teams?.[i]||'',t:score(s.rolls[i],s.flags[i]).total})).sort((a:any,b:any)=>b.t-a.t));hooks.show(s,s.cur===you&&!s.over)};
 const name=()=>$('myname').value.trim()||'PLAYER';
 $('oncreate').onclick=()=>open({t:'create',name:name()});
 $('onjoin').onclick=()=>open({t:'join',name:name(),code:$('code').value.trim()});
 $('osolo').onclick=()=>ws?.send(JSON.stringify({t:'mode',on:false}));$('oteam').onclick=()=>ws?.send(JSON.stringify({t:'mode',on:true}));
 $('onstart').onclick=()=>ws?.send(JSON.stringify({t:'start'}));
 $('waitback').onclick=$('onback').onclick=()=>location.reload();
 return{active:()=>!!ws&&document.body.classList.contains('netplay'),send:(v:number[])=>ws?.send(JSON.stringify({t:'throw',v})),done:()=>apply(next)};
}
