const LW=1.0541,HEAD=-18.29,END=HEAD-.87,GW=.235,BR=.1092;
const PROF=[[.026,0],[.038,.02],[.056,.07],[.0605,.114],[.054,.16],[.036,.21],[.023,.265],[.0325,.335],[.018,.377]];
export function createSim(R:any,opt:()=>any=()=>({})){
 const world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/240;
 const fixed=(hx,hy,hz,x,y,z)=>world.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(.3).setRestitution(.3));
 fixed(LW/2,.1,(4.57-END)/2,0,-.1,(END+4.57)/2).setRestitution(.05);
 world.colliders.forEach(c=>c.setRestitutionCombineRule(R.CoefficientCombineRule.Min));
 for(const s of[-1,1]){fixed(GW/2,.05,-END/2,s*(LW+GW)/2,-.115,END/2);fixed(.05,.3,-END/2+.5,s*(LW/2+GW+.05),.1,END/2-.5)}
 fixed(1,.6,.05,0,0,END-.55);fixed(1,.05,.4,0,-.65,END-.3);
 const hull=[];for(const[r,y]of PROF)for(let i=0;i<16;i++){const a=i*Math.PI/8;hull.push(r*Math.cos(a),y,r*Math.sin(a))}
 let walls:any[]=[],rails:any[]=[],gut=false,pins=[],ball=null,bc=null,t=0,calm=0;
 function rack(){walls.forEach(c=>world.removeCollider(c,false));walls=[];
  pins.forEach(p=>world.removeRigidBody(p));pins=[];
  for(let row=0;row<4;row++)for(let i=0;i<=row;i++){const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((i-row/2)*.3048,.001,HEAD-row*.264).setCcdEnabled(true));
   world.createCollider(R.ColliderDesc.convexHull(new Float32Array(hull)).setMass(1.53).setFriction(.25).setRestitution(.6),b);b.sleep();pins.push(b)}
  if(ball)world.removeRigidBody(ball);ball=null}
 // x: 投球位置(m) angle: 度(+右) speed: m/s spin: -1〜1(+右に曲がる)
 function throwBall(x,angle,speed,spin){
  const a=angle*Math.PI/180,vx=Math.sin(a)*speed,vz=-Math.cos(a)*speed;
  ball=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,.34,.35).setLinvel(vx,.3,vz).setAngvel({x:.5*vz/BR,y:0,z:-spin*30}).setCcdEnabled(true));
  bc=world.createCollider(R.ColliderDesc.ball(BR).setMass((opt().lb||15)*.4536).setFriction(.04).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(.5),ball);t=calm=0;gut=false;
  rails.forEach(c=>world.removeCollider(c,false));rails=opt().bumper?[-1,1].map(s=>fixed(.02,.12,-END/2,s*(LW/2+.02),.1,END/2)):[];}
 // 戻り値: trueで静止（判定完了）
 function step(){
  if(!ball)return false;
  bc.setFriction(ball.translation().z>-(opt().oil||12)?.04:.2); // 手前はオイル、奥は乾いたレーン
  world.step();t+=world.timestep;
  {const q=ball.translation();if(q.z>HEAD&&Math.abs(q.x)>LW/2)gut=true}
  {const p=ball.translation();if(p.z<END+.05){ball.setTranslation({x:p.x,y:-.45,z:END-.25},true);ball.setLinvel({x:0,y:0,z:0},true);ball.setAngvel({x:0,y:0,z:0},true)}} // 奥まで届いた球はピットへ
  const b=ball.translation(),v=ball.linvel(),speed=o=>Math.hypot(o.x,o.y,o.z);
  const gone=b.z<END||b.y<-.3||speed(v)<.05;
  const still=pins.every(p=>p.translation().y<-.2||(speed(p.linvel())<.04&&speed(p.angvel())<.3));
  calm=gone&&still?calm+world.timestep:0;
  return calm>1||t>14}
 const down=()=>pins.filter(p=>{const q=p.rotation(),c=p.translation();return 1-2*(q.x*q.x+q.z*q.z)<.9||c.y<-.05}).length;
 rack();
 function sweep(){const out=[];pins.forEach((p,i)=>{const q=p.rotation(),c=p.translation();if(1-2*(q.x*q.x+q.z*q.z)<.9||c.y<-.05){world.removeRigidBody(p);out.push(i)}else{p.setLinvel({x:0,y:0,z:0},false);p.setAngvel({x:0,y:0,z:0},false)}});pins=pins.filter((_,i)=>!out.includes(i));if(ball)world.removeRigidBody(ball);ball=null;return out}
 const save=()=>pins.map(p=>{const t=p.translation(),q=p.rotation();return[t.x,t.y,t.z,q.x,q.y,q.z,q.w]});
 function load(st:number[][]){rack();pins.splice(st.length).forEach(p=>world.removeRigidBody(p));st.forEach(([x,y,z,a,b,c,d],i)=>{pins[i].setTranslation({x,y,z},false);pins[i].setRotation({x:a,y:b,z:c,w:d},false)})}
 // スプリット: 1番ピンが倒れ、残ったピンの列に隙間がある
 // かべよけ: 指定のピンと壁だけを置く
 function setStage(spots:number[],ws:number[][]){rack();pins.forEach((p,i)=>{if(!spots.includes(i))world.removeRigidBody(p)});pins=pins.filter((_,i)=>spots.includes(i));walls=ws.map(([x,z,h])=>fixed(h,.15,.04,x,.15,z))}
 const split=()=>{const st=pins.filter(p=>{const q=p.rotation(),c=p.translation();return 1-2*(q.x*q.x+q.z*q.z)>=.9&&c.y>-.05}).map(p=>p.translation());
  if(st.some(c=>Math.abs(c.x)<.07&&Math.abs(c.z-HEAD)<.1))return false;const cols=st.map(c=>Math.round(c.x/.1524)).sort((a,b)=>a-b);return cols.some((c,i)=>i>0&&c-cols[i-1]>1)};
 return{setStage,split,get gutter(){return gut},save,load,sweep,rack,throwBall,step,down,get pins(){return pins},get ball(){return ball}}
}

