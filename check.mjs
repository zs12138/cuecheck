import {readFileSync} from 'node:fs';
import {audit} from './audit.mjs';
try {
  const result=audit(JSON.parse(readFileSync(process.argv[2]??'example.json','utf8')));
  console.log(JSON.stringify(result,null,2));
  console.log('Modeled placements only. Check the final render and permissions independently.');
  process.exitCode=result.ticks?1:0;
} catch (e) {
  console.error('Manual review required. '+e.message);
  process.exitCode=2;
}
