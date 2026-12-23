// rolls: 各投球で倒した本数。fresh: 次の投球でピンを10本並べ直すか
export interface Frame{marks:string[];total:number|null;split?:number}
export function score(rolls:number[],flags:string[]=[]){
 let i=0,total=0,done=false,fresh=true,frame=0;const frames:Frame[]=[];
 const mark=(n:number)=>n===0?'-':String(n);
 for(let f=0;f<10&&i<rolls.length;f++){
  frame=f;const a=rolls[i],b=rolls[i+1],c=rolls[i+2];let marks,pts=null,used;
  if(f<9){
   if(a===10){marks=['X'];used=1;if(c!==undefined)pts=10+b+c}
   else if(b===undefined){marks=[mark(a)];used=1;fresh=false}
   else{used=2;const sp=a+b===10;marks=[mark(a),sp?'/':mark(b)];if(!sp)pts=a+b;else if(c!==undefined)pts=10+c}
   if(used===2||a===10){fresh=true;frame=f+1}
  }else{
   used=rolls.length-i;const bonus=a===10||a+b===10,need=b!==undefined&&bonus?3:2;
   marks=[a===10?'X':mark(a)];
   if(b!==undefined)marks.push(a===10?(b===10?'X':mark(b)):a+b===10?'/':mark(b));
   if(c!==undefined)marks.push(c===10&&(b===10||a+b===10)?'X':a===10&&b<10&&b+c===10?'/':mark(c));
   done=used>=need;if(done)pts=a+b+(c||0);
   fresh=b===undefined?a===10:(a===10?b===10:a+b===10);
  }
  if(pts!==null&&(f===0||frames[f-1].total!==null))total+=pts;else pts=null;
  frames.push({marks,total:pts===null?null:total});i+=used;
 }
 let k=0;for(const f of frames)f.marks.forEach((m,j)=>{if(flags[k]==='G'&&m==='-')f.marks[j]='G';if(flags[k]==='S')f.split=j;k++});
 return{frames,total,frame,fresh,done}
}
