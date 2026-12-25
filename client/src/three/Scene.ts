import * as T from 'three';
import { createBowlerAvatar, type AvatarMotion } from './Avatar';
const R=new T.WebGLRenderer({antialias:true});
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
document.body.prepend(R.domElement);
export const S=new T.Scene();S.background=new T.Color(0x1a0a2e);S.fog=new T.Fog(0x2a1048,26,55);
const cam=new T.PerspectiveCamera(40,1,.05,80);

// Player avatar: original, customizable, Switch Sports-inspired stylized bowler.
export const playerAvatar = createBowlerAvatar({ gender: 'male', hairStyle: 'short', shirt: 0 });
S.add(playerAvatar.group);
export const setPlayerAvatarMotion = (motion: AvatarMotion) => playerAvatar.setMotion(motion);

const mat=(c,r=.6,m=0,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o));
function add(geo,m,x,y,z,parent:T.Object3D=S){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o}
const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();return t}
// 39枚の板で構成する木目
function wood(base,light){return canvasTex(512,2048,(g,w,h)=>{for(let i=0;i<39;i++){const x=i*w/39;g.fillStyle=`hsl(${base},52%,${light+Math.random()*9}%)`;g.fillRect(x,0,w/39+1,h);for(let k=0;k<26;k++){g.fillStyle=`rgba(90,45,10,${Math.random()*.14})`;g.fillRect(x+Math.random()*w/39,Math.random()*h,1,60+Math.random()*400)}g.fillStyle='rgba(60,30,5,.25)';g.fillRect(x,0,1,h)}})}

// 映り込み用の環境マップ（天井照明）
const env=new T.Scene();env.background=new T.Color(0x2a1248);
for(let i=0;i<5;i++){const p=new T.Mesh(new T.PlaneGeometry(8,.7),new T.MeshBasicMaterial({color:[0xff5ad0,0x8a6bff,0xfff3dc][(i+3)%3]}));p.position.set(0,4,-8+i*4);p.rotation.x=Math.PI/2;env.add(p)}
S.environment=new T.PMREMGenerator(R).fromScene(env,.02).texture;

// レーン寸法（m）: 幅1.0541、ファウルラインから1番ピンまで18.29
const LW=1.0541,HEAD=-18.29,END=HEAD-.87,GW=.235;
const lane=mat(0xffffff,.16,0,{map:wood(34,54),envMapIntensity:.8});
box(LW,.05,-END,lane,0,-.025,END/2);
box(LW+2*GW,.05,4.57,mat(0xffffff,.35,0,{map:wood(30,46)}),0,-.025,4.57/2);
box(LW+2*GW,.004,.03,mat(0x15100a),0,.002,0);
const gm=mat(0x20252c,.35,.6,{side:T.DoubleSide});
for(const s of[-1,1]){
 const g=add(new T.CylinderGeometry(GW/2,GW/2,-END,20,1,true,-Math.PI/2,Math.PI),gm,s*(LW+GW)/2,0,END/2);g.rotation.x=Math.PI/2;g.scale.z=.55;
 box(.12,.14,-END,mat(0x17304f,.4,.3),s*(LW/2+GW+.06),.02,END/2);
 box(.012,.012,-END,mat(0x000000,1,0,{emissive:0x4aa8ff}),s*(LW/2+GW+.02),.095,END/2);
 box(.2,.55,.9,mat(0x101a2a,.5),s*.93,.26,HEAD-.4);
}
// 投球目印（矢印とドット）
const mk=mat(0x3a1d0c,.4);
for(let i=-3;i<=3;i++){const a=add(new T.CircleGeometry(.035,3),mk,i*.135,.002,-4.6+Math.abs(i)*.22);a.rotation.set(-Math.PI/2,0,Math.PI/2);a.scale.x=2.2;const d=add(new T.CircleGeometry(.012,12),mk,i*.135,.002,-2.1);d.rotation.x=-Math.PI/2}
// ピンセッター周辺と背面
box(15,3.5,.2,mat(0x14233b,.7),0,1.45,END-.5);
box(15,.04,.02,mat(0,1,0,{emissive:0xe8b04a}),0,.66,END-.39);
box(2,.65,.1,mat(0xffffff,1,0,{emissive:0xffffff,emissiveMap:canvasTex(512,160,(g,w,h)=>{g.fillStyle='#0d2a4d';g.fillRect(0,0,w,h);g.fillStyle='#f3efe6';g.font='bold 62px sans-serif';g.textAlign='center';g.fillText('STRIKE X',w/2,102)})}),0,1.45,END-.35);
box(15,.05,34,mat(0x111c2e,.9),0,-.14,-8);

