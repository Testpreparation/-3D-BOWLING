import R from '@dimforge/rapier3d-compat';
import './ui/style.css';
import {S,ball,pinMeshes,guide,setPins,cancelSet,returnBall,drawScore,V,v,setTick} from './three/Scene';
import {createSim} from './physics/PhysicsWorld';
import {bindSteps} from './ui/steps';
import {bindScreens,sheet} from './ui/screens';
import {cfg,bindSettings} from './ui/settings';
import {bindApp} from './ui/app';
import {bindOnline} from './multiplayer/NetworkClient';
import {score} from './bowling/ScoreCalculator';
const $=(id:string):any=>document.getElementById(id);
async function start(){
await R.init();
const sim=createSim(R,()=>document.body.classList.contains('netplay')?{}:cfg),go=$('go'),home=ball.position.clone(),aim=V.aim.map(a=>Array.isArray(a)?[...a]:a);
let state='ready',acc=0,back=false,backT:any=0,retT:any=0;
// rolls: 各投球で倒した本数。fresh: 次の投球でピンを10本並べ直すか
let players=[{name:'PLAYER 1',rolls:[] as number[],flags:[] as string[]}],cur=0,turn=false,over=false,rolls:number[]=[],meshes=[...pinMeshes];
function board(){const s=score(rolls);drawScore(players.map(x=>({name:x.name,...score(x.rolls,x.flags)})),cur);$('sb').innerHTML=sheet(players,cur);return s}
const view=n=>document.querySelector<HTMLElement>(`[data-v=${n}]`).click();
function ready(){if(over){players.forEach(p=>p.rolls=[]);cur=0;over=false;turn=true}else if(turn&&players.length>1)cur=(cur+1)%players.length;
 rolls=players[cur].rolls;const s=board();if(turn||s.fresh){sim.rack();meshes=[...pinMeshes]}turn=false;
 $('msg').textContent=players.length>1?players[cur].name+'の番':'1つずつ決めて投げます';
 meshes.forEach(m=>m.visible=true);state='ready';go.textContent='投げる';ball.position.copy(home);ball.quaternion.identity();V.aim=aim;view('aim');
 meshes.forEach((m,i)=>{m.position.copy(sim.pins[i].translation());m.quaternion.copy(sim.pins[i].rotation())});pinMeshes.forEach(m=>m.visible=meshes.includes(m));setPins(meshes);$('x').oninput()}
$('x').oninput=()=>{if(state==='ready')ball.position.x=+$('x').value};
const net=bindOnline($,{
 show(s,mine){players=s.names.map((name:string,i:number)=>({name,rolls:s.rolls[i],flags:s.flags[i]}));cur=s.cur;rolls=players[cur].rolls;state='ready';sim.load(s.pins);meshes=pinMeshes.slice(0,s.pins.length);
  pinMeshes.forEach((m,i)=>{m.visible=i<s.pins.length});meshes.forEach((m,i)=>{m.position.copy(sim.pins[i].translation());m.quaternion.copy(sim.pins[i].rotation())});setPins(meshes);
  ball.position.copy(home);ball.quaternion.identity();V.aim=aim;if(!document.body.classList.contains('returning'))view('aim');board();$('msg').textContent=s.over?'ゲーム終了':players[cur].name+'の番';
  go.disabled=!mine;go.textContent=s.over?'新しいゲーム':mine?'投げる':'相手の番'},
 roll(v){sim.throwBall(v[0],v[1],v[2],v[3]);state='roll';acc=0;cancelSet();clearTimeout(retT);document.body.classList.remove('returning');clearTimeout(backT);backT=0;back=false;go.disabled=true;go.textContent='投球中'}});
go.onclick=()=>{if(net.active()){if(state==='ready'){go.disabled=true;net.send(['x','a','s','r'].map(k=>+$(k).value))}return}
 if(state!=='ready')return ready();
 sim.throwBall(+$('x').value,+$('a').value,+$('s').value,+$('r').value);state='roll';acc=0;cancelSet();clearTimeout(retT);document.body.classList.remove('returning');clearTimeout(backT);backT=0;back=false;go.disabled=true;go.textContent='投球中';view('aim');$('msg').textContent='投球中'};
setTick(dt=>{if(state!=='roll')return;
 acc+=dt;let end=false;while(acc>=1/240&&!end){end=sim.step();acc-=1/240}
 ball.position.copy(sim.ball.translation());ball.quaternion.copy(sim.ball.rotation());
 sim.pins.forEach((p,i)=>{meshes[i].position.copy(p.translation());meshes[i].quaternion.copy(p.rotation())});
 const z=ball.position.z;const n=sim.pins.filter(p=>{const u=p.linvel();return Math.hypot(u.x,u.y,u.z)>.2}).length;if(n)onBall(n);
 if((n||z<-18.3)&&!backT)backT=setTimeout(()=>{back=true;V.aim=aim;view('aim')},1000);
 if(!back&&v==='aim'){if(z<-14.5)view('pins');else V.aim=[[ball.position.x*.5,1,z+2.3],[ball.position.x,0,z-4],42]}
 if(end){document.body.classList.add('returning');retT=setTimeout(()=>{if(document.body.classList.contains('home'))document.body.classList.remove('returning');else returnBall()},3000)}
 if(end&&net.active()){state='done';net.done();return}
 if(end){state='done';const hit=sim.down(),out=sim.sweep();const before=score(rolls).frame;const fb=sim.pins.length===10;(players[cur].flags||(players[cur].flags=[]))[rolls.length]=fb&&hit===0&&sim.gutter?'G':fb&&sim.split()?'S':'';rolls.push(hit);const s=board();turn=s.done||s.frame>before;over=s.done&&cur===players.length-1;
 if(over){const rank=players.map(p=>({n:p.name,t:score(p.rolls).total})).sort((a,b)=>b.t-a.t);$('sb').dataset.rank=JSON.stringify(rank)}
 meshes.forEach((m,i)=>{if(out.includes(i))m.visible=false});meshes=meshes.filter((_,i)=>!out.includes(i));
 go.disabled=false;go.textContent=over?'新しいゲーム':turn&&players.length>1?'次は '+players[(cur+1)%players.length].name:'次の投球';$('msg').textContent=over?'ゲーム終了':hit+'本倒れました'}});
const ballMap=(ball.material as any).map,look=()=>{const m=ball.material as any,c=[0,0xc3141c,0x13804a,0x111114,0x6a1fa8][cfg.color];m.map=c?null:ballMap;m.color.set(c||0xffffff);m.needsUpdate=true;document.querySelector('canvas')!.style.filter=`brightness(${cfg.light}%)`};
const onBall=bindApp($);const cv=document.querySelector('canvas');cv.onpointermove=cv.onwheel=null;bindSteps($,guide);bindSettings($,look);bindScreens($,(names:string[])=>{players=names.map(name=>({name,rolls:[] as number[],flags:[] as string[]}));cur=0;over=false;turn=false;go.disabled=false;sim.rack();meshes=[...pinMeshes];ready()});ready();go.disabled=false;$('msg').textContent='1つずつ決めて投げます';
}
start().catch(e=>{console.error(e);$('msg').textContent='読み込みに失敗しました: '+e.message});
