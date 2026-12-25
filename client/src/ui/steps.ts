import {cfg} from './settings';
export function bindSteps($:(id:string)=>any,guide:any){
 const lr=(v:number)=>(v>0?'右 ':'左 ')+Math.abs(v);
 const STEPS:[string,string,number,(v:number)=>string,string][]=[['x','立つ位置',.012,v=>Math.round(v*100)?lr(Math.round(v*100))+'cm':'中央','左右に倒して位置を決める'],
  ['a','投げる角度',.09,v=>Math.abs(v)>.05?lr(Math.round(v*10)/10)+'°':'まっすぐ','左右に倒して角度を決める'],
  ['r','回転',.05,v=>Math.round(v*10)?lr(Math.abs(Math.round(v*10))*Math.sign(v)):'なし','左右に倒して回転を決める'],
  ['s','パワー',.1,v=>Math.round((v-5)*20)+'%','下に引いて、離すと投球']];
 const pad=$('pad'),knob=pad.firstElementChild;let n=0,id=null,x=0,y=0,timer:any=0;
 const active=()=>!$('go').disabled&&$('go').textContent==='投げる';
 const draw=()=>{const [key,title,,fmt,tip]=STEPS[n];$('stitle').textContent=title;$('sval').textContent=fmt(+$(key).value);$('tip').textContent=tip;
  [...$('dots').children].forEach((d:any,i:number)=>d.className=i<=n?'on':'');$('back').disabled=!n;$('ok').hidden=n===3;pad.classList.toggle('pull',n===3);if(isPc){$('pbar').hidden=n!==3;($('pbar').firstElementChild as HTMLElement).style.width=($('s').value-5)*20+'%';$('keys').textContent=n===3?'スペース長押しでパワー、離すと投球　S：戻る':'A / D：調整　W：決定'+(n?'　S：戻る':'')+'　Esc：メニュー';$('tip').textContent=''}
  pad.style.setProperty('--p',n===3?($('s').value-5)*20+'%':'0%');
  const a=+$('a').value*Math.PI/180;guide.visible=active()&&cfg.guide;guide.rotation.y=-a;guide.position.set(+$('x').value+Math.sin(a)*2.85,.004,.35-Math.cos(a)*2.85)};
 const set=(key:string,v:number)=>{$(key).value=v;$(key).dispatchEvent(new Event('input'));draw()};
 const go=(i:number)=>{n=i;if(n===3)$('s').value=5;draw()};
 const nudge=(k:number)=>{if(active())set(STEPS[n][0],+$(STEPS[n][0]).value+k*STEPS[n][2])};
  // PC: 下部バーのUIと、スペース長押しのパワー(0〜100)
 const isPc=matchMedia('(hover:hover) and (pointer:fine)').matches;document.body.classList.toggle('pc',isPc);
 let chg:any=0,cp=0,cd=1;
 const charge=()=>{if(chg||!active()||n!==3)return;cp=0;cd=1;chg=setInterval(()=>{cp+=cd*2;if(cp>=100){cp=100;cd=-1}if(cp<=0){cp=0;cd=1}set('s',5+cp/20)},20)};
 const fire=()=>{if(!chg)return;clearInterval(chg);chg=0;$('go').click()};
 addEventListener('keyup',(e:any)=>{if(e.code==='Space')fire()});
 $('pbar').onpointerdown=(e:any)=>{$('pbar').setPointerCapture(e.pointerId);charge()};$('pbar').onpointerup=fire;
 addEventListener('keydown',(e:any)=>{if(e.code==='Escape')$($('drawer').hidden?'menubtn':'back2game').click()});
 const release=()=>{clearInterval(timer);clearInterval(chg);chg=0;id=null;x=y=0;knob.style.transform=''};
 const move=(e:any)=>{const r=pad.getBoundingClientRect(),h=r.width/2;x=(e.clientX-r.left-h)/h;y=(e.clientY-r.top-h)/h;const m=Math.max(1,Math.hypot(x,y));x/=m;y/=m;
  if(n===3){x=0;y=Math.max(0,y);set('s',5+Math.min(1,y/.9)*5)}else y=0;knob.style.transform=`translate(${x*h*.6}px,${y*h*.6}px)`};
 pad.onpointerdown=(e:any)=>{if(id!==null||!active())return;id=e.pointerId;pad.setPointerCapture(id);move(e);
  if(n<3)timer=setInterval(()=>{if(Math.abs(x)>.15)nudge(x*Math.abs(x)*2.2*cfg.sens/100)},50)};
 pad.onpointermove=(e:any)=>{if(e.pointerId===id)move(e)};
 pad.onpointerup=(e:any)=>{if(e.pointerId!==id)return;const shoot=n===3&&y>.2;release();if(shoot&&active())$('go').click();else draw()};
 pad.onpointercancel=()=>{release();draw()};
 const ok=():void=>{if(!active())return;if(n<3)go(n+1);else $('go').click()};
 $('ok').onclick=ok;$('back').onclick=()=>go(n-1);
 addEventListener('keydown',e=>{if(n===3&&active()&&(e.code==='Space'||e.code==='KeyW')){e.preventDefault();if(e.code==='Space'&&!e.repeat)charge();return}if(e.code==='ArrowLeft'||e.code==='KeyA')nudge(-1);else if(e.code==='ArrowRight'||e.code==='KeyD')nudge(1);else if((e.code==='Backspace'||e.code==='KeyS')&&n&&active())go(n-1);else if((e.code==='Space'||e.code==='Enter'||e.code==='KeyW')&&!e.repeat)ok();else return;e.preventDefault()});
 new MutationObserver(()=>{const on=active();$('step').hidden=!on;release();
  if(on){for(const k of ['x','a','r']){$(k).value=0;$(k).dispatchEvent(new Event('input'))}go(0)}else guide.visible=false})
  .observe($('go'),{childList:true,attributes:true,attributeFilter:['disabled']});
}
