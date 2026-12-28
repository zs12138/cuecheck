import {readFileSync, writeFileSync} from 'node:fs';
const read=name=>readFileSync(name,'utf8');
const embedded=Object.fromEntries(['replay','rounding','mix','limits'].map(key=>[key,{
  note:read('notes/'+key+'/SKILL.md'),
  verification:JSON.parse(read('proof/'+key+'.verify.txt')),
  citation:JSON.parse(read('proof/'+key+'.cite.txt'))
}]));
const literal=value=>JSON.stringify(value).replaceAll('<','\\u003c');
writeFileSync('demo.html',read('layout.html')
  .replace('/*AUDIT*/',()=>read('audit.mjs').replace('export function audit','function audit'))
  .replace('/*DATA*/',()=>'const plan='+literal(JSON.parse(read('example.json')))+', cards='+literal(embedded)+';'));
