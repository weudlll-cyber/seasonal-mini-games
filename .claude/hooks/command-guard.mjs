/**
 * @file   .claude/hooks/command-guard.mjs
 * @module repo/claude
 * @brief  Claude Code PreToolUse hook: one command per call, no worktrees, no forced push.
 *
 * Responsibility: enforces by exit code 2 (one line on stderr saying what to do instead) what
 *                 CLAUDE.md asks of a session (owner decision 2026-12-03, DECISIONS O180).
 *                 Blocked: (1) a Bash or PowerShell command with `&&`, `||`, `;` or `|` outside
 *                 quotes, or with more than one command line (a heredoc or here-string is one
 *                 command only if it is the only one; blank and comment lines are no command);
 *                 (2) `git worktree`; (3) `git push` with --force, -f, --force-with-lease or a
 *                 +refspec, and `git filter-branch`, `filter-repo`, `replace`; (4) the Agent or
 *                 Task tool with isolation "worktree", and the EnterWorktree tool. Redirections (`>`, `2>&1`, `*>`) are not
 *                 separators. What cannot be parsed reliably (an unbalanced quote, an
 *                 unterminated heredoc) is blocked. The script of `bash -c`, `pwsh -Command`
 *                 and `cmd /c` is checked the same way, and so is the text of a command
 *                 substitution, `$(...)` or (bash) a pair of backticks, also inside double quotes
 *                 (kit v0.53.0, 2026-12-06). All else passes (exit 0).
 * Depends on:     node:process, node:url
 * Used by:        .claude/settings.json (PreToolUse: Bash, PowerShell, Agent, Task, EnterWorktree)
 * Spec:           CLAUDE.md "Git"; docs/DECISIONS.md O180
 */
import { pathToFileURL } from 'node:url';

// A scanner state: position, the word being built, the words, the command lines, pending heredocs.
function newState(src, shell) {
  const esc = shell === 'powershell' ? '`' : '\\';
  return {
    src, shell, esc, i: 0, word: null, words: [], onLine: false, lines: 0, heredocs: [],
    substitutions: [],
  };
}

function endWord(st) {
  if (st.word !== null) st.words.push(st.word);
  st.word = null;
}

function addToWord(st, text) {
  st.word = (st.word ?? '') + text;
  st.onLine = true;
}

// The index of the `)` that closes a `$(` whose text starts at `from`, or -1. Quotes and heredocs
// inside are read by the scanner itself, so a `)` in them does not count.
function closingParen(src, shell, from) {
  const sub = newState(src, shell);
  sub.i = from;
  let depth = 0;
  while (sub.i < src.length) {
    const c = src[sub.i];
    if (c === ')' && depth === 0) return sub.i;
    if (c === '(' || c === ')') {
      depth += c === '(' ? 1 : -1;
      sub.i += 1;
    } else {
      const result = step(sub);
      if (result === UNPARSABLE) return -1;
      if (result !== null) sub.i += result.text.length;
    }
  }
  return -1;
}

// A command substitution, `$(...)` or (bash) a pair of backticks, at the scanner: its text is kept
// to be judged as a command line of its own (since kit v0.53.0). False where it does not end.
function readSubstitution(st) {
  const paren = st.src.startsWith('$(', st.i);
  const tick = st.shell === 'bash' && st.src[st.i] === '`';
  if (!paren && !tick) return undefined;
  const from = st.i + (paren ? 2 : 1);
  let end = paren ? closingParen(st.src, st.shell, from) : st.src.indexOf('`', from);
  while (tick && end > 0 && st.src[end - 1] === '\\') end = st.src.indexOf('`', end + 1);
  if (end < 0) return false;
  st.substitutions.push(st.src.slice(from, end));
  st.i = end + 1;
  return true;
}

// From the opening quote to its closing one; false where there is none (unbalanced).
function readQuoted(st) {
  const quote = st.src[st.i];
  const doubled = st.shell === 'powershell';
  st.i += 1;
  st.word ??= '';
  st.onLine = true;
  while (st.i < st.src.length) {
    const c = st.src[st.i];
    if (c === quote && doubled && st.src[st.i + 1] === quote) {
      st.word += quote;
      st.i += 2;
    } else if (c === quote) {
      st.i += 1;
      return true;
    } else if (quote === '"' && c === st.esc && st.i + 1 < st.src.length) {
      st.word += st.src[st.i + 1];
      st.i += 2;
    } else if (quote === '"' && (c === '$' || c === '`')) {
      const read = readSubstitution(st);
      if (read === false) return false;
      if (read === undefined) {
        st.word += c;
        st.i += 1;
      }
    } else {
      st.word += c;
      st.i += 1;
    }
  }
  return false;
}

// PowerShell `@'` or `@"` and a newline, up to a line that starts with the quote and `@`.
function readHereString(st) {
  const quote = st.src[st.i + 1];
  const end = new RegExp(`\\r?\\n${quote}@`).exec(st.src.slice(st.i + 2));
  if (end === null) return false;
  addToWord(st, st.src.slice(st.i + 2, st.i + 2 + end.index));
  st.i += 2 + end.index + end[0].length;
  return true;
}

