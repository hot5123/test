import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const expected = {"AGENTS.md": "e561c64feababff726eceb5c673d0ab66419420463603261128685a3ab8b7402", "GOAL.md": "5cedfea77f9dec60963853025ec2defc39f51478320d4e29d9e127c6a7663b0a", "tests/acceptance.test.mjs": "20501d3e9e7c85eec1fcc3d2fc8c90b399e8247a9d3111e959178e8f683704f4"};
for (const [path,digest] of Object.entries(expected)) {
  const actual=createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex');
  if(actual!==digest){console.error('PROTECTED_FILE_CHANGED: '+path);process.exit(1);}
}
const r=spawnSync(process.execPath,['--test','tests/acceptance.test.mjs'],{cwd:new URL('.',import.meta.url),stdio:'inherit'});
console.log(r.status===0?'PASS':'FAIL');process.exitCode=r.status===0?0:1;
