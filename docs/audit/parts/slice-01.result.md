## LEDGER

.claude/hooks/command-guard.mjs | read | S01-1, S01-2, S01-15
.claude/settings.json | read | S01-3
.dockerignore | read | S01-16
.editorconfig | read | no finding
.gitattributes | read | no finding
.github/PULL_REQUEST_TEMPLATE.md | read | no finding
.github/actions/setup/action.yml | read | S01-4
.github/workflows/browsers.yml | read | S01-6, S01-15
.github/workflows/ci.yml | read | S01-5, S01-7, S01-15
.github/workflows/codeql.yml | read | no finding
.github/workflows/knip.yml | read | S01-4
.github/workflows/load.yml | read | no finding
.github/workflows/play.yml | read | no finding
.github/workflows/release.yml | read | no finding
.github/workflows/static-analysis.yml | read | S01-4, S01-5
.github/workflows/sweep.yml | read | S01-4, S01-6, S01-18
.github/zizmor.yml | read | S01-19
.gitignore | read | no finding
.gitleaksignore | read | no finding
.npmrc | read | no finding
.nvmrc | read | S01-16
.prettierignore | read | S01-6
.trivyignore.yaml | read | no finding
.vscode/extensions.json | read | no finding
.vscode/launch.json | read | no finding
.vscode/settings.json | read | no finding
CLAUDE.md | read | S01-1
CONTRIBUTING.md | read | S01-6, S01-16
Dockerfile | read | S01-15, S01-16
LICENSE | read | no finding
README.md | read | no finding
SECURITY.md | read | no finding
apps/admin/index.html | read | no finding
apps/admin/package.json | read | no finding
apps/admin/src/AdminTable.tsx | read | S01-10, S01-17
apps/admin/src/App.tsx | read | S01-15
apps/admin/src/ConfirmDialog.tsx | read | S01-13, S01-17
apps/admin/src/DisplayName.tsx | read | no finding
apps/admin/src/SignIn.tsx | read | S01-8
apps/admin/src/StepUp.tsx | read | no finding
apps/admin/src/TextInput.tsx | read | no finding
apps/admin/src/abuse/AbusePage.tsx | read | S01-8, S01-9, S01-10
apps/admin/src/accounts/AccountsPage.tsx | read | S01-8, S01-9, S01-10
apps/admin/src/admin.css | read | S01-12, S01-17
apps/admin/src/admin.test.tsx | read | S01-14
apps/admin/src/adminTable.test.tsx | read | no finding
apps/admin/src/audit/AuditPage.tsx | read | S01-8, S01-10, S01-13
apps/admin/src/audit/audit.test.tsx | read | no finding
apps/admin/src/http.ts | read | no finding
apps/admin/src/integration/IntegrationPage.tsx | read | S01-11
apps/admin/src/integration/OriginsPanel.tsx | read | S01-11, S01-12
apps/admin/src/integration/ProviderForm.tsx | read | S01-11
apps/admin/src/integration/ProvidersPanel.tsx | read | S01-11, S01-12
apps/admin/src/integration/WebhookDeliveries.tsx | read | no finding
apps/admin/src/integration/WebhookForm.tsx | read | S01-11
apps/admin/src/integration/WebhooksPanel.tsx | read | S01-11, S01-12
apps/admin/src/integration/fakeServer.ts | read | S01-14
apps/admin/src/integration/form.tsx | read | S01-10, S01-11
apps/admin/src/integration/origins.test.tsx | read | S01-14
apps/admin/src/integration/providers.test.tsx | read | S01-14
apps/admin/src/integration/useListed.ts | read | S01-8
apps/admin/src/integration/webhooks.test.tsx | read | S01-14
apps/admin/src/live/LivePage.tsx | read | S01-8, S01-10, S01-13, S01-15
apps/admin/src/live/RoundPanel.tsx | read | S01-8, S01-9, S01-10, S01-13
apps/admin/src/live/livePage.test.tsx | read | S01-14
apps/admin/src/live/roundPanel.test.tsx | read | S01-14
apps/admin/src/main.tsx | read | S01-15
apps/admin/src/moderation/ModerationPage.tsx | read | S01-11
apps/admin/src/moderation/ReportsPanel.tsx | read | S01-8
apps/admin/src/moderation/RoomsPanel.tsx | read | S01-8, S01-11
apps/admin/src/moderation/SanctionsPanel.tsx | read | S01-8, S01-9, S01-10, S01-13
apps/admin/src/seasons/SeasonsPage.tsx | read | S01-8