// ピン（高さ38.1cm、最大径12.1cm）
export const guide=add(new T.BoxGeometry(.05,.002,5),new T.MeshBasicMaterial({color:0x0a6cff,toneMapped:false}),0,.004,-2.5);guide.visible=false;
const gloss=(c:number,o:any={})=>new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.18,clearcoat:1,clearcoatRoughness:.06},o));
export const pinMeshes=[];let tick:((dt:number)=>void)|null=null;
export const setTick=(f:(dt:number)=>void)=>{tick=f};
const prof=[[0,0],[.026,0],[.038,.02],[.056,.07],[.0605,.114],[.054,.16],[.036,.21],[.024,.245],[.023,.265],[.028,.3],[.0325,.335],[.029,.362],[.018,.377],[0,.381]].map(p=>new T.Vector2(p[0],p[1]));
// ピン: 首の2本の赤線と王冠マークを塗装
const pinPts=new T.SplineCurve(prof).getPoints(120).map(p=>new T.Vector2(Math.max(0,p.x),p.y));
const pinSkin=canvasTex(512,1024,(g,w,h)=>{g.fillStyle='#f8f6f0';g.fillRect(0,0,w,h);
 for(let py=0;py<h;py++){const y=pinPts[Math.round((1-py/h)*120)].y;if((y>.232&&y<.245)||(y>.254&&y<.267)){g.fillStyle='#c3141c';g.fillRect(0,py,w,1)}}
 const row=pinPts.findIndex(p=>p.y>.155)/120,cy=(1-row)*h;g.fillStyle='#c3141c';for(const cx of[w*.25,w*.75]){g.beginPath();g.moveTo(cx-34,cy+20);for(const[dx,dy]of[[-42,-22],[-18,-4],[0,-30],[18,-4],[42,-22],[34,20]])g.lineTo(cx+dx,cy+dy);g.fill()}});
