import {execute} from './tracker.mjs';
try {
  const [dbPath, ...args] = process.argv.slice(2);
  if (!dbPath) throw new Error('Usage: node src/cli.mjs <database> (list | stats | add <title> | done <id>)');
  console.log(JSON.stringify(execute(args, dbPath)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
