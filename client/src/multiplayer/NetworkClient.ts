import {score} from '../bowling/ScoreCalculator';
// hooks: show(状態を反映), roll(投球を再生)
export function bindOnline($:(id:string)=>any,hooks:{show:(s:any,mine:boolean)=>void;roll:(v:number[])=>void}){
 let ws:WebSocket|null=null,you=0,next:any=null;
 const fail=(t:string)=>{$('onmsg').textContent=t;$('online').hidden=false};
 const open=(msg:any)=>{ws?.close();ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws`);
  ws.onopen=()=>ws!.send(JSON.stringify(msg));ws.onerror=()=>fail('サーバーに接続できません');
  ws.onmessage=e=>{const m=JSON.parse(e.data);
   if(m.t==='err')return fail(m.text);
   if(m.t==='room'){you=m.you;$('online').hidden=true;$('wait').hidden=false;$('roomcode').textContent=m.code;$('members').textContent=m.names.map((x:string,i:number)=>`${i+1}. ${x}${i===you?'（あなた）':''}`).join('\n');$('onstart').hidden=you!==0||m.names.length<2}
   if(m.t==='state'){$('wait').hidden=true;$('online').hidden=true;document.body.classList.remove('home');document.querySelector<HTMLElement>('[data-v=aim]')!.click();document.body.classList.add('netplay');$('again').onclick=$('tomenu').onclick=()=>location.reload();apply(m)}
   if(m.t==='shot'){next=m.next;hooks.roll(m.v)}}};
 const apply=(s:any)=>{if(s.over)$('sb').dataset.rank=JSON.stringify(s.names.map((n:string,i:number)=>({n,t:score(s.rolls[i],s.flags[i]).total})).sort((a:any,b:any)=>b.t-a.t));hooks.show(s,s.cur===you&&!s.over)};
 const name=()=>$('myname').value.trim()||'PLAYER';
 $('oncreate').onclick=()=>open({t:'create',name:name()});
 $('onjoin').onclick=()=>open({t:'join',name:name(),code:$('code').value.trim()});
 $('onstart').onclick=()=>ws?.send(JSON.stringify({t:'start'}));
 $('waitback').onclick=$('onback').onclick=()=>location.reload();
 return{active:()=>!!ws&&document.body.classList.contains('netplay'),send:(v:number[])=>ws?.send(JSON.stringify({t:'throw',v})),done:()=>apply(next)};
}