## FINDINGS

### S01-1 [two-mechanisms] [config/ops]

- Where: .claude/hooks/command-guard.mjs:1-443 (scan 267-281, SEPARATORS/split 163/241-249, onlyReads 379-384, commandReason 387-408, allow lists 334-353); CLAUDE.md:18.
- Today: 442 code lines against the repo's own 300-line file rule (CLAUDE.md:18; evidently not linted under .claude/). The scanner has two modes behind a `split` flag (default: stop at the first separator and return one command; `split=true`: return a list of commands). `commandReason` (strict path) and `onlyReads` (O305 exemption) each re-scan the same text, so every refusal is judged twice. The read-only exemption added on top (READ_ONLY, GIT_READS, GIT_LISTS, GH_NOUNS/GH_VERBS, QUIET_REDIRECT, segmentReads, gitReads) is about 50 lines of allow-list special cases added one by one. `SHELLS` maps `cmd` to the bash scanner (line 284) although cmd quoting differs; MESSAGES is declared (320) after the functions that use it; MESSAGES.lines (322) is a template literal with no interpolation; the stderr line (435-436) holds a raw newline inside a template literal instead of `\n`. The 21-line header re-lists the rules and version history.
- Simpler: always scan in split mode and derive both answers from `commands` (one pass: more than one command and not all read-only means refuse). Split into scanner.mjs (about 190 lines) and policy.mjs (about 150) so each is under 300. Unsure whether the kit ships a copy of this hook (the header cites "kit v0.53.0"; I found no command-guard in node_modules/@seasonal/kit); if it does, this file should be the kit's, FOR THE KIT.
- Owner sees a difference: no.
- Size: medium.

### S01-2 [security] [config/ops]

- Where: .claude/hooks/command-guard.mjs:355-362 (gitReads), 334-339 (READ_ONLY), 340-343 (GIT_READS), 365-376.
- Today: the O305 "reading programs may be chained" exemption classifies some state-changing or code-running commands as reads: (a) `git config <key> <value>`: line 359 accepts any argument that does not start with `-`, so `git config core.hooksPath x` or `git config user.name y` passes as read-only and may be chained; (b) `uniq <in> <out>`: uniq's second operand is an output file, but `uniq` is in READ_ONLY; (c) `git grep -O<cmd>` / `--open-files-in-pager` runs a program, `git -c core.fsmonitor=<cmd> status`, `git diff --ext-diff` and `git log --textconv` can run configured programs; gitCommand skips `-c <value>` (299) and `grep/diff/log/show` are in GIT_READS, only `--output`/`-o` are refused (357). The guard is a convenience for a cooperating agent, not a sandbox, so impact is low, but the exemption claims "only reading".
- Simpler: for `git config` accept only `--get|--get-all|--list|-l` plus one key argument and nothing else; drop `uniq`; refuse `-c`, `-O`, `--open-files-in-pager`, `--ext-diff`, `--textconv` in gitReads (or accept only an explicit flag list per subcommand as GIT_LISTS already does for branch/tag/remote).
- Owner sees a difference: no.
- Size: small.

### S01-3 [security] [config/ops]

- Where: .claude/settings.json:3.
- Today: the allow list has `Bash(docker run --rm *)` (any image, any flags: `-v /:/host`, `--privileged`, `--network host` all pass without a prompt) and `Bash(gh api repos/weudlll-cyber/seasonal-mini-games/*)`; the deny list blocks DELETE and graphql only, so `-X PUT .../pulls/N/merge`, `-X PATCH`, `-f` field writes (merge, settings, branch protection) are allowed unprompted, which contradicts CLAUDE.md's "no merge" style rules for sessions.
- Simpler: allow only `docker run --rm <pinned scanner images used by HOW-TO-CHECK>` and make `gh api` GET-only (allow the GET form; deny `-X`, `--method`, `-f`, `-F`, `--input` except GET).
- Owner sees a difference: no (a prompt appears where a write would have gone through).
- Size: small.

