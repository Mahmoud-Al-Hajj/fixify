// PostToolUse check (HK1): after an Edit or Write of a TypeScript file under
// src/, prettier and eslint on that one file, the failures fed straight back
// so they are fixed now rather than found at Verify. Line endings are left to
// git (the working copy is CRLF, the repo LF).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
const path = String(input.tool_input?.file_path ?? '');
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const file = relative(root, path);
if (file.startsWith('..') || !/^src[\\/].*\.tsx?$/.test(file)) process.exit(0);

const problems = [];
function run(label, args) {
  try {
    execFileSync('npx', args, { cwd: root, encoding: 'utf8', shell: true, stdio: 'pipe' });
  } catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim();
    problems.push(`${label}:\n${output}`);
  }
}

run('prettier', ['prettier', '--check', '--end-of-line', 'auto', `"${file}"`]);
run('eslint', ['eslint', '--max-warnings', '0', `"${file}"`]);

if (problems.length > 0) {
  process.stdout.write(
    JSON.stringify({
      decision: 'block',
      reason: `${file} fails the checks (fix now, not at Verify):\n\n${problems.join('\n\n')}`,
    }),
  );
}
