import {execFileSync, spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, writeFileSync, readFileSync, copyFileSync, readdirSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';

const names = {replay:'replay crossfade', rounding:'outward rounding', mix:'mix coverage', limits:'review boundary'};
const home = mkdtempSync(resolve('.build-'));
const path = (...parts) => join(home,...parts);
const env = {HOME:home,USERPROFILE:home,GROK_HOME:path('sandbox'),PATH:process.env.PATH,
  TEMP:home,TMP:home, SystemRoot:process.env.SystemRoot};
const bin = name => resolve('node_modules/@knolo',name,'bin', name==='cli'?'knolo.mjs':'knolo-'+name+'.mjs');
const run = (name,...args) => execFileSync(process.execPath,[bin(name),...args],{env,cwd:home,encoding:'utf8',timeout:30000});
const json = file => JSON.parse(readFileSync(file,'utf8'));
const write = (file,data) => writeFileSync(file,JSON.stringify(data,null,2)+'\n');
for (const key of Object.keys(names)) {
  mkdirSync(path('skills',key),{recursive:true});
  copyFileSync(resolve('notes',key,'SKILL.md'),path('skills',key,'SKILL.md'));
}
mkdirSync(path('managed'));
const conf = path('config.json');
run('box','init','--config',conf,'--skills',path('skills'),'--managed-skills',path('managed'),'--agent','publisher');
run('box','build','--config',conf);
const out=path('proof');
mkdirSync(out);
run('box','export','--config',conf,'--out',out,'--license','Apache-2.0');
const dir=path('.knolo','box');
const [mount]=json(join(dir,'knolo-mcp-shared.json')).mounts;
const server = path('server.json');
const {id,sha256,stateRoot,policyPath,principal}=mount;
const image=join(out,'skills.v5');
const auditDir=path('receipts');
mkdirSync(auditDir);
write(server,{agentId:'publisher',auditDir,mounts:[{id,path:image,sha256,stateRoot,policyPath,principal,agents:['publisher']}]});
const child=spawn(process.execPath,[bin('mcp'),'--config',server],{cwd:home,env,stdio:['pipe','pipe','inherit']});
const incoming=createInterface({input:child.stdout})[Symbol.asyncIterator]();
let seq=0;
async function request(method,params,notify=false) {
  const id=notify?undefined:++seq;
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  if (notify) return;
  while(true) {
    const {done,value}=await incoming.next();
    assert(!done,'MCP server closed unexpectedly');
    const reply=JSON.parse(value);
    if(reply.id!==id) continue;
    assert(!reply.error,JSON.stringify(reply.error));
    assert(!reply.result.isError,JSON.stringify(reply.result.content));
    return reply.result;
  }
}
const timer=setTimeout(()=>child.kill(),60000);
try {
  await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'cuecheck',version:'1.0.0'}});
  await request('notifications/initialized',{},true);
  for (const [key,query] of Object.entries(names)) {
    const response=await request('tools/call',{name:'knolo_search',arguments:{query,limit:3}});
    const result=response.structuredContent;
    const hit=result.hits[0];
    assert.equal(hit?.match,'all',query);
    assert(hit.excerpt.startsWith('source: skills/'+key+'/SKILL.md\n'));
    assert.equal(hit.stateRoot,stateRoot);
    const bundle=join(out,key+'.json');
    run('cli','receipt','export',hit.receiptId,'--config',server,'--out',bundle,'--redact');
    for(const op of ['verify','cite']) {
      const output=run('cli','receipt',op,bundle,'--pack',image);
      writeFileSync(join(out,key+'.'+op+'.txt'),output);
    }
    console.log(key,hit.objectId);
  }
  write(join(out,'pin.json'),{sha256,stateRoot});
  copyFileSync(policyPath,join(out,'policy.json'));
  const dest=resolve('proof');
  mkdirSync(dest,{recursive:true});
  for(const f of readdirSync(out)) {
    if(f!=='export-report.json') copyFileSync(join(out,f),join(dest,f));
  }
} finally {
  clearTimeout(timer);
  child.stdin.end();
  child.kill();
}
