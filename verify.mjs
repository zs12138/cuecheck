import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const read=file=>JSON.parse(readFileSync('proof/'+file,'utf8'));
const pin=read('pin.json');
const image='proof/skills.v5';
assert.equal(createHash('sha256').update(readFileSync(image)).digest('hex'),pin.sha256);
const objects=new Set();
for(const [rule,query] of Object.entries({replay:'replay crossfade',rounding:'outward rounding',mix:'mix coverage',limits:'review boundary'})) {
  const file=rule+'.json';
  const {receipt,redacted}=read(file);
  assert.equal(receipt.query,query);
  assert.equal(receipt.match,'all');
  assert.equal(receipt.hitCount,1);
  assert.equal(redacted.caller,true);
  objects.add(receipt.queryResult.hits[0].objectId);
  for (const op of ['verify','cite']) {
    const result=JSON.parse(execFileSync(process.execPath,['node_modules/@knolo/cli/bin/knolo.mjs',
      'receipt',op,'proof/'+file,'--pack',image],{encoding:'utf8', timeout:30000}));
    assert.deepEqual(result,read(rule+'.'+op+'.txt'));
    if(op==='verify'){
      assert.equal(result.ok,true);
      assert.equal(result.decision,'allow');
      assert.equal(result.byteSha256,pin.sha256);
      assert.equal(result.stateRoot,pin.stateRoot);
    }
  }
  console.log('Verified and cited',query, receipt.receiptId);
}
assert.equal(objects.size,4);
