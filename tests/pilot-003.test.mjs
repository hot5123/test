import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {execute} from '../src/tracker.mjs';

const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));

function db(t) {
  const dir = mkdtempSync(join(tmpdir(), 'codex-pilot-003-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  return join(dir, 'db.json');
}

function run(dbPath, ...args) {
  return spawnSync(process.execPath, [cli, dbPath, ...args], {encoding: 'utf8'});
}

test('stats returns zeros for missing database', t => {
  assert.deepEqual(execute(['stats'], db(t)), {total: 0, pending: 0, completed: 0});
});

test('stats returns integer totals for mixed statuses', t => {
  const p = db(t);
  execute(['add', 'Alpha'], p);
  execute(['add', 'Beta'], p);
  execute(['add', 'Gamma'], p);
  execute(['done', '2'], p);
  assert.deepEqual(execute(['stats'], p), {total: 3, pending: 2, completed: 1});
});

test('stats rejects corrupt bytes and preserves database bytes', t => {
  const p = db(t);
  const bytes = Buffer.from([0xff, 0xfe, 0x00, 0x61]);
  writeFileSync(p, bytes);
  assert.throws(() => execute(['stats'], p), /Invalid database: expected UTF-8 JSON/);
  assert.deepEqual(readFileSync(p), bytes);
});

test('stats with extra arguments is rejected and does not write', t => {
  const p = db(t);
  execute(['add', 'Alpha'], p);
  const before = readFileSync(p);
  assert.throws(() => execute(['stats', 'extra'], p), /Expected list, stats, add <title> or done <id>/);
  assert.deepEqual(readFileSync(p), before);
});

test('CLI stats prints JSON in subprocess', t => {
  const p = db(t);
  execute(['add', 'Alpha'], p);
  execute(['add', 'Beta'], p);
  execute(['done', '1'], p);
  const child = run(p, 'stats');
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(JSON.parse(child.stdout), {total: 2, pending: 1, completed: 1});
});
