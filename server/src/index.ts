import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import R from '@dimforge/rapier3d-compat';
import {createSim} from '../../client/src/physics/PhysicsWorld';
import {score} from '../../client/src/bowling/ScoreCalculator';

await R.init();
const root=path.resolve('dist'),types:any={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png'};
const server=http.createServer((q,s)=>{const pathname=(q.url||'/').split('?')[0];if(pathname==='/healthz'){s.writeHead(200,{'content-type':'application/json; charset=utf-8'});s.end(JSON.stringify({ok:true,service:'3d-bowling-online',maxPlayers:8}));return}let f=path.join(root,pathname);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(root,'index.html');
 s.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});
const rooms=new Map<string,any>();
const send=(ws:WebSocket,m:any)=>ws.readyState===1&&ws.send(JSON.stringify(m));
const all=(room:any,m:any)=>room.players.forEach((p:any)=>send(p.ws,m));
const lobby=(room:any)=>room.players.forEach((p:any,i:number)=>send(p.ws,{t:'room',code:room.code,names:room.players.map((x:any)=>x.name),teams:room.players.map((x:any)=>x.team),mode:!!room.teamMode,you:i}));
const state=(room:any)=>({names:room.players.map((p:any)=>p.name),teams:room.players.map((p:any)=>room.teamMode?p.team:''),rolls:room.players.map((p:any)=>p.rolls),flags:room.players.map((p:any)=>p.flags),cur:room.cur,pins:room.sim.save(),over:room.over});
const limits=[[-.45,.45],[-3,3],[5,10],[-1,1]];
new WebSocketServer({server,path:'/ws',maxPayload:1024}).on('connection',ws=>{
 let room:any=null,me:any=null;
 ws.on('message',data=>{let m:any;try{m=JSON.parse(String(data))}catch{return}
  if(!m)return;
  if((m.t==='create'||m.t==='join')&&!room){
   let target=rooms.get(String(m.code));
   if(m.t==='create'){let code;do code=String(Math.floor(1000+Math.random()*9000));while(rooms.has(code));target={code,players:[],cur:0,over:false,busy:false,sim:null};rooms.set(code,target)}
   if(!target||target.sim||target.players.length>=8)return send(ws,{t:'err',text:'参加できないルームです'});
   room=target;me={ws,name:String(m.name||'PLAYER').slice(0,10),rolls:[],flags:[],team:room.players.length%2?'B':'A'};room.players.push(me);lobby(room);
  }else if(m.t==='team'&&room&&!room.sim&&room.players[0]===me){const p=room.players[m.i];if(p){p.team=p.team==='A'?'B':'A';lobby(room)}
  }else if(m.t==='mode'&&room&&!room.sim&&room.players[0]===me){room.teamMode=!!m.on;lobby(room);
  }else if(m.t==='start'&&room&&!room.sim&&room.players[0]===me&&room.players.length>1){
   if(room.teamMode){const a=room.players.filter((p:any)=>p.team==='A'),b=room.players.filter((p:any)=>p.team!=='A');room.players=[];while(a.length||b.length){if(a.length)room.players.push(a.shift());if(b.length)room.players.push(b.shift())}}
   room.sim=createSim(R);room.players.forEach((p:any,i:number)=>send(p.ws,{t:'state',...state(room),you:i}));
  }else if(m.t==='throw'&&room?.sim){
   const v=m.v;
   if(room.busy||room.over||room.players[room.cur]!==me||!Array.isArray(v)||v.length!==4||!v.every((n:any,i:number)=>Number.isFinite(n)&&n>=limits[i][0]&&n<=limits[i][1]))return;
   const sim=room.sim;sim.throwBall(...v as [number,number,number,number]);let steps=0;while(!sim.step())steps++;
   const before=score(me.rolls).frame;const hit=sim.down(),fb=sim.save().length===10;me.flags[me.rolls.length]=fb&&hit===0&&sim.gutter?'G':fb&&sim.split()?'S':'';me.rolls.push(hit);const s=score(me.rolls),turn=s.done||s.frame>before;
   sim.sweep();if(turn||s.fresh)sim.rack();
   room.over=s.done&&room.cur===room.players.length-1;if(turn&&!room.over)room.cur=(room.cur+1)%room.players.length;
   room.busy=true;setTimeout(()=>{room.busy=false},steps/240*1000);
   all(room,{t:'shot',v,next:state(room)});
  }});
 ws.on('close',()=>{if(!room)return;const i=room.players.indexOf(me);room.players.splice(i,1);
  if(room.sim&&!room.over){all(room,{t:'err',text:'プレイヤーが切断したため終了しました'});room.players.forEach((p:any)=>p.ws.close())}
  else if(!room.sim)lobby(room);
  if(!room.players.length)rooms.delete(room.code)});
});
server.listen(Number(process.env.PORT)||8080,'0.0.0.0',()=>console.log('3D BOWLING online server listening on '+(Number(process.env.PORT)||8080)));