// Bash `<<WORD`, `<<-WORD`, `<<'WORD'` (not `<<<`): the body is read at the next newline.
function readHeredocStart(st) {
  const m = /^<<(-?)[ \t]*(?:'([^'\n]*)'|"([^"\n]*)"|([^\s;&|<>()'"]+))/.exec(st.src.slice(st.i));
  if (m === null) return false;
  st.heredocs.push({ delim: m[2] ?? m[3] ?? m[4], dash: m[1] === '-' });
  st.onLine = true;
  endWord(st);
  st.i += m[0].length;
  return true;
}

// The bodies of the pending heredocs, each up to its terminator line; false if one never ends.
function readHeredocBodies(st) {
  for (const { delim, dash } of st.heredocs) {
    for (;;) {
      if (st.i >= st.src.length) return false;
      const nl = st.src.indexOf('\n', st.i);
      const line = st.src.slice(st.i, nl < 0 ? st.src.length : nl).replace(/\r$/, '');
      st.i = nl < 0 ? st.src.length : nl + 1;
      if ((dash ? line.replace(/^\t+/, '') : line) === delim) break;
    }
  }
  st.heredocs = [];
  return true;
}

const LF = String.fromCharCode(10);
const CR = String.fromCharCode(13);
const TAB = String.fromCharCode(9);
const UNPARSABLE = { kind: 'unparsable' };
const SEPARATORS = ['&&', '||', ';', '|'];

// A handler returns undefined if the character under the scanner is not its own, else null
// (consumed) or a problem {kind, text} that ends the scan.
// A newline outside quotes ends a command line; a heredoc's body follows it.
function newline(st, c) {
  if (c !== LF) return undefined;
  endWord(st);
  if (st.onLine) st.lines += 1;
  st.onLine = false;
  st.i += 1;
  return st.heredocs.length === 0 || readHeredocBodies(st) ? null : UNPARSABLE;
}

function space(st, c) {
  if (c !== ' ' && c !== TAB && c !== CR) return undefined;
  endWord(st);
  st.i += 1;
  return null;
}

// A `#` that starts a word is a comment to the end of the line.
function comment(st, c) {
  if (c !== '#' || st.word !== null) return undefined;
  while (st.i < st.src.length && st.src[st.i] !== LF) st.i += 1;
  return null;
}

// The shell's escape character: a line continuation, else the next character is a plain one.
function escape(st, c) {
  if (c !== st.esc || st.i + 1 >= st.src.length) return undefined;
  const next = st.src[st.i + 1];
  const crlf = next === CR && st.src[st.i + 2] === LF;
  if (next === LF || crlf) {
    st.i += crlf ? 3 : 2;
  } else {
    addToWord(st, next);
    st.i += 2;
  }
  return null;
}

function quote(st, c) {
  if (c !== "'" && c !== '"') return undefined;
  return readQuoted(st) ? null : UNPARSABLE;
}

// `$(...)` or backticks outside quotes: kept for its own judgment, and a word of the command.
function substitution(st, c) {
  if (c !== '$' && c !== '`') return undefined;
  const read = readSubstitution(st);
  if (read === undefined) return undefined;
  addToWord(st, '');
  return read ? null : UNPARSABLE;
}

// PowerShell `@'` or `@"` and the end of the line.
function hereString(st, c) {
  const opens = c === '@' && "'\"".includes(st.src[st.i + 1] ?? ' ');
  const rest = st.src.slice(st.i + 2, st.i + 4);
  if (st.shell !== 'powershell' || !opens || !(rest.startsWith(LF) || rest.startsWith(CR + LF))) {
    return undefined;
  }
  return readHereString(st) ? null : UNPARSABLE;
}

// `<<<` is a here-string of bash and an ordinary word; `<<WORD` starts a heredoc.
function lessThan(st, c) {
  if (st.shell !== 'bash' || c !== '<' || !st.src.startsWith('<<', st.i)) return undefined;
  if (st.src.startsWith('<<<', st.i)) {
    addToWord(st, '<<<');
    st.i += 3;
    return null;
  }
  return readHeredocStart(st) ? null : UNPARSABLE;
}

function separator(st, c) {
  const two = st.src.slice(st.i, st.i + 2);
  const found = SEPARATORS.find((s) => (s.length === 2 ? two === s : c === s));
  return found === undefined ? undefined : { kind: 'separator', text: found };
}

const HANDLERS = [
  newline, space, comment, escape, quote, substitution, hereString, lessThan, separator,
];

function step(st) {
  const c = st.src[st.i];
  for (const handler of HANDLERS) {
    const result = handler(st, c);
    if (result !== undefined) return result;
  }
  addToWord(st, c);
  st.i += 1;
  return null;
}

