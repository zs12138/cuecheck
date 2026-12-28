import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit} from './audit.mjs';

const fixture=()=>JSON.parse(readFileSync(new URL('./example.json',import.meta.url)));
test('a muted original returns underneath a separate bed',()=>{
  const x=fixture(), before=structuredClone(x);
  assert.deepEqual(audit(x).review,[[5100,5300]]);
  assert.deepEqual(x,before);
  x.mutes.push([5100,5300]);
  assert.equal(audit(x).ticks,0);
});
test('an internal mute splits a finding and adjacent masks join',()=>{
  const x=fixture();
  x.mutes.push([5200,5250],[5150,5200],[5160,5210]);
  assert.deepEqual(audit(x).review,[[5100,5150],[5250,5300]]);
});
test('two sources, one output interval counted once',()=>{
  const x=fixture();
  x.withheld.push({source:'B',input:[1500,1700]});
  assert.equal(audit(x).placements.filter(p=>p.remaining.length).length,2);
  assert.equal(audit(x).ticks,200);
});
test('a boundary touch and an intersecting partial take',()=>{
  const x=fixture();
  x.mutes=[];
  x.withheld=[{source:'A',input:[1400,1600]}];
  assert.deepEqual(audit(x).review,[[1400,1600]]);
  x.withheld[0].input[1]++;
  assert.deepEqual(audit(x).review,[[1400,1601],[5000,5001]]);
});
test('large products remain exact at the safe integer limit',()=>{
  const n=Number.MAX_SAFE_INTEGER;
  const plan={complete:true,clips:[{id:'main',source:'A',input:[0,n],output:[0,n-1]}],
    withheld:[{source:'A',input:[n-2,n-1]}],mutes:[]};
  assert.deepEqual(audit(plan).review,[[n-3,n-1]]);
});
test('unsupported or ambiguous metadata stops review',()=>{
  for (const change of [
    x=>x.complete=false,x=>x.clips[0].effect='reverb',x=>x.clips[0].output.reverse(),
    x=>x.clips[0].id='bed',x=>x.withheld[0].source='C',x=>x.mutes.push([0,1.1]),
    x=>x.mutes.push([0,0]), x=>x.mutes.push([-1,1]), x=>x.clips=[],
    x=>x.withheld=[],x=>x.clips[0].input[1]=2**53,x=>delete x.mutes
  ]) {
    const x=fixture();
    change(x);
    assert.throws(()=>audit(x));
  }
});
test('exhaustive small-grid oracle checks each output cell by cross multiplication',()=>{
  let cases=0;
  for(let n=1;n<=9;n++) for(let d=1;d<=9;d++)
  for(let a=0;a<n;a++) for(let b=a+1;b<=n;b++)
  for(let m=0;m<=d;m++) {
    const plan={complete:true,clips:[{id:'x',source:'A',input:[7,n+7],output:[3,d+3]}],
      withheld:[{source:'A',input:[7+a,7+b]}],mutes:m===d?[]:[[3+m,4+m]]};
    const expected=Array.from({length:d},(_,i)=>i).filter(i=>i!==m && i*n<b*d && (i+1)*n>a*d);
    const {review,ticks}=audit(plan);
    const actual=review.flatMap(([s,e])=>Array.from({length:e-s},(_,i)=>i+s-3));
    assert.deepEqual(actual,expected);
    assert.equal(ticks,expected.length);
    cases++;
  }
  assert.equal(cases,8910);
});
