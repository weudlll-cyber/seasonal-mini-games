/**
 * @file   e2e/commandGuard.check.ts
 * @module e2e
 * @brief  The command guard (a Claude Code PreToolUse hook) blocks what it is meant to block.
 *
 * Responsibility: run `.claude/hooks/command-guard.mjs` as Claude Code does (the hook's JSON on
 *                 stdin, exit code and stderr back) and check: one command passes, also with
 *                 `| ; &&` inside quotes, a redirection to a log file or a single heredoc; every
 *                 rule of the guard blocks (a separator, more than one line, git worktree, a
 *                 forced push, history rewriting, an agent with worktree isolation, an
 *                 unbalanced quote, a chain or worktree inside `$(...)` or backticks) with exit
 *                 code 2 and one line saying what to do instead.
 * Depends on:     vitest, node:child_process, ../.claude/hooks/command-guard.mjs (run as a process)
 * Spec:           CLAUDE.md "Git"; docs/DECISIONS.md O180
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const HOOK = fileURLToPath(new URL('../.claude/hooks/command-guard.mjs', import.meta.url));

interface Answer {
  readonly code: number | null;
  readonly said: string;
}

// The hook as Claude Code runs it: the call's JSON on stdin.
function run(input: unknown): Answer {
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  const done = spawnSync('node', [HOOK], { input: text, encoding: 'utf8' });
  return { code: done.status, said: done.stderr };
}

const bash = (command: string): Answer => run({ tool_name: 'Bash', tool_input: { command } });
const powershell = (command: string): Answer =>
  run({ tool_name: 'PowerShell', tool_input: { command } });

const NL = String.fromCharCode(10);

const ALLOWED: readonly (readonly [string, string])[] = [
  ['a single command', 'git status'],
  ['quotes that hold a pipe', 'grep "a|b" file.txt'],
  ['quotes that hold a semicolon', "echo 'a; b'"],
  ['quotes that hold &&', 'echo "a && b"'],
  ['a redirection to a log file', 'pnpm test > logs/out.txt 2>&1'],
  ['a redirection of both streams', 'pnpm test &> logs/out.txt'],
  ['an escaped semicolon', 'find . -name x -exec rm {} \\;'],
  [
    'a commit message with a heredoc as the only command',
    `git commit -m "$(cat <<'EOF'${NL}one; two | three${NL}EOF${NL})"`,
  ],
  ['a heredoc as the only command', `cat <<'EOF'${NL}a; b && c | d${NL}EOF${NL}`],
  ['a trailing newline', `git status${NL}`],
  ['a comment line and a blank line', `# why${NL}${NL}git status`],
  ['a line continuation', `git commit \\${NL}  -m msg`],
  ['a normal push', 'git push -u origin chore/x'],
  ['a push with a colon refspec', 'git push origin main:refs/heads/x'],
  ['git -C with a plain subcommand', 'git -C ../other status'],
  ['a word that only contains -f', 'git push origin feat-f'],
  ['a plain substitution', 'echo "$(git rev-parse HEAD)"'],
  ['a substitution with a ) in a quote', `echo "$(echo 'a)b')"`],
  ['backticks around one command', 'echo `date`'],
  // Chains of commands that only read (O305).
  ['a chain of git reads', 'git status && git log --oneline -3'],
  ['a pipe between readers', 'cat file | wc -l'],
  ['a semicolon between readers', 'cd x; ls'],
  ['two reading lines', `git status${NL}git diff`],
  ['a quiet redirect in a chain', 'ls 2>/dev/null && git branch --show-current'],
  ['gh views and lists', 'gh pr view 1 && gh run list --limit 3'],
  ['a reader in a substitution of a chain', 'echo $(git rev-parse HEAD) && ls'],
];

const BLOCKED: readonly (readonly [string, string])[] = [
  ['&&', 'git add . && git commit -m x'],
  ['||', 'pnpm test || echo failed'],
  ['a semicolon with a writer', 'cd x; rm file'],
  ['a pipe into a writer', 'cat file | tee out.txt'],
  ['a reader and a writer on two lines', `git status${NL}git add .`],
  ['a chain with a redirect to a file', 'cat a && cat b > c'],
  ['a chain with git branch -D', 'git status && git branch -D x'],
  ['a chain with find -delete', 'ls && find . -name x -delete'],
  ['a chain with sed -i', 'cat a && sed -i s/a/b/ c'],
  ['a chain with a writer in a substitution', 'echo $(rm x) && ls'],
  ['a heredoc and another command', `cat <<'EOF'${NL}a${NL}EOF${NL}git add .`],
  ['an unbalanced double quote', 'echo "abc'],
  ['an unbalanced single quote', "echo 'abc"],
  ['an unterminated heredoc', `cat <<'EOF'${NL}a`],
  ['git worktree add', 'git worktree add ../x feat'],
  ['git worktree list', 'git worktree list'],
  ['git -C x worktree prune', 'git -C x worktree prune'],
  ['push --force', 'git push --force origin main'],
  ['push -f', 'git push -f'],
  ['push -uf', 'git push -uf origin x'],
  ['push --force-with-lease', 'git push --force-with-lease origin x'],
  ['push +refspec', 'git push origin +main'],
  ['git filter-branch', 'git filter-branch --tree-filter x'],
  ['git filter-repo', 'git filter-repo --path x'],
  ['git replace', 'git replace a b'],
  ['a force push inside bash -c', 'bash -c "git push -f"'],
  ['a separator inside bash -c', "bash -c 'a; b'"],
  ['a chain inside "$(...)"', 'echo "$(a; b)"'],
  ['a chain inside an unquoted $(...)', 'echo $(a && b)'],
  ['git worktree inside "$(...)"', 'echo "$(git worktree list)"'],
  ['a force push inside backticks', 'echo `git push -f`'],
  ['a chain inside backticks in double quotes', 'echo "`a | b`"'],
  ['an unclosed $(', 'echo "$(git status"'],
];

describe('the command guard', () => {
  it.each(ALLOWED)('lets through %s', (_what, command) => {
    expect(bash(command)).toEqual({ code: 0, said: '' });
  });

  it.each(BLOCKED)('blocks %s with one line of reason', (_what, command) => {
    const answer = bash(command);
    expect(answer.code).toBe(2);
    expect(answer.said.trimEnd().split(NL)).toHaveLength(1);
    expect(answer.said).toMatch(/^command-guard: .{10,}/);
  });

  it('says to run one command per tool call where commands are joined', () => {
    expect(bash('a && b').said).toContain('Run one command per tool call');
    expect(bash('a | b').said).toContain('Run one command per tool call');
  });

  it('checks PowerShell with its own quotes and here-strings', () => {
    expect(powershell("git commit -m @'" + NL + 'a; b | c' + NL + "'@").code).toBe(0);
    expect(powershell('Write-Output "a;b" *> logs/out.txt').code).toBe(0);
    expect(powershell("echo 'it''s; fine'").code).toBe(0);
    expect(powershell('Get-Item x | Select-Object Name').code).toBe(0);
    expect(powershell('Get-Item x | Remove-Item').code).toBe(2);
    expect(powershell('a; b').code).toBe(2);
    expect(powershell('git push --force').code).toBe(2);
    expect(powershell("echo 'abc").code).toBe(2);
    expect(powershell('git worktree add x').code).toBe(2);
  });

  it('blocks an agent started with worktree isolation, and only that', () => {
    for (const tool_name of ['Agent', 'Task']) {
      const blocked = run({ tool_name, tool_input: { prompt: 'x', isolation: 'worktree' } });
      expect(blocked.code).toBe(2);
      expect(blocked.said).toContain('worktree');
      expect(run({ tool_name, tool_input: { prompt: 'x' } }).code).toBe(0);
      expect(run({ tool_name, tool_input: { prompt: 'x', isolation: 'remote' } }).code).toBe(0);
    }
  });

  it('blocks the EnterWorktree tool', () => {
    const answer = run({ tool_name: 'EnterWorktree', tool_input: { name: 'x' } });
    expect(answer.code).toBe(2);
    expect(answer.said).toContain('Worktrees are not allowed');
  });

  it('passes other tools and input that is not a tool call', () => {
    expect(run({ tool_name: 'Read', tool_input: { file_path: 'a; b' } }).code).toBe(0);
    expect(run({ tool_name: 'Bash', tool_input: {} }).code).toBe(0);
    expect(run('not json').code).toBe(0);
  });
});