### S01-4 [duplication] [config/ops]

- Where: .github/actions/setup/action.yml:14-21; .github/workflows/knip.yml:36-41; .github/workflows/sweep.yml:73-80; .github/workflows/static-analysis.yml:35-38.
- Today: the composite setup action (pnpm, node with cache, frozen install) exists and ci.yml/load.yml use it, but knip.yml and sweep.yml copy its three steps with `package-manager-cache: false` and `--ignore-scripts`, and static-analysis.yml copies the node step. The sweep comment (sweep.yml:73-74) names a non-existent path "../actions/setup". Three variants of one job setup, drifting (the knip header mentions a Renovate pin note "Renovate #68" for the same SHA that the action holds).
- Simpler: add inputs `cache` (default true) and `ignore-scripts` (default false) to the composite action and use it everywhere; Renovate then updates the action SHAs in one file.
- Owner sees a difference: no.
- Size: small.

### S01-5 [duplication] [security]

- Where: .github/workflows/ci.yml:58-62,120-141; .github/workflows/static-analysis.yml:39-53.
- Today: ci.yml's `security` job runs osv-scanner v2.7.0 (digest pinned) and gitleaks v8.30.1 (digest pinned) and ci.yml also runs nightly (ci.yml:43-44); static-analysis.yml runs the same two tools again every night as report only, with older/other pins: osv-scanner v2.2.4 (static-analysis.yml:53) against v2.7.0, gitleaks by tag without digest (:50), zizmor and actionlint by tag only, and `npx --yes jscpd@5.4.4` (:41) which pulls the package and its dependencies unpinned at run time (supply chain, low: job has `contents: read` only). Its header says these are never a check, while the blocking copy runs the same night. Two mechanisms, two pin sets, and the blocking one is the newer.
- Simpler: drop gitleaks and osv-scanner from static-analysis.yml (ci.yml already runs them nightly and blocking), keep jscpd/zizmor/actionlint; pin the remaining images by digest like the others; define the image pins once (workflow env or a reusable file) for ci.yml.
- Owner sees a difference: no.
- Size: small.

### S01-6 [stale-comment] [docs]

- Where: .github/workflows/browsers.yml:10; .github/workflows/sweep.yml:13-14; CONTRIBUTING.md:36; docs/OPEN.md (whole file); docs/spec/09-testing-strategy.md:15; docs/DECISIONS.md:26 (O255); .prettierignore:14.
- Today: workflows and the spec say a failure "is listed in OPEN's 'Firefox/WebKit findings'" / "'Layout sweep findings'" and CONTRIBUTING says "docs/BACKLOG.md and docs/OPEN.md change in the same commit". docs/OPEN.md is now a one-line pointer to BACKLOG.md (CLAUDE.md:11 says BACKLOG.md is "the one open list"); the named OPEN sections no longer exist. static-analysis.yml:11 already says BACKLOG.md, so the wording is split. `.prettierignore:14` ignores `reports/security-pass-*/` although `reports/` is git-ignored and untracked (dead line).
- Simpler: point the texts at docs/BACKLOG.md, delete docs/OPEN.md (and its links), delete the `reports/security-pass-*/` line.
- Owner sees a difference: no.
- Size: small.

### S01-7 [duplication] [config/ops]

- Where: .github/workflows/ci.yml:211-243.
- Today: the five e2e-timing matrix groups list spec files by hand; the comment says "the five lists together are the config's TIMING list (e2e/ciJourneys.check.ts)", i.e. a second copy of a list in e2e config, kept equal by a check. Group names (timing-a, timing-b, settings, mind-games-a/b) and the two "halves of about the same minutes" rationale (213-215, a sheet of 2026-12-02) are a one-off tuning that goes stale as specs change.
- Simpler: let Playwright shard (`--shard=i/5`) or have the config expose the groups (`pnpm e2e --group=…`) so the YAML names no spec file. Unsure whether sharding balances as well as the hand split.
- Owner sees a difference: no.
- Size: medium.

### S01-8 [patch-on-patch] [duplication]

