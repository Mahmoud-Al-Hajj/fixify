// `npm run automation`: runs run-all.sh in Git Bash. npm on Windows goes through cmd,
// where `bash` is WSL's (no Windows Java, no adb) and a quoted path breaks.
// Arguments pass through: `npm run automation -- 01 04` runs only those flows.
import { spawnSync } from 'node:child_process';

const GIT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe';
const result = spawnSync(GIT_BASH, ['.maestro/run-all.sh', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
if (result.error) {
  console.error(`Couldn't start Git Bash at ${GIT_BASH}: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
