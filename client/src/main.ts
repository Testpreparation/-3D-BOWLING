import R from '@dimforge/rapier3d-compat';
import './ui/style.css';
import {S,ball,pinMeshes,guide,showWalls,setPins,cancelSet,swing,cancelSwing,returnBall,drawScore,V,v,setTick,setPlayerAvatarMotion} from './three/Scene';
import {createSim} from './physics/PhysicsWorld';
import {bindSteps} from './ui/steps';
import {bindScreens,sheet} from './ui/screens';
import {cfg,bindSettings} from './ui/settings';
import {bindExtras} from './ui/extras';
import {bindApp} from './ui/app';
import {bindOnline} from './multiplayer/NetworkClient';
import {score} from './bowling/ScoreCalculator';
const $=(id:string):any=>document.getElementById(id);
async function start(){
await R.init();
const sim=createSim(R,()=>document.body.classList.contains('netplay')?{}:cfg),go=$('go'),home=ball.position.clone(),aim=V.aim.map(a=>Array.isArray(a)?[...a]:a);
let state='ready',acc=0,landed=false,gutted=false,back=false,backT:any=0,retT:any=0;
// rolls: 各投球で倒した本数。fresh: 次の投球でピンを10本並べ直すか
let players=[{team:'',name:'PLAYER 1',rolls:[] as number[],flags:[] as string[]}],cur=0,turn=false,over=false,rolls:number[]=[],meshes=[...pinMeshes];
let lastCur=-1,turnT:any=0;
function announce(){const p=players[cur],multi=players.length>1;$('turn').hidden=!multi;if(!multi)return;
 const text=p.name+' の番'+(p.team?'（'+p.team+'チーム）':'');$('turn').textContent=text;$('turn').className=p.team;
 if(cur!==lastCur){lastCur=cur;$('turnbig').textContent=text;$('turnbig').className=p.team;$('turnbig').hidden=false;clearTimeout(turnT);turnT=setTimeout(()=>{$('turnbig').hidden=true},2000)}}
function board(){const s=score(rolls);announce();drawScore(players.map(x=>({name:(x.team?x.team+' ':'')+x.name,...score(x.rolls,x.flags)})),cur);$('sb').innerHTML=sheet(players,cur);return s}
const view=n=>document.querySelector<HTMLElement>(`[data-v=${n}]`).click();
function launch(v:number[]){cancelSet();clearTimeout(retT);document.body.classList.remove('returning');clearTimeout(backT);backT=0;back=false;state='swing';setPlayerAvatarMotion('throw');setTimeout(()=>setPlayerAvatarMotion('idle'),1100);V.aim=aim;view('aim');go.disabled=true;go.textContent='投球モーション';
 swing(v[0],()=>{if(state!=='swing')return;sim.throwBall(v[0],v[1],v[2],v[3]);state='roll';acc=0;landed=gutted=false;go.textContent='投球中'})}
// かべよけモード: [ピン番号(0=先頭), 壁[x, z, 半幅]]
const STAGES:[number[],number[][]][]=[[[0],[]],[[9],[]],[[6],[]],[[0],[[0,-10,.15]]],[[4],[[0,-9,.17]]],[[6],[[-.3,-12,.2]]],[[9],[[.3,-12,.2]]],[[0],[[0,-13,.22]]],[[0,1,2],[[0,-7,.14]]],[[3],[[-.3,-9,.2],[.2,-14,.15]]],
[[5],[[.3,-9,.2],[-.2,-14,.15]]],[[0],[[-.3,-8,.2],[.25,-13,.2]]],[[4],[[0,-15,.2]]],[[1,3,6],[[0,-11,.2]]],[[2,5,9],[[0,-11,.2]]],[[0],[[0,-8,.3],[0,-15,.12]]],[[9],[[.2,-11,.2],[-.25,-15,.15]]],[[6],[[-.2,-11,.2],[.25,-15,.15]]],[[0],[[-.42,-12,.11],[.42,-12,.11],[0,-7,.1]]],[[0,1,2,3,4,5,6,7,8,9],[]]];
 let ch:any=null;
 const clearWalls=()=>{showWalls([]);$('wstat').hidden=true;$('wallend').hidden=true};
 function wallReady(){const p=ch.list[ch.cur],[spots,ws]=STAGES[p.stage];clearWalls();sim.setStage(spots,ws);
  showWalls(ws.map(([x,z,h])=>[x,z,h*2]));
  cancelSet();meshes=pinMeshes.slice(0,spots.length);pinMeshes.forEach((m,i)=>{m.visible=i<spots.length});meshes.forEach((m,i)=>{m.position.copy(sim.pins[i].translation());m.quaternion.copy(sim.pins[i].rotation())});setPins(meshes);
  ball.position.copy(home);ball.quaternion.identity();V.aim=aim;view('aim');state='ready';$('turn').hidden=true;
  const who=ch.list.length>1?p.name+(p.team?'（'+p.team+'チーム）':'')+'　':'';
  $('wstat').hidden=false;$('wstat').textContent=`${who}ステージ ${p.stage+1} / 20　残りミス ${p.balls-1}回`;$('msg').textContent='1投で全部倒せばクリア';go.disabled=false;go.textContent='投げる'}
 function wallEnd(){state='done';const p=ch.list[ch.cur],ok=sim.down()===STAGES[p.stage][0].length;if(ok)p.stage++;else p.balls--;
  $('msg').textContent=ok?'ステージクリア！':(p.balls?'失敗…残りミス '+(p.balls-1)+'回':'失敗…');$('banner').textContent=ok?'CLEAR!':'MISS';$('banner').hidden=false;setTimeout(()=>{$('banner').hidden=true},2500);
  const alive=(q:any)=>q.stage<20&&q.balls>0,len=ch.list.length;
  if(ch.list.some(alive)){do ch.cur=(ch.cur+1)%len;while(!alive(ch.list[ch.cur]));go.disabled=false;go.textContent=len>1?'次は '+ch.list[ch.cur].name:'次の投球';return}
  const medal=(n:number)=>n>=20?'プラチナ':n>=17?'ゴールド':n>=12?'シルバー':n>=7?'ブロンズ':'なし',rank=[...ch.list].sort((a:any,b:any)=>b.stage-a.stage),sum=(t:string)=>ch.list.filter((q:any)=>q.team===t).reduce((s:number,q:any)=>s+q.stage,0);
  go.textContent='チャレンジ終了';
  setTimeout(()=>{$('wfinal').textContent=rank[0].stage+' / 20';
   $('wmedal').textContent=len>1?(ch.list[0].team?`Aチーム ${sum('A')}　Bチーム ${sum('B')}\n`:'')+rank.map((q:any,i:number)=>`${i+1}位　${q.name}　${q.stage}ステージ（メダル：${medal(q.stage)}）`).join('\n'):(rank[0].stage>=20?'チャレンジクリア！　':'')+'メダル：'+medal(rank[0].stage);
   $('wallend').hidden=false},3000)}
 const begin=()=>{ch={cur:0,list:players.filter((p:any)=>!p.name.startsWith('CPU ')).map((p:any)=>({name:p.name,team:p.team||'',stage:0,balls:5}))};wallReady()};
 $('wallbtn').onclick=()=>{$('start').click();begin()};$('wagain').onclick=()=>{begin();showTut()};document.addEventListener('wallstart',begin);
 $('wmenu').onclick=()=>{$('wallend').hidden=true;$('menubtn').click();$('dmenu').click()};
 $('quit').addEventListener('click',()=>{ch=null;clearWalls()});
  // 開始前のお手本ムービー(実際の物理で投げて見せる)と操作説明
 let demoId=0,demoSim:any=null;
 function closeTut(){if($('tut').hidden)return;demoId++;cancelSwing();$('tut').hidden=true;document.body.classList.remove('tut');if(ch)wallReady();else ready()}
 function showTut(){const wm=!!ch,id=++demoId,pc=document.body.classList.contains('pc');
  // 1投目は失敗や倒し残し、2投目で決める(どちらも実際の物理の結果)
  const spots=wm?[0]:[0,1,2,3,4,5,6,7,8,9],walls:number[][]=wm?[[0,-10,.15]]:[];
  const shots:[number,number,number,number][]=wm?[[0,0,7,0],[-.28,-1.2,6.4,.8]]:[[.08,-.6,7,0],[-.02,-.8,7,-.1]];
  const tips=wm?['まっすぐ投げると、壁が邪魔に…','左寄りから右回転で、大きく回り込む']:['中央を狙って1投目','残ったピンを狙って2投目'];
  document.body.classList.add('tut');$('tut').hidden=false;
  $('ttitle').textContent=wm?'かべよけモード':'スタンダード';
  $('trules').innerHTML=(wm?['壁をよけて、1投でピンを全部倒すとクリア','全20ステージ。ミスは4回まで']:['全10フレーム。1フレームは2投まで','1投目で全部倒すとストライク、2投目ならスペア']).map(t=>'<li>'+t+'</li>').join('');
  $('tctl').textContent=pc?'A / D：調整　W：決定　S：戻る　スペース長押し：パワー':'スティックを左右に倒して調整→「決定」。最後は下に引いて離す';
  let list:number[]=[],k=0,phase=0,t0=0,last=performance.now(),acc=0;
  const show=()=>pinMeshes.forEach((m,i)=>{const j=list.indexOf(i);m.visible=j>=0;if(j>=0){m.position.copy(demoSim.pins[j].translation());m.quaternion.copy(demoSim.pins[j].rotation())}});
  const aimAt=()=>{phase=0;t0=performance.now();guide.visible=false;ball.quaternion.identity();V.aim=aim;view('aim')};
  const reset=()=>{cancelSwing();cancelSet();demoSim=createSim(R,()=>wm?{oil:30}:{});demoSim.setStage(spots,walls);showWalls(walls.map(([x,z,h])=>[x,z,h*2]));list=spots.slice();k=0;show();aimAt()};
  const ease=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
  const step=(now:number):any=>{if(id!==demoId)return;const t=(now-t0)/1000,dt=Math.min((now-last)/1000,.05);last=now;const s=shots[k];
   if(phase===0){const x=s[0]*ease((t-.5)/1.2),a=s[1]*ease((t-1.9)/1.1)*Math.PI/180;ball.position.set(x,.109,.35);
    guide.visible=t>1.8;guide.rotation.y=-a;guide.position.set(x+Math.sin(a)*2.85,.004,.35-Math.cos(a)*2.85);$('tcap').textContent=tips[k];
    if(t>3.8){phase=1;guide.visible=false;swing(s[0],()=>{if(id!==demoId)return;demoSim.throwBall(...s);acc=0;phase=2})}}
   else if(phase===2){acc+=dt;let done=false;while(acc>=1/240&&!done){done=demoSim.step();acc-=1/240}
    ball.position.copy(demoSim.ball.translation());ball.quaternion.copy(demoSim.ball.rotation());show();
    if(ball.position.z<-14.5)view('pins');else V.aim=[[ball.position.x*.5,1,ball.position.z+2.3],[ball.position.x,0,ball.position.z-4],42];
    if(done){const hit=demoSim.down();phase=3;t0=now;
     $('tcap').textContent=wm?(hit?'クリア！':'壁に当たって失敗'):k?(hit===list.length?'スペア！':hit+'本'):hit+'本！ 残りは'+(10-hit)+'本';
     const out=demoSim.sweep();list=list.filter((_,i)=>!out.includes(i))}}
   else if(phase===3&&t>2){if(k===0){k=1;if(wm){demoSim=createSim(R,()=>wm?{oil:30}:{});demoSim.setStage(spots,walls);list=spots.slice()}show();aimAt()}else reset()}
   requestAnimationFrame(step)};
  reset();requestAnimationFrame(step)}
 $('tgo').onclick=closeTut;
 addEventListener('keydown',(e:any)=>{if($('tut').hidden)return;e.stopImmediatePropagation();if(e.code==='Space'||e.code==='Enter'){e.preventDefault();closeTut()}},true);
 document.addEventListener('gamestart',()=>setTimeout(showTut,0));
 function ready(){if(ch)return wallReady();cancelSwing();if(over){players.forEach(p=>p.rolls=[]);cur=0;over=false;turn=true}else if(turn&&players.length>1)cur=(cur+1)%players.length;
 rolls=players[cur].rolls;const s=board();if(turn||s.fresh){sim.rack();meshes=[...pinMeshes]}turn=false;
 $('msg').textContent=players.length>1?players[cur].name+'の番':'1つずつ決めて投げます';
 meshes.forEach(m=>m.visible=true);state='ready';go.textContent='投げる';ball.position.copy(home);ball.quaternion.identity();V.aim=aim;view('aim');
 meshes.forEach((m,i)=>{m.position.copy(sim.pins[i].translation());m.quaternion.copy(sim.pins[i].rotation())});pinMeshes.forEach(m=>m.visible=meshes.includes(m));setPins(meshes);$('x').oninput();}
$('x').oninput=()=>{if(state==='ready')ball.position.x=+$('x').value};
const net=bindOnline($,{
 show(s,mine){cancelSwing();players=s.names.map((name:string,i:number)=>({team:s.teams?.[i]||'',name,rolls:s.rolls[i],flags:s.flags[i]}));cur=s.cur;rolls=players[cur].rolls;state='ready';sim.load(s.pins);meshes=pinMeshes.slice(0,s.pins.length);
  pinMeshes.forEach((m,i)=>{m.visible=i<s.pins.length});meshes.forEach((m,i)=>{m.position.copy(sim.pins[i].translation());m.quaternion.copy(sim.pins[i].rotation())});setPins(meshes);
  ball.position.copy(home);ball.quaternion.identity();V.aim=aim;if(!document.body.classList.contains('returning'))view('aim');board();$('msg').textContent=s.over?'ゲーム終了':players[cur].name+'の番';
  go.disabled=!mine;go.textContent=s.over?'新しいゲーム':mine?'投げる':'相手の番'},
 roll(v){launch(v)}});
go.onclick=()=>{if(net.active()){if(state==='ready'){go.disabled=true;net.send(['x','a','s','r'].map(k=>+$(k).value))}return}
 if(state!=='ready')return ready();
 launch(['x','a','s','r'].map(k=>+$(k).value));view('aim');$('msg').textContent='投球中'};
setTick(dt=>{if(state!=='roll')return;
 acc+=dt;let end=false;while(acc>=1/240&&!end){end=sim.step();acc-=1/240}
 ball.position.copy(sim.ball.translation());
 if(!landed&&ball.position.y<.125){landed=true;document.dispatchEvent(new CustomEvent('bowl',{detail:'land'}))}
 if(!gutted&&sim.gutter){gutted=true;document.dispatchEvent(new CustomEvent('bowl',{detail:'gutter'}))}ball.quaternion.copy(sim.ball.rotation());
 sim.pins.forEach((p,i)=>{meshes[i].position.copy(p.translation());meshes[i].quaternion.copy(p.rotation())});
 const z=ball.position.z;const n=sim.pins.filter(p=>{const u=p.linvel();return Math.hypot(u.x,u.y,u.z)>.2}).length;if(n)onBall(n);
 if((n||z<-18.3)&&!backT)backT=setTimeout(()=>{back=true;V.aim=aim;view('aim')},1000);
 if(!back&&v==='aim'){if(z<-14.5)view('pins');else V.aim=[[ball.position.x*.5,1,z+2.3],[ball.position.x,0,z-4],42]}
 if(end){document.body.classList.add('returning');retT=setTimeout(()=>{if(document.body.classList.contains('home'))document.body.classList.remove('returning');else returnBall()},3000)}
 if(end&&net.active()){state='done';net.done();return}
 if(end&&ch){wallEnd();return}
 if(end){state='done';const hit=sim.down(),out=sim.sweep();
 const before=score(rolls).frame;const fb=sim.pins.length===10;(players[cur].flags||(players[cur].flags=[]))[rolls.length]=fb&&hit===0&&sim.gutter?'G':fb&&sim.split()?'S':'';rolls.push(hit);const s=board();turn=s.done||s.frame>before;over=s.done&&cur===players.length-1;
 if(over){const rank=players.map(p=>({n:p.name,m:p.team,t:score(p.rolls).total})).sort((a,b)=>b.t-a.t);$('sb').dataset.rank=JSON.stringify(rank)}
 meshes.forEach((m,i)=>{if(out.includes(i))m.visible=false});meshes=meshes.filter((_,i)=>!out.includes(i));
 go.disabled=false;go.textContent=over?'新しいゲーム':turn&&players.length>1?'次は '+players[(cur+1)%players.length].name:'次の投球';$('msg').textContent=over?'ゲーム終了':hit+'本倒れました'}});
const ballMap=(ball.material as any).map,look=()=>{const m=ball.material as any,c=[0,0xc3141c,0x13804a,0x111114,0x6a1fa8][cfg.color];m.map=c?null:ballMap;m.color.set(c||0xffffff);m.needsUpdate=true;document.querySelector('canvas')!.style.filter=`brightness(${cfg.light}%)`};
const onBall=bindApp($);const cv=document.querySelector('canvas');cv.onpointermove=cv.onwheel=null;bindSteps($,guide);bindSettings($,look);bindExtras($,{ball,pinMeshes,V});bindScreens($,(names:string[],teams:string[]=[])=>{lastCur=-1;ch=null;clearWalls();players=names.map((name,i)=>({team:teams[i]||'',name,rolls:[] as number[],flags:[] as string[]}));cur=0;over=false;turn=false;go.disabled=false;sim.rack();meshes=[...pinMeshes];ready()});ready();go.disabled=false;$('msg').textContent='1つずつ決めて投げます';
}
start().catch(e=>{console.error(e);$('msg').textContent='読み込みに失敗しました: '+e.message});
// 長押しメニュー、ピンチとダブルタップの拡大を止める
for(const n of ['contextmenu','selectstart','dblclick','gesturestart','gesturechange'])document.addEventListener(n,e=>{const t=e.target as HTMLElement;if(!(t&&t.tagName==='INPUT'))e.preventDefault()},{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
