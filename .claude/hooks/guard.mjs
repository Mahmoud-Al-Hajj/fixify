// PreToolUse guard (HK1): refuses the actions CLAUDE.md and the project's
// rules forbid, with the reason, so Claude stops and asks instead. Patterns,
// not a parser: a safety net for the usual phrasings, not a guarantee.
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8'));
const tool = input.tool_name;
const args = input.tool_input ?? {};

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `${reason} Stop and ask Mahmoud (hook .claude/hooks/guard.mjs).`,
      },
    }),
  );
  process.exit(0);
}

const SERVER = /fixify-server/i;

if (tool === 'Edit' || tool === 'Write' || tool === 'NotebookEdit') {
  const path = String(args.file_path ?? '');
  if (SERVER.test(path)) deny('The server repo is read-only for the client sessions.');
  if (/[\\/]\.env(\.[^\\/]*)?$/.test(path)) deny('.env files are never edited.');
  process.exit(0);
}

if (tool !== 'Bash' && tool !== 'PowerShell') process.exit(0);

// Quoted text (commit messages, echo) is not a command; paths in quotes are
// kept as a bare marker so a quoted server path still counts.
const command = String(args.command ?? '')
  .replace(/'[^']*'|"[^"]*"/g, (quoted) => (SERVER.test(quoted) ? ' fixify-server ' : ' '))
  .replace(/\s+/g, ' ');

const GIT = String.raw`\bgit(\s+-C\s+\S+)?\s+`;
if (new RegExp(`${GIT}(checkout|switch|merge|rebase)\\b`).test(command)) {
  deny('Branches are never touched: no checkout, switch, merge or rebase.');
}
// Listing is fine; naming, deleting, moving or copying a branch is not.
if (new RegExp(`${GIT}branch\\s+(-[dDmMcC]\\b|--(delete|move|copy)\\b|[^-\\s])`).test(command)) {
  deny('Branches are never touched: no creating, deleting or renaming one.');
}
if (new RegExp(`${GIT}push\\b`).test(command)) deny('Pushing is always Mahmoud’s call.');

const WRITES =
  /(^|[^0-9&])>{1,2}(?!&)|\bsed\s+-i|\btee\b|\brm\s|\bmv\s|\bcp\s|Set-Content|Add-Content|Out-File|Remove-Item|Move-Item|Copy-Item|New-Item|\bgit(\s+-C\s+\S+)?\s+(add|commit|restore|reset|stash|clean|apply|am|cherry-pick|revert|tag)\b|\bnpm\s+(i|install|uninstall|update)\b/;
if (SERVER.test(command) && WRITES.test(command)) {
  deny('The server repo is read-only for the client sessions.');
}

// Source changes go through Edit and Write, never a shell write.
const SRC = /(^|[\s"'=(])\.?[\\/]?src[\\/]/;
const SHELL_WRITES = /\bsed\s+-i|<<|(^|[^0-9&])>{1,2}(?!&)|\btee\b|Set-Content|Add-Content|Out-File/;
if (SRC.test(command) && SHELL_WRITES.test(command)) {
  deny('Source is changed with Edit and Write only: no sed, heredoc or redirect into src/.');
}
