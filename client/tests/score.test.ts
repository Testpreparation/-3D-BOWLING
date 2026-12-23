import {test} from 'vitest';
import assert from 'node:assert';
import {score} from '../src/bowling/ScoreCalculator';
const n=(k:number,v:number)=>Array<number>(k).fill(v);
const T=(r:number[],t:number,done=true)=>{const s=score(r);assert.strictEqual(s.total,t,r.join());assert.strictEqual(s.done,done,r.join())};
const nines:number[]=[].concat(...Array(10).fill([9,0]));
test('10フレームのスコア計算',()=>{
T(n(12,10),300);T(n(20,0),0);T(nines,90);T(n(21,5),150);
T([10,3,4,...n(16,0)],24);T([5,5,3,...n(17,0)],16);
T([...n(18,0),10,10,10],30);T([...n(18,0),7,3,5],15);T([...n(18,0),3,4],7);
T([10],0,false);T([...n(18,0),10,3],0,false);
assert.deepStrictEqual(score([...n(18,0),10,3,7]).frames[9].marks,['X','3','/']);
assert.strictEqual(score([...n(18,0),10,3]).fresh,false);
assert.strictEqual(score([...n(18,0),7,3]).fresh,true);
assert.strictEqual(score([4]).fresh,false);assert.strictEqual(score([4,6]).fresh,true);
});
test('G とスプリットの表記',()=>{
 assert.deepStrictEqual(score([0,0],['G']).frames[0].marks,['G','-']);
 assert.strictEqual(score([8,1],['S']).frames[0].split,0);
});