const pinGeo=new T.LatheGeometry(pinPts,64),pinMat=gloss(0xffffff,{map:pinSkin});
for(let row=0;row<4;row++)for(let i=0;i<=row;i++){
 const p=add(pinGeo,pinMat,(i-row/2)*.3048,0,HEAD-row*.264);p.castShadow=true;pinMeshes.push(p);
}
// 隣のレーン（表示のみ・左右3本ずつ）と室内
const LP=1.95,gutter=mat(0x20252c,.35,.6),divider=mat(0x17304f,.4,.3),mask=mat(0x101a2a,.5);
const deco=new T.InstancedMesh(pinGeo,pinMat,60);let dn=0;const dm=new T.Object3D();S.add(deco);
for(let k=-3;k<=3;k++){
 const cx=k*LP;
 const num=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#0d2a4d';g.fillRect(0,0,w,h);g.fillStyle='#e8b04a';g.font='bold 80px sans-serif';g.textAlign='center';g.fillText(String(k+4),w/2,92)});
 box(.7,.35,.04,mat(0xffffff,1,0,{emissive:0xffffff,emissiveMap:num,emissiveIntensity:.8}),cx,.95,END-.38);
 if(!k)continue;
 box(LW,.05,-END,lane,cx,-.03,END/2);
 box(LW+2*GW,.05,4.57,mat(0xffffff,.35,0,{map:wood(30,44)}),cx,-.03,4.57/2);
 for(const s of[-1,1]){box(GW,.02,-END,gutter,cx+s*(LW+GW)/2,-.07,END/2);box(.12,.1,-END,divider,cx+s*(LW/2+GW+.06),0,END/2);box(.2,.55,.9,mask,cx+s*.93,.26,HEAD-.4)}
 for(let row=0;row<4;row++)for(let i=0;i<=row;i++){dm.position.set(cx+(i-row/2)*.3048,0,HEAD-row*.264);dm.updateMatrix();deco.setMatrixAt(dn++,dm.matrix)}
}
const wall=mat(0x2b1650,.85),glow=(c:number)=>mat(0x000000,1,0,{emissive:c});
for(const s of[-1,1]){
 box(.2,3.4,30,wall,s*7.3,1.6,-6);
 box(.04,.05,30,glow(s<0?0x4aa8ff:0xe8b04a),s*7.18,2.3,-6);
 for(let z=-18;z<=2;z+=4)box(.05,1.1,2.2,mat(0x7a3a8a,.6,0,{emissive:0x6a1a70}),s*7.18,1.2,z);
}
box(15,.1,30,mat(0x150a26,.95),0,3.35,-6);
for(let z=-19;z<=1;z+=3.5){box(15,.14,.18,mat(0x0b1018,.8),0,3.22,z);for(let k=-3;k<=3;k++)box(1.1,.02,.16,glow(0xd86bff),k*LP,3.28,z+1.6)}
// 天井から吊るしたスコアボード
const sbTex=canvasTex(1024,272,()=>{});
box(4.2,1.18,.05,mat(0x0b1018,.5),0,1.86,-12.03);
box(4.1,1.09,.01,mat(0x000000,1,0,{emissive:0xffffff,emissiveMap:sbTex}),0,1.86,-12);
for(const x of[-1.4,1.4])box(.03,.9,.03,mat(0x55627a,.4,.6),x,2.89,-12.03);
export function drawScore(rows:any[],cur:number){const g=(sbTex.image as HTMLCanvasElement).getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,272);
 const h=Math.min(90,272/rows.length);g.textAlign='center';g.textBaseline='middle';g.lineWidth=2;g.strokeStyle='#666';
 rows.forEach((s,n)=>{const y=n*h,m=y+h/2,cell=(t:string,x:number,w:number,dy:number,size:number,color:string)=>{g.fillStyle=color;g.font=`bold ${size}px sans-serif`;g.fillText(t,x+w/2,dy,w-6)};
  const c=n===cur?'#e8b04a':'#f3efe6',big=Math.min(36,h*.62),two=h>=60;g.strokeRect(0,y,184,h);cell(s.name,0,184,m,big,c);
  for(let i=0;i<10;i++){const x=184+i*74,f=s.frames[i],marks=f?(i<9&&f.marks[0]==='X'?'　▶\uFE0E◀\uFE0E':f.marks.map((v:string,j:number)=>j===f.split?String.fromCharCode(0x245f+ +v):v).join(' ').replace(/X/g,'▶\uFE0E◀\uFE0E').replace(/\//g,'◢\uFE0E')):'',total=f&&f.total!==null?String(f.total):'';g.strokeRect(x,y,74,h);
   if(two){cell(marks,x,74,y+h*.28,28,'#f3efe6');cell(total,x,74,y+h*.72,34,'#f3efe6')}else cell(total||marks,x,74,m,big,'#f3efe6')}
  g.strokeRect(924,y,100,h);cell(String(s.total),924,100,m,big,c)});
 sbTex.needsUpdate=true}
// ボール返却装置（丸いフードと黒い2本レール）
const hoodMat=mat(0xb8aa9c,.3,.35),chrome=mat(0xc9d2de,.2,.9),dark=mat(0x08080c,.35,.6),redMat=mat(0xc3141c,.3),ballGeo=new T.SphereGeometry(.108,32,24);
const balls=[0xc3141c,0x13804a,0x111114,0x6a1fa8,0xd97a12].map(c=>mat(c,.12,.2));
// 出口が奥まで貫通したフード
const sh=new T.Shape();sh.moveTo(-.19,0);sh.lineTo(-.19,.4);sh.quadraticCurveTo(-.19,.6,0,.6);sh.quadraticCurveTo(.19,.6,.19,.4);sh.lineTo(.19,0);
const hole=new T.Path();hole.absarc(0,.388,.14,0,Math.PI*2,true);sh.holes.push(hole);
const hoodGeo=new T.ExtrudeGeometry(sh,{depth:.6,bevelEnabled:true,bevelSize:.008,bevelThickness:.012,bevelSegments:3,curveSegments:48});
// レールの根元の金具
const trim_=mat(0xe6ebf2,.12,1);
const bar=(x:number,y:number,z0:number,z1:number,r:number)=>{const m=add(new T.CylinderGeometry(r,r,z1-z0,12),dark,x,y,(z0+z1)/2);m.rotation.x=Math.PI/2};
for(const x of[-2.925,-.975,.975,2.925]){
 const h=add(hoodGeo,hoodMat,x,0,.26);h.castShadow=true;
 const tube=add(new T.CylinderGeometry(.138,.138,.6,48,1,true),new T.MeshStandardMaterial({color:0x0a0a10,roughness:.8,side:T.BackSide}),x,.388,.57);tube.rotation.x=Math.PI/2;add(new T.CircleGeometry(.138,48),dark,x,.388,.272);
 box(.16,.03,.015,redMat,x,.56,.875);
 // レールは口の内側(半径.138)から出る。下2本が球を支え、上2本はガイド
 for(const s of[-1,1]){bar(x+s*.085,.274,.875,2.5,.014);bar(x+s*.138,.355,.875,2.47,.008);box(.016,.11,.016,dark,x+s*.138,.31,2.47);
  for(const[dx,dy,r]of[[.085,.274,.022],[.138,.355,.015]] as number[][]){const c=add(new T.CylinderGeometry(r,r,.022,20),trim_,x+s*dx,dy,.884);c.rotation.x=Math.PI/2}}
 box(.27,.09,.045,dark,x,.355,2.52);box(.06,.25,.06,chrome,x,.125,2.2);box(.3,.03,.24,dark,x,.015,2.2);
 (x===.975?[2.17,2.39]:[1.3,1.62,2.17,2.39]).forEach((z,i)=>{add(ballGeo,balls[(i+Math.round(x+3))%5],x,.362,z).castShadow=true});
}
// 角を丸めた箱
const rbox=(w:number,h:number,d:number,m:any,x:number,y:number,z:number)=>{const b=Math.min(w,h,d)*.22,s=new T.Shape(),a=w/2-b,c=h/2-b;s.moveTo(-a,-c);s.lineTo(a,-c);s.lineTo(a,c);s.lineTo(-a,c);const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:5});g.translate(0,0,-(d-2*b)/2);return add(g,m,x,y,z)};
// ソファー席（向かい合わせのソファーとテーブル）
const seat=mat(0x9b1c2e,.55),back=mat(0x7a1423,.6),tableTop=mat(0xd9c7a3,.3),carpet=mat(0x22304a,.95);
box(14.4,.03,3.8,carpet,0,-.02,6.6);
for(const cx of[-4.6,-1.55,1.55,4.6]){
 for(const s of[-1,1]){const x=cx+s*.85;
  rbox(.55,.22,1.5,seat,x,.34,6.3);box(.5,.24,1.45,dark,x,.11,6.3);rbox(.16,.62,1.5,back,x+s*.34,.66,6.3);
  for(const z of[5.52,7.08])rbox(.66,.36,.1,back,x+s*.08,.42,z);
  for(const z of[5.95,6.65]){const c=add(new T.CylinderGeometry(.07,.07,.62,16),seat,x+s*.24,.9,z);c.rotation.x=Math.PI/2}
 }
 rbox(.62,.05,.85,tableTop,cx,.55,6.3);add(new T.CylinderGeometry(.05,.14,.53,20),chrome,cx,.27,6.3);
}
// ボール（直径21.8cm、指穴3か所）
const BR=.1092;
export const ball=add(new T.SphereGeometry(BR,96,64),gloss(0xffffff,{metalness:.15,roughness:.1,map:canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#101c6b';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){g.strokeStyle=['rgba(40,110,230,.35)','rgba(150,40,190,.3)','rgba(220,235,255,.12)'][i%3];g.lineWidth=4+Math.random()*26;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.bezierCurveTo(x+200,y-120,x+60,y+160,x+300,y+40);g.stroke()}})}),0,BR,.35);
ball.castShadow=true;
for(const[x,y]of[[-.22,.12],[.22,.12],[0,-.3]]){const n=new T.Vector3(x,y+.55,.75).normalize();const h=add(new T.CircleGeometry(.0135,24),mat(0x020204,.9),0,0,0,ball);h.position.copy(n).multiplyScalar(BR+.0006);h.lookAt(n.clone().multiplyScalar(2).add(ball.position))}

// ライトアップ: 光るマスキング、吊りモニター、鉄骨、電球
const neon=(c:number)=>mat(0x000000,1,0,{emissive:c});
const art=(seed:number)=>canvasTex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,`hsl(${seed},90%,62%)`);gr.addColorStop(1,`hsl(${seed+70},85%,40%)`);g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.35})`;g.beginPath();g.arc(Math.random()*w,Math.random()*h,3+Math.random()*26,0,7);g.fill()}});
const screenMat=(t:T.Texture)=>mat(0x000000,.4,0,{emissive:0xffffff,emissiveMap:t});
const screens:T.CanvasTexture[]=[];
const maskArt=screenMat(art(280));
for(let k=-3;k<=3;k++){
 box(1.86,.62,.03,maskArt,k*1.95,1.02,END-.34);
 const t=canvasTex(256,128,()=>{});screens.push(t);
 box(1.7,.68,.05,mat(0x08060f,.5),k*1.95,2.32,-15);box(1.62,.6,.01,screenMat(t),k*1.95,2.32,-14.96);
}
const steel=mat(0x6a5a8a,.4,.6,{emissive:0x2a0a45});
for(let z=-19;z<=3;z+=2.6){
 box(14.6,.05,.05,steel,0,3.05,z);
 for(let x=-7;x<7;x+=1){const d=box(.03,.36,.03,steel,x+.5,3.18,z);d.rotation.z=(Math.round(x)%2?1:-1)*.9}
 for(const x of[-5.8,-1.9,1.9,5.8])add(new T.SphereGeometry(.055,10,8),neon(z%2?0xff4fd8:0x6f7bff),x,2.98,z);
}
for(const s of[-1,1]){for(let z=-19;z<=8;z+=.55)add(new T.SphereGeometry(.03,8,6),neon(0xffc46b),s*7.14,2.62-Math.abs(Math.sin(z*1.4))*.1,z);
 box(.03,.03,-END,neon(s<0?0xff3fd0:0x4a6bff),s*.83,.012,END/2)}
for(const[x,z,c]of[[-4,-16,0xff3fd0],[4,-16,0x6a4bff],[-4,-5,0x6a4bff],[4,-5,0xff3fd0]]){const l=new T.PointLight(c,.9,11);l.position.set(x,2.2,z);S.add(l)}
// 投げたボールがレールを通って戻る
const retBall=ball.clone();retBall.visible=false;S.add(retBall);let retRun=0;const AIM=[[0,1.36,3.05],[0,.15,-5],42],look_=(n:string)=>(document.querySelector(`[data-v=${n}]`) as HTMLElement).click();
export function returnBall(){const id=++retRun,t0=performance.now();retBall.material=ball.material;retBall.visible=false;document.body.classList.add('returning');look_('ret');
 const roll=(now:number)=>{if(id!==retRun)return;const t=(now-t0)/1000-.6;
  if(t>=0){const k=Math.min(1,t/2.2),z=.75+1.19*(1-(1-k)*(1-k));retBall.visible=true;retBall.position.set(.975,.362,z);retBall.rotation.x=(z-.75)/.109}
  if(t<2.6)requestAnimationFrame(roll);else{document.body.classList.remove('returning');V.aim=AIM;if(!document.body.classList.contains('home'))look_('aim')}};
 requestAnimationFrame(roll)}
// 他のレーンの投球: 転がって当たった時にピンが倒れ、音が鳴る
let farHit:(()=>void)|null=null;
export const setFarHit=(f:()=>void)=>{farHit=f};
const lanePins=(k:number,fall:boolean)=>{let i=(k<0?k+3:k+2)*10;for(let row=0;row<4;row++)for(let j=0;j<=row;j++){const down=fall&&Math.random()<.75;
  dm.position.set(k*LP+(j-row/2)*.3048+(down?(Math.random()-.5)*.3:0),down?.06:0,HEAD-row*.264-(down?Math.random()*.25:0));dm.rotation.set(down?-1.3-Math.random()*.4:0,0,down?(Math.random()-.5)*2:0);dm.updateMatrix();deco.setMatrixAt(i++,dm.matrix)}
 deco.instanceMatrix.needsUpdate=true};
const busy:any={};
function farThrow(){if(document.body.dataset.q==='0')return;const k=[-3,-2,-1,1,2,3][Math.floor(Math.random()*6)];if(busy[k]||document.hidden)return;busy[k]=true;
 const b=add(ballGeo,balls[Math.floor(Math.random()*5)],k*LP,.108,0),x0=(Math.random()-.5)*.5,x1=(Math.random()-.5)*.35,dur=2.3+Math.random()*.9,t0=performance.now();
 const roll=(now:number):any=>{const u=Math.min(1,(now-t0)/1000/dur);b.position.set(k*LP+x0+(x1-x0)*u*u,.108,-.1+(HEAD+.15)*u);b.rotation.x=b.position.z/.108;
  if(u<1)return requestAnimationFrame(roll);S.remove(b);lanePins(k,true);if(farHit)farHit();setTimeout(()=>{lanePins(k,false);busy[k]=false},3000)};
 requestAnimationFrame(roll)}
setInterval(()=>{if(Math.random()<.45)farThrow()},1600);setTimeout(farThrow,800);
// 動くモニター広告
const ADS=['STRIKE CHANCE!','DRINK BAR OPEN','SHOES RENTAL','STRIKE X CUP','HAPPY HOUR','NICE SPARE!','JOIN THE LEAGUE'];
setInterval(()=>{if(document.hidden||document.body.dataset.q==='0')return;const s=performance.now()/1000;screens.forEach((t,i)=>{const g=(t.image as HTMLCanvasElement).getContext('2d'),n=Math.floor(s/5+i),hue=(n*67+s*25)%360;
 const gr=g.createLinearGradient(0,0,256,128);gr.addColorStop(0,`hsl(${hue},90%,58%)`);gr.addColorStop(1,`hsl(${hue+80},85%,32%)`);g.fillStyle=gr;g.fillRect(0,0,256,128);
 g.fillStyle='rgba(255,255,255,.3)';for(let j=0;j<8;j++){g.beginPath();g.arc((j*43+s*(20+j*5))%300-20,(j*37)%128,5+j*2,0,7);g.fill()}
 g.fillStyle='#fff';g.font='italic 900 34px sans-serif';g.textBaseline='middle';const text=ADS[n%ADS.length];g.fillText(text,256-((s*70+i*90)%(g.measureText(text).width+256)),64);t.needsUpdate=true})},120);
S.add(new T.HemisphereLight(0xc9a0ff,0x4a2030,.6));
for(const[z,tz]of[[1.5,-1],[HEAD+2,HEAD-.4]]){const l=new T.SpotLight(0xfff0d8,.9,12,.7,.6);l.position.set(.6,3.2,z);l.target.position.set(0,0,tz);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0002;S.add(l,l.target)}
for(let z=-3;z>-18;z-=5){const l=new T.PointLight(0xc88bff,.45,7);l.position.set(0,2.4,z);S.add(l)}

// ---- 高品質化 ----
// ボール: ロゴと指穴の縁
{const t=(ball.material as any).map,g=(t.image as HTMLCanvasElement).getContext('2d');g.textAlign='center';g.fillStyle='#e8c15a';g.font='italic 900 46px sans-serif';g.fillText('STRIKE X',256,215);g.font='bold 26px sans-serif';g.fillText('PRO SERIES  15',256,250);
 g.strokeStyle='#e8c15a';g.lineWidth=4;g.strokeRect(150,166,212,104);t.needsUpdate=true;
 const rim=mat(0xc9d2de,.15,.9);ball.children.slice().forEach((h:any)=>h.add(new T.Mesh(new T.TorusGeometry(.0142,.0018,10,32),rim)))}
// 返却装置: メッキの縁、通気口、台座
const trim=mat(0xe6ebf2,.12,1),vent=mat(0x101014,.6,.4);
for(const x of[-2.925,-.975,.975,2.925]){add(new T.TorusGeometry(.148,.011,12,64),trim,x,.388,.874);
 for(const s of[-1,1]){box(.008,.012,.5,trim,x+s*.201,.2,.55);for(let i=0;i<5;i++)box(.008,.09,.022,vent,x+s*.201,.1,.4+i*.06)}
 box(.46,.025,.72,vent,x,.012,.55);box(.34,.015,.02,trim,x,.21,.875)}
// ソファー: 金色の縁取りと脚
const gold=mat(0xd8a84a,.2,.9);
for(const cx of[-4.6,-1.55,1.55,4.6])for(const s of[-1,1]){const x=cx+s*.85;
 box(.012,.014,1.36,gold,x-s*.268,.45,6.3);box(.012,.014,1.36,gold,x+s*.27,.965,6.3);
 for(const dx of[-.2,.2])for(const dz of[-.6,.6])add(new T.CylinderGeometry(.022,.015,.07,12),trim,x+dx,.02,6.3+dz)}
// 返却装置の細部: 口の内側の縁、上面の送風口、操作ボタン、レールの支え
const rub=mat(0x050507,.9),led=mat(0x000000,1,0,{emissive:0x35d0ff});
for(const x of[-2.925,-.975,.975,2.925]){
 add(new T.TorusGeometry(.136,.006,10,64),rub,x,.388,.872);
 add(new T.CylinderGeometry(.085,.095,.02,40),vent,x,.598,.55);
 for(let i=-3;i<=3;i++)box(Math.sqrt(1-(i/4)**2)*.15,.006,.008,trim,x,.611,.55+i*.022);
 for(const[dx,c]of[[-.05,led],[0,trim],[.05,redMat]] as [number,any][]){const b=add(new T.CylinderGeometry(.012,.012,.012,16),c,x+dx,.6,.8)}
 for(const z of[1.25,1.75,2.2]){box(.29,.014,.03,dark,x,.253,z);for(const s of[-1,1])box(.012,.11,.014,dark,x+s*.138,.305,z)}
 box(.06,.25,.06,chrome,x,.125,1.25);box(.22,.02,.16,dark,x,.01,1.25);
}
// ピット奥のカーテン
const curtain=mat(0x0c0a14,.95),fold=new T.CylinderGeometry(.04,.04,.55,10);
const cur=new T.InstancedMesh(fold,curtain,7*16);S.add(cur);{const o=new T.Object3D();let n=0;for(let k=-3;k<=3;k++)for(let i=0;i<16;i++){o.position.set(k*LP+(i-7.5)*.07,.27,END-.34+(i%2)*.025);o.updateMatrix();cur.setMatrixAt(n++,o.matrix)}}
// 席の後ろのスコア端末と、テーブルの飲み物
const screen=mat(0x000000,.2,0,{emissive:0x2a6cff});
for(const x of[-3.1,0,3.1]){box(.36,.03,.3,dark,x,.015,5);add(new T.CylinderGeometry(.03,.045,.9,20),chrome,x,.46,5);
 const m=add(new T.BoxGeometry(.46,.3,.035),dark,x,1,5);m.rotation.x=-.3;add(new T.PlaneGeometry(.41,.25),screen,0,0,.019,m)}
for(const cx of[-4.6,-1.55,1.55,4.6])for(const[dx,dz,c]of[[-.16,-.2,0xc3141c],[.14,.18,0xe8a21a]]){
 add(new T.CylinderGeometry(.04,.032,.11,20),gloss(c),cx+dx,.63,6.3+dz);const s=add(new T.CylinderGeometry(.004,.004,.1,8),trim,cx+dx+.012,.72,6.3+dz);s.rotation.z=-.25}
// 会場の映り込み: 一度だけ周囲を撮影して光沢面に使う
{const rt=new T.WebGLCubeRenderTarget(256);const cube=new T.CubeCamera(.1,60,rt);cube.position.set(0,.7,-7);ball.visible=false;cube.update(R,S);ball.visible=true;
 const refl=new T.PMREMGenerator(R).fromCubemap(rt.texture).texture;
 for(const m of[ball.material,pinMat,lane,trim,hoodMat,chrome]){(m as any).envMap=refl;(m as any).envMapIntensity=m===lane?.9:1.25;m.needsUpdate=true}}
// ピンセッター: バーが払い、台がピンをゆっくり降ろす
const sweeper=box(1.04,.09,.07,mat(0x222733,.35,.8),0,.9,HEAD+.35),deck=box(1.06,.05,1.02,mat(0x2b3242,.4,.7),0,.9,HEAD-.4);sweeper.visible=deck.visible=false;
let setRun=0,setList:any[]=[];
const ease=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
export function cancelSet(){setRun++;sweeper.visible=deck.visible=false;setList.forEach(([m,y])=>{m.position.y=y;m.visible=true});setList=[]}
export function setPins(list:any[]){cancelSet();const id=setRun,t0=performance.now();setList=list.map(m=>[m,m.position.y]);list.forEach(m=>m.visible=false);
 const step=(now:number):any=>{if(id!==setRun)return;const t=(now-t0)/1000;
  sweeper.visible=t<1.3;sweeper.position.set(0,.9-.8*ease(t/.35)+.8*ease((t-.95)/.35),HEAD+.35+(END-HEAD-.35)*ease((t-.35)/.55));
  const lift=1-ease((t-1)/1.2);deck.visible=t>.9&&t<2.7;
  setList.forEach(([m,y])=>{m.visible=t>.95;m.position.y=y+.75*lift});deck.position.y=.43+.75*(t<2.2?lift:ease((t-2.2)/.5));
  if(t<2.7)requestAnimationFrame(step);else cancelSet()};
 requestAnimationFrame(step)}
// 投球: ボールを後ろに引き、低く振り出して少し浮いた位置で放す
let swingId=0;
export function cancelSwing(){swingId++}
export function swing(x:number,done:()=>void){cancelSwing();const id=swingId,t0=performance.now();
 const step=(now:number):any=>{if(id!==swingId)return;const t=(now-t0)/1000;
  if(t<.55){const k=ease(t/.55);ball.position.set(x,.55+.3*k,1+.75*k)}
  else{const k=Math.pow(Math.min(1,(t-.55)/.45),1.7),m=1-k;ball.position.set(x,m*m*.85+2*m*k*.02+k*k*.34,m*m*1.75+2*m*k*1.15+k*k*.35)}
  ball.rotation.x=-t*3;if(t<1)requestAnimationFrame(step);else done()};
 requestAnimationFrame(step)}

const wallTex=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#f4f1ea';g.fillRect(0,0,w,h);g.fillStyle='#d9342b';for(let x=-h;x<w;x+=36){g.beginPath();g.moveTo(x,h);g.lineTo(x+18,h);g.lineTo(x+18+h,0);g.lineTo(x+h,0);g.fill()}});
const wallGroup=new T.Group();S.add(wallGroup);
export function showWalls(list:number[][]){wallGroup.children.slice().forEach((o:any)=>{wallGroup.remove(o);o.geometry.dispose()});const m=mat(0xffffff,.35,0,{map:wallTex,emissive:0x333333});
 list.forEach(([x,z,w])=>{const o=add(new T.BoxGeometry(w,.3,.08),m,x,.15,z,wallGroup);o.castShadow=true})}
// 画質4段階: 軽量 / 標準 / 高 / 最高
export function setQuality(n:number){qual=n;document.body.dataset.q=String(n);S.traverse((l:any)=>{if(l.isSpotLight){l.castShadow=n>=2;const s=n>=3?2048:1024;if(l.shadow.mapSize.x!==s){l.shadow.mapSize.set(s,s);if(l.shadow.map){l.shadow.map.dispose();l.shadow.map=null}}}if(l.isPointLight)l.visible=n>=1});resize()}
// カメラ: [位置, 注視点, 横画面の画角]
export const V={aim:[[0,1.36,3.05],[0,.15,-5],42],ret:[[.25,1.2,3.1],[.95,.3,1.2],44],pins:[[0,.9,HEAD+2.3],[0,.12,HEAD-.4],38],home:[[2.4,3,9.2],[-1.2,-.3,.5],60],side:[[4.5,2.8,3.5],[-.5,0,-10],55]};
export let v='aim',yaw=0,pitch=0,zoom=1,high=true;
const pos=new T.Vector3(...V.aim[0] as number[]),look=new T.Vector3(...V.aim[1] as number[]);
let qual=2;
function resize(){const W=innerWidth,H=innerHeight;R.setPixelRatio([.7,1,Math.min(devicePixelRatio,1.5),Math.min(devicePixelRatio,2)][qual]);R.setSize(W,H);cam.aspect=W/H;cam.updateProjectionMatrix()}
addEventListener('resize',resize);addEventListener('load',resize);resize();
document.querySelectorAll('[data-v]').forEach(b=>(b as HTMLElement).onclick=()=>{v=(b as HTMLElement).dataset.v;yaw=pitch=0;zoom=1;document.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
const q=document.getElementById('q');q.onclick=()=>{high=!high;q.setAttribute('aria-pressed',String(high));S.traverse(o=>{if((o as any).isSpotLight)o.castShadow=high});resize()};
const pts=new Map(),el=R.domElement,clamp=T.MathUtils.clamp;
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY])};
el.onpointerup=el.onpointercancel=e=>pts.delete(e.pointerId);
el.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;
 if(pts.size===2){const o=[...pts].find(a=>a[0]!==e.pointerId)[1];zoom=clamp(zoom*Math.hypot(p[0]-o[0],p[1]-o[1])/Math.max(1,Math.hypot(e.clientX-o[0],e.clientY-o[1])),.4,1.6)}
 else{yaw=clamp(yaw+(e.clientX-p[0])*.003,-.7,.7);pitch=clamp(pitch+(e.clientY-p[1])*.002,-.2,.4)}
 pts.set(e.pointerId,[e.clientX,e.clientY])};
el.onwheel=e=>{zoom=clamp(zoom*(1+e.deltaY*.001),.4,1.6)};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock=new T.Clock(),up=new T.Vector3(0,1,0);
R.setAnimationLoop(()=>{
 const dt=Math.min(clock.getDelta(),.05),k=calm?1:1-Math.exp(-4*dt);tick&&tick(dt);playerAvatar.update(dt);const[p,l,f]=V[v] as [number[],number[],number];
 if(v==='home'&&!calm)yaw=Math.sin(performance.now()*.00015)*.1;
 const to=new T.Vector3(...p).sub(new T.Vector3(...l)).applyAxisAngle(up,yaw);to.y+=pitch*to.length()*.5;to.add(new T.Vector3(...l));
 pos.lerp(to,k);look.lerp(new T.Vector3(...l),k);cam.position.copy(pos);cam.lookAt(look);
 const fov=(cam.aspect<1?Math.min(75,f*1.45):f)*zoom;if(Math.abs(cam.fov-fov)>.01){cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()}
 guide.scale.x=document.body.classList.contains('home')?0:1;R.render(S,cam)});