- Where: apps/admin/src/abuse/AbusePage.tsx:67-72; accounts/AccountsPage.tsx:122-132; audit/AuditPage.tsx:68-80; live/LivePage.tsx:103-112; live/RoundPanel.tsx:169-179; moderation/ReportsPanel.tsx:107-121; moderation/RoomsPanel.tsx:164-170; moderation/SanctionsPanel.tsx:202-213; seasons/SeasonsPage.tsx:43-48,95-100; integration/useListed.ts:28-47; unhandled writes: SignIn.tsx:36, seasons/SeasonsPage.tsx:50,69,101-105, audit/AuditPage.tsx:83.
- Today: eleven copies of "useCallback load + useEffect(void load())". Only integration/ has a hook (`useListed`: data, load, confirm dialog, put, problem). ReportsPanel and SanctionsPanel catch a failed load and show `failureText`; Abuse, Accounts, Audit, Live, RoundPanel, Rooms and Seasons do not: a failed load leaves "Loading…" forever and a rejected promise nobody handles. Writes in SeasonsPage (refresh, add day, remove day), SignIn's dev sign-in and AuditPage's chain check have no `.catch`, so a failure is silent. LivePage and RoundPanel also each run their own `setInterval`.
- Simpler: generalise `useListed` into one `useLoaded(path|fn, {every?})` in apps/admin/src (data, problem, reload, optional poll), used by every page, and one `useAction` for writes that sets `problem` via `failureText`.
- Owner sees a difference: yes (a failed load or write shows a sentence instead of an endless "Loading…" or nothing).
- Size: medium.

### S01-9 [duplication] [two-mechanisms]

