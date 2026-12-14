import { randomUUID } from 'node:crypto';
import { openSync, closeSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

function loadTasks(dbPath) {
  let bytes;
  try {
    bytes = readFileSync(dbPath);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  let tasks;
  try {
    tasks = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch (cause) {
    throw new Error('Invalid database: expected UTF-8 JSON', { cause });
  }

  if (!Array.isArray(tasks)) throw new Error('Expected a JSON array of tasks');
  const ids = new Set();
  for (const task of tasks) {
    if (!Number.isSafeInteger(task?.id) || task.id <= 0 || ids.has(task.id) ||
        typeof task.title !== 'string' || !task.title.trim() || typeof task.done !== 'boolean') {
      throw new Error('Invalid task or duplicate ID in database');
    }
    ids.add(task.id);
  }
  return tasks.sort((a, b) => a.id - b.id);
}

function saveTasks(dbPath, tasks) {
  // Replace the database only after the entire new file has been written.
  const temp = join(dirname(dbPath), `.${randomUUID()}.tmp`);
  const fd = openSync(temp, 'wx', 0o600);
  try {
    try {
      writeFileSync(fd, JSON.stringify(tasks) + '\n');
    } finally {
      closeSync(fd);
    }
    renameSync(temp, dbPath);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
}

export function execute(args, dbPath) {
  if (typeof dbPath !== 'string' || !dbPath.trim()) throw new Error('Database path required');
  if (!Array.isArray(args)) throw new Error('Expected an array of arguments');
  const [command, value] = args;
  if (command === 'list' && args.length === 1) return loadTasks(dbPath);

  if (command === 'stats' && args.length === 1) {
    const tasks = loadTasks(dbPath);
    let completed = 0;
    for (const task of tasks) {
      if (task.done) completed += 1;
    }
    const total = tasks.length;
    return { total, pending: total - completed, completed };
  }

  if (command === 'add' && args.length === 2) {
    if (typeof value !== 'string' || !value.trim()) throw new Error('A non-empty title is required');
    const tasks = loadTasks(dbPath);
    const id = (tasks.at(-1)?.id ?? 0) + 1;
    if (!Number.isSafeInteger(id)) throw new Error('No safe task IDs left');
    const task = { id, title: value.trim(), done: false };
    tasks.push(task);
    saveTasks(dbPath, tasks);
    return task;
  }

  if (command === 'done' && args.length === 2) {
    const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Expected a positive integer ID');
    const tasks = loadTasks(dbPath);
    const task = tasks.find(item => item.id === id);
    if (!task) throw new Error(`Unknown task ID: ${id}`);
    if (!task.done) {
      task.done = true;
      saveTasks(dbPath, tasks);
    }
    return task;
  }

  throw new Error('Expected list, stats, add <title> or done <id>');
}