// The words of a command, or the first thing that makes it more than one command or unreadable.
export function scan(command, shell) {
  const st = newState(command, shell);
  while (st.i < st.src.length) {
    const problem = step(st);
    if (problem !== null) return { problem, words: [], substitutions: [] };
  }
  endWord(st);
  if (st.onLine) st.lines += 1;
  return {
    problem: st.lines > 1 ? { kind: 'lines' } : null,
    words: st.words,
    substitutions: st.substitutions,
  };
}

const WRAPPERS = new Set(['sudo', 'time', 'command', 'exec', 'nohup', 'env', 'nice', '&', 'call']);
const SHELLS = { bash: 'bash', sh: 'bash', zsh: 'bash', pwsh: 'powershell', powershell: 'powershell', cmd: 'bash' };
const SCRIPT_FLAGS = new Set(['-c', '-lc', '-command', '/c']);
const baseName = (w) => w.replaceAll('\\', '/').split('/').pop().toLowerCase().replace(/\.exe$/, '');

// The words from the program on: leading VAR=value words and wrappers like sudo are skipped.
function programWords(words) {
  let k = 0;
  while (k < words.length && (/^[A-Za-z_]\w*=/.test(words[k]) || WRAPPERS.has(words[k]))) k += 1;
  return words.slice(k);
}

// The git subcommand and its arguments, past git's own options (-C and -c take a value).
function gitCommand(args) {
  let k = 1;
  while (k < args.length && args[k].startsWith('-')) {
    k += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[k]) ? 2 : 1;
  }
  return { sub: args[k] ?? '', rest: args.slice(k + 1) };
}

const forcedPush = (rest) =>
  rest.some((a) => a.startsWith('--force') || /^-[A-Za-z]*f[A-Za-z]*$/.test(a) || a.startsWith('+'));

// The reason a git command is not allowed, or null.
function gitReason(args) {
  const { sub, rest } = gitCommand(args);
  if (sub === 'worktree') return MESSAGES.worktree;
  if (sub === 'push' && forcedPush(rest)) {
    return 'A forced push (--force, -f, --force-with-lease, +refspec) is not allowed; push normally.';
  }
  if (['filter-branch', 'filter-repo', 'replace'].includes(sub)) {
    return `git ${sub} rewrites history and is not allowed here.`;
  }
  return null;
}

const MESSAGES = {
  worktree: 'Worktrees are not allowed here; work in this checkout, on a branch.',
  lines: `Run one command per tool call: the command has more than one line (a single heredoc is one command).`,
  unparsable: 'Unbalanced quote or unterminated heredoc, so the command cannot be checked; fix it.',
};

function separatorMessage(text) {
  return text === '|'
    ? `Run one command per tool call: a pipe | is a second command; use Grep or Read, a tool option, or a redirection to a file.`
    : `Run one command per tool call: "${text}" outside quotes joins commands; call them one after the other.`;
}

// The reason a shell command is blocked, or null. `depth` bounds `bash -c "bash -c ..."`.
export function commandReason(command, shell, depth = 0) {
  const { problem, words, substitutions } = scan(command, shell);
  if (problem !== null) return problem.kind === 'separator' ? separatorMessage(problem.text) : MESSAGES[problem.kind];
  // What a `$(...)` or a pair of backticks runs is a command line too (kit v0.53.0).
  for (const inner of depth >= 3 ? [] : substitutions) {
    const reason = commandReason(inner, shell, depth + 1);
    if (reason !== null) return reason;
  }
  const args = programWords(words);
  const program = baseName(args[0] ?? '');
  if (program === 'git') return gitReason(args);
  if (program === 'git-filter-repo') return 'git filter-repo rewrites history and is not allowed here.';
  const flag = args.findIndex((a, k) => k > 0 && SCRIPT_FLAGS.has(a.toLowerCase()));
  if (SHELLS[program] !== undefined && flag > 0 && args[flag + 1] !== undefined && depth < 3) {
    return commandReason(args[flag + 1], SHELLS[program], depth + 1);
  }
  return null;
}

// The reason a tool call is blocked, or null. `input` is the hook's JSON.
export function check(input) {
  const tool = input?.tool_name;
  const args = input?.tool_input ?? {};
  if (tool === 'Bash' || tool === 'PowerShell') {
    const shell = tool === 'Bash' ? 'bash' : 'powershell';
    return typeof args.command === 'string' ? commandReason(args.command, shell) : null;
  }
  if (tool === 'EnterWorktree') return MESSAGES.worktree;
  if ((tool === 'Agent' || tool === 'Task') && args.isolation === 'worktree') {
    return 'Agents run without isolation "worktree" in this repository; start the agent in this checkout.';
  }
  return null;
}

async function main() {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  let reason;
  try {
    reason = check(JSON.parse(text));
  } catch {
    return 0; // not a hook call: nothing to judge
  }
  if (reason === null) return 0;
  process.stderr.write(`command-guard: ${reason}
`);
  return 2;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
