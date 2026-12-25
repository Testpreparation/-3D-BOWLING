import {setQuality} from '../three/Scene';
export const cfg:any={vol:100,vib:true,high:true,sens:100,left:false,guide:true,wait:1,roll:true,fan:true,ui:true,banner:true,allsheet:false,bumper:false,color:0,lb:15,oil:12,light:100,amb:true,bgm:true,bgmv:60,q:2};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('bowl-cfg')||'{}'))}catch(e){}
Object.assign(cfg,{roll:true,fan:true,ui:true,banner:true,allsheet:false,wait:1,oil:12}); // 画面から外した項目は標準値
export function bindSettings($:(id:string)=>any,look?:()=>void){
 const save=()=>{try{localStorage.setItem('bowl-cfg',JSON.stringify(cfg,(k,v)=>typeof v==='function'?undefined:v))}catch(e){}};
 const apply=()=>{document.body.classList.toggle('lefty',cfg.left);document.body.classList.toggle('allsheet',cfg.allsheet);if(look)look();if(cfg.setVol)cfg.setVol();
  setQuality(cfg.q)};
 for(const key of ['vol','vib','q','sens','left','guide','bumper','color','lb','light','amb','bgm','bgmv']){
  const el=$('set-'+key),box=el.type==='checkbox';
  if(box)el.checked=cfg[key];else el.value=cfg[key];
  el.oninput=()=>{cfg[key]=box?el.checked:+el.value;apply();save()}}
 $('mset').onclick=$('dset').onclick=()=>{$('set-nick').value=$('nick').value;$('settings').hidden=false};
 $('set-nick').onchange=()=>{const v=$('set-nick').value.trim();if(v){$('nick').value=v;try{localStorage.setItem('bowl-nick',v)}catch(e){}}};
 const tabs=[...document.querySelectorAll('[data-tab]')] as HTMLElement[];tabs.forEach(b=>b.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelectorAll<HTMLElement>('[data-panel]').forEach(p=>{p.hidden=p.dataset.panel!==b.dataset.tab})});
 $('set-default').onclick=()=>{try{localStorage.removeItem('bowl-cfg')}catch(e){}location.reload()};
 $('set-reset').onclick=()=>{if(cfg.resetBest)cfg.resetBest();$('set-reset').textContent='消去しました'};
 $('setback').onclick=()=>{$('settings').hidden=true;$('set-reset').textContent='ベストスコアを消去'};
 apply();
}
