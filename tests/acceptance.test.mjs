import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {execute} from '../src/tracker.mjs';
const cli=fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
function db(t){const dir=mkdtempSync(join(tmpdir(),'codex-pilot-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'db.json');}
function run(p,...args){return spawnSync(process.execPath,[cli,p,...args],{encoding:'utf8'});}
test('empty list',t=>assert.deepEqual(execute(['list'],db(t)),[]));
test('add trims and assigns increasing IDs',t=>{const p=db(t);assert.deepEqual(execute(['add','  Alpha  '],p),{id:1,title:'Alpha',done:false});assert.deepEqual(execute(['add','Beta'],p),{id:2,title:'Beta',done:false});assert.deepEqual(execute(['list'],p).map(x=>x.id),[1,2]);});
test('complete is durable and idempotent',t=>{const p=db(t);execute(['add','Alpha'],p);const a=execute(['done','1'],p);assert.deepEqual(a,{id:1,title:'Alpha',done:true});assert.deepEqual(execute(['done','1'],p),a);assert.deepEqual(execute(['list'],p),[a]);});
test('invalid commands never change database',t=>{const p=db(t);execute(['add','Alpha'],p);const before=readFileSync(p);for(const args of [['add',' '],['add'],['add','a','b'],['done'],['done','0'],['done','1.5'],['done','99'],['list','extra'],['bogus']]){assert.throws(()=>execute(args,p));assert.deepEqual(readFileSync(p),before);}});
test('corrupt data rejected and preserved',t=>{const p=db(t);writeFileSync(p,'{broken');assert.throws(()=>execute(['list'],p));assert.throws(()=>execute(['add','Alpha'],p));assert.equal(readFileSync(p,'utf8'),'{broken');});
test('CLI persists across real separate processes',t=>{const p=db(t);const a=run(p,'add','Alpha');assert.equal(a.status,0,a.stderr);assert.equal(JSON.parse(a.stdout).id,1);const b=run(p,'done','1');assert.equal(b.status,0,b.stderr);assert.equal(JSON.parse(b.stdout).done,true);const c=run(p,'list');assert.equal(c.status,0,c.stderr);assert.deepEqual(JSON.parse(c.stdout),[{id:1,title:'Alpha',done:true}]);});
test('CLI reports invalid input with nonzero exit',t=>{const p=db(t);const a=run(p,'done','0');assert.equal(a.status,1);assert.ok(a.stderr.trim());});
