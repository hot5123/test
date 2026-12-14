import {execute} from './tracker.mjs';
try {
  const [dbPath, ...args] = process.argv.slice(2);
  if (!dbPath) throw new Error('Database path required');
  console.log(JSON.stringify(execute(args, dbPath)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