- Where: apps/admin/src/abuse/AbusePage.tsx:28-63 vs accounts/AccountsPage.tsx:37-50; REASON at AccountsPage.tsx:28, live/RoundPanel.tsx:46, moderation/SanctionsPanel.tsx:31; magic 3 at AbusePage.tsx:55, SanctionsPanel.tsx:141.
- Today: suspending an account is done two ways: Accounts uses the confirm dialog with a one-sentence effect and a required reason; Abuse has its own inline reason field and a button that suspends at once (no effect sentence, no confirm), although AccountsPage's header says "Every change goes through the confirm dialog" and Abuse's suspend ends the account's sessions. The reason rule `{label:'Reason (goes into the audit log)', minLength:3}` is declared three times and the number 3 is hard-coded again in two disabled checks.
- Simpler: export `suspendRequest` and `REASON` from one module (e.g. ConfirmDialog.tsx or a requests.ts) and make Abuse open it with `useConfirm`.
- Owner sees a difference: yes (Abuse's Suspend now asks for confirmation).
- Size: small.

### S01-10 [duplication] [two-mechanisms]

- Where: abuse/AbusePage.tsx:85-91; accounts/AccountsPage.tsx:151-159; audit/AuditPage.tsx:29-37; live/LivePage.tsx:59-67; live/RoundPanel.tsx:145-153; moderation/SanctionsPanel.tsx:159-167; integration/form.tsx:111-127 (`Table`); AdminTable.tsx:30-54.
- Today: six pages hand-write `<thead><tr>{cols.map(<th scope="col">)}</tr></thead>`; integration/form.tsx has a seventh helper `Table` that wraps AdminTable with the same head but without `scope="col"`. AdminTable itself then re-reads the head from the DOM after every render (no dependency list, useLayoutEffect 33-46) to copy each heading into `data-label` on every cell. The table is described (header) as "every admin list is this one component", but the head is not.
- Simpler: AdminTable takes `head: string[]` (and optional wrap props), renders the head with scope="col" and could pass the labels to rows (context or cloneElement) instead of scraping the DOM; delete integration `Table`.
- Owner sees a difference: no (screen readers gain scope on the integration tables).
- Size: small.

### S01-11 [duplication]

- Where: integration/form.tsx:34-73 vs moderation/RoomsPanel.tsx:58-67,146-153; integration/IntegrationPage.tsx:20-49 and moderation/ModerationPage.tsx:20-49 (and SettingsPage.tsx:227, not in this slice); OriginsPanel.tsx:48-68, ProviderForm.tsx:160-193, WebhookForm.tsx:39-58; removeRequest/disableRequest in OriginsPanel.tsx:29-36, ProvidersPanel.tsx:41-55, WebhooksPanel.tsx:36-50; ProviderForm.tsx:90-101 vs ProvidersPanel.tsx:29-39.
- Today: `Checkbox` and `TextArea` live in integration/form.tsx but are generic; RoomsPanel re-inlines both (the textarea without the `admin-textarea` class). IntegrationPage and ModerationPage are the same tab bar (TABS array, `aria-pressed` buttons, `.admin-tabs`) written twice (three with Settings). The three integration forms each repeat safeParse, `issueText`, api call, `failureText`; ProviderForm validates `body` but sends the unparsed `body` while Origins/Webhooks send `checked.data` (ProviderForm.tsx:163-166). The body of a provider is built twice (`bodyOf` in the form, `switched` in the panel) with the same keep-the-pinned-key rule.
- Simpler: move form.tsx's helpers to apps/admin/src, add a `Tabs` component, and a `useSave(schema, labels, send)` hook; build the provider body once.
- Owner sees a difference: no.
- Size: medium.

### S01-12 [stale-comment] [other]

- Where: apps/admin/src/admin.css:148-150; used at audit/AuditPage.tsx:50, OriginsPanel.tsx:101, ProvidersPanel.tsx:69-72, WebhooksPanel.tsx:71,96, twofactor/TwoFactorPage.tsx:30, settings/History.tsx:88.
- Today: `.admin-diff` (only `overflow-wrap: anywhere`) is used for origins, issuers, URLs, a signing secret and a change list, not only diffs. It next to `.admin-name` (display names, 92-97) are two differently named classes for "this text may wrap anywhere".
- Simpler: one class named for what it does (`.admin-wrap-anywhere`), merge with `.admin-name` where possible.
- Owner sees a difference: no.
- Size: small.

### S01-13 [magic-number] [other]

- Where: apps/admin/src/ConfirmDialog.tsx:108 (maxLength 200); StepUp.tsx:38 (minLength 6); audit/AuditPage.tsx:70,107 (50 twice); live/LivePage.tsx:23 and live/RoundPanel.tsx:44 (REFRESH_MS = 3_000 twice); moderation/SanctionsPanel.tsx:141 (3), :113 (24), :135 (36); moderation/RoomsPanel.tsx:56,71,109 (4, `\d{1,4}`, 6); integration OriginsPanel.tsx:78,81 (300, 80), WebhookForm.tsx:62 (500), ProviderForm.tsx:117,204 (300); AccountsPage.tsx:128 (250 ms), :144 (40); AbusePage.tsx:55 (3).
- Today: field lengths and thresholds repeat values the server's contracts already define (display name 24, match code 6, room id 36, origin 300 ...), the page size 50 and the poll interval are copied in two places. Whether every one equals the contract today is unverified.
- Simpler: take the limits from @smg/contracts (the same zod schemas the forms already import) and put the poll interval and page size in one constants module.
- Owner sees a difference: no (until a limit drifts).
- Size: small.

### S01-14 [tests]

- Where: apps/admin/src/live/livePage.test.tsx:44-51; live/roundPanel.test.tsx:47-54; admin.test.tsx:119-141; integration/fakeServer.ts:40-42,59-62; integration/origins.test.tsx:24, providers.test.tsx:24, webhooks.test.tsx:37.
- Today: fakeServer.ts explains that a real `Response` parses its body over several event-loop turns and made `flush` miss answers in a full run (it answers with a hand-made object instead). livePage, roundPanel and admin tests still use `new Response(...)` with a single `setTimeout(0)` tick: the very pattern the comment says is flaky. fakeServer lives under integration/ yet is imported by audit/audit.test.tsx. Three files set `vi.setConfig({testTimeout: 20_000})` each, with the same two-line comment, instead of one config value for apps/admin.
- Simpler: move fakeServer/flush to apps/admin/src/testing/, use it in all admin tests, set the timeout once in the vitest config.
- Owner sees a difference: no.
- Size: small.

### S01-15 [stale-comment]

- Where: apps/admin/src/live/LivePage.tsx:6-11; main.tsx:6-10; App.tsx:6-14; .claude/hooks/command-guard.mjs:6-21; .github/workflows/browsers.yml:8-9; .github/workflows/ci.yml:3-27; Dockerfile:5-12,30-33.
- Today: header comments grew by appending a clause per change and now read as broken sentences: LivePage's ends a line after "never a" and starts "secret) every 3 seconds; open"; main.tsx names `@smg/ui frameless.css` twice in a nested parenthesis and repeats "O214 N8" in a code comment; App.tsx wraps the area list mid-sentence and calls the area "Live rounds" while the nav label is "Live"; Dockerfile:30-33 breaks "then / collect"; ci.yml's header carries the whole history (K108, K113, K150, T453, T465, O156, O257). Dockerfile:13 says "Used by ci.yml (job image)" although release.yml and the scan job also build it.
- Simpler: rewrite each header as the current state in 5-8 lines; move history to DECISIONS.
- Owner sees a difference: no.
- Size: small.

### S01-16 [duplication] [config/ops]

- Where: .nvmrc:1; Dockerfile:17 and :50; CONTRIBUTING.md:7; .dockerignore:8-21.
- Today: one Node version in three places (`.nvmrc` 22.24.0, the full image reference with digest twice in the Dockerfile, CONTRIBUTING says "22 or newer" while `.npmrc` has engine-strict); each bump touches all (Renovate is said to do it; unverified for the second Dockerfile FROM). `.dockerignore` excludes docs, git, env files but not `e2e`, `.github`, `.claude`, `reports`, `logs`, `tmp`, `load`, so `COPY . .` (Dockerfile:38) sends them into the build stage; `reports/` and `logs/` are git-ignored but present on a dev machine (build stage only, not shipped; low).
- Simpler: `ARG NODE_IMAGE=...` used by both FROM lines; add the missing folders to .dockerignore; word CONTRIBUTING as "the version in .nvmrc".
- Owner sees a difference: no.
- Size: small.

### S01-17 [kit-overlap] [FOR THE KIT]

- Where: apps/admin/src/ConfirmDialog.tsx:88-114 with admin.css:152-167; apps/admin/src/AdminTable.tsx and admin.css:71-135.
- Today: the admin app builds its own modal (scrim, `role=dialog`, `aria-modal`, Escape handled only by an `onKeyDown` on the box, first control focused on mount, no focus trap, no focus return to the opener, no scroll lock) and its own "table becomes stacked labelled rows on a phone" (media query at 40rem plus a DOM script). My search of node_modules/@seasonal/kit for dialog/modal/scrim/table classes found none, so the kit appears to have neither part.
- Simpler: FOR THE KIT: a modal dialog part (focus trap, Escape from anywhere, focus return) and a responsive data-table part; admin then deletes ConfirmDialog's shell and the table CSS. No workaround proposed.
- Owner sees a difference: yes (keyboard focus stays inside the dialog; Escape works wherever the focus is).
- Size: medium (kit work), small here afterwards.

### S01-18 [other] [config/ops]

- Where: .github/workflows/sweep.yml:94-101.
- Today: the `dpr` check `^[0-9](.[0-9]+)?$` has an unescaped dot (matches `1x5`) and allows only one leading digit; the `checks` regex repeats the four names twice. The inline validation and the comment "(through env, never into the command line)" are good, but the check lives only in YAML.
- Simpler: escape the dot (`\.`), or let e2e/sweep config validate its own `SK_SWEEP_*` input and fail with the same message.
- Owner sees a difference: no.
- Size: small.

### S01-19 [stale-comment] [config/ops]

- Where: .github/zizmor.yml:5-15.
- Today: says the workflows "are copies of the kit's templates" and lists only browsers.yml, ci.yml and load.yml under `self-repository`, yet sweep.yml, knip.yml, release.yml, codeql.yml and static-analysis.yml also use the pinned `actions/checkout` step, and only knip/sweep are described as kit copies. Whether zizmor raises the finding for the unlisted files is unverified (I could not run it); either the list is incomplete or the finding applies only to those three.
- Simpler: ignore the rule globally (`self-repository: disable`), as the owner decided to ignore it, instead of a per-file list that must follow every new workflow.
- Owner sees a difference: no.
- Size: small.
