/**
 * @file   apps/server/test/authzTable.ts
 * @module server/test
 * @brief  The authorization matrix as data: every HTTP route and WS intent with the callers
 *         that may use it.
 *
 * Responsibility: for each route the server registers and each intent of the gateway, the
 *                 kinds of caller (./authzRoles) that get through. Every body is
 *                 chosen so a call that gets through changes as little as possible: invalid
 *                 after the permission check, a round that has ended, a match kept for
 *                 closing, a target that does not exist. Routes of one auth mode say so (O66).
 *                 Adapted from Bingo's matrix tables.
 * Depends on:     ./authzRoles
 * Used by:        ./authzMatrix.integration.test, ./authzSetup, ./authzChecks
 * Spec:           docs/spec/05-security-threat-model.md §1; docs/spec/09-testing-strategy.md §6;
 *                 docs/spec/06-data-model-api-realtime.md §3, §4.3; docs/DECISIONS.md S10
 */

import {
  ABORT,
  ABUSE,
  ACCOUNTS,
  ADJUST,
  ADMIN_VIEW,
  ROLES,
  AUDIT,
  CREATORS,
  HOST,
  INTEGRATION,
  JOINERS,
  MANAGE,
  MODERATE,
  ROLE_ASSIGN,
  ROSTER,
  SEASONS,
  SESSION,
  SUSPEND,
  WATCHERS,
  type Role,
} from './authzRoles.js';

// Which match or round a path names: `:code` is the host's match with the running round
// (`spare`: a second match of the host, kept for closing, joining and leaving); `:id` of a
// round is the ended round of that match (`live`: the running round).
export interface RouteCase {
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS';
  readonly path: string;
  readonly body?: object;
  readonly allow: readonly Role[];
  readonly on?: 'spare' | 'live';
  // Only when the server serves the built client (SMG_WEB_DIR, as in the image).
  readonly web?: true;
  // Only in a development build (SMG_DEV=1).
  readonly dev?: true;
  // Only in one auth mode (O66): the local accounts, or the website's sign-in.
  readonly mode?: 'local' | 'website';
}

const NO_ONE = '00000000-0000-4000-8000-000000000000';
export const PERIOD = ':periodId';

// Every route the server registers. Order matters where a call changes something: the spare
// match is closed (by its host) before players join and leave it.
export const ROUTES: readonly RouteCase[] = [
  { method: 'GET', path: '/', allow: ROLES },
  { method: 'GET', path: '/admin', allow: ROLES, web: true },
  { method: 'GET', path: '/admin/', allow: ROLES, web: true },
  { method: 'GET', path: '/admin/*', allow: ROLES, web: true },
  { method: 'GET', path: '/*', allow: ROLES, web: true },
  { method: 'GET', path: '/healthz', allow: ROLES },
  { method: 'GET', path: '/readyz', allow: ROLES },
  { method: 'GET', path: '/metrics', allow: ROLES },
  { method: 'GET', path: '/api/v1/session', allow: ROLES },
  // Session starters take no CSRF token; the bodies are refused before anything is made.
  { method: 'POST', path: '/api/v1/auth/register', body: {}, allow: ROLES, mode: 'local' },
  // Refused before any password is hashed (T375): the matrix asks who gets through, and a
  // hash a call costs hundreds of milliseconds on a loaded machine.
  { method: 'POST', path: '/api/v1/auth/login', body: {}, allow: ROLES, mode: 'local' },
  // Website mode: the sign-in reads the headers of the website's proxy only (403 for anyone
  // else); the hop to the website's login lets everyone through.
  { method: 'GET', path: '/auth/website', allow: [], mode: 'website' },
  { method: 'GET', path: '/auth/website/login', allow: ROLES, mode: 'website' },
  { method: 'POST', path: '/api/v1/auth/guest', body: {}, allow: ROLES },
  // The handoff (07 §1): an empty body is refused; the preflight without an Origin too.
  { method: 'POST', path: '/api/v1/auth/handoff', body: {}, allow: ROLES },
  { method: 'OPTIONS', path: '/api/v1/auth/handoff', allow: ROLES },
  { method: 'GET', path: '/auth/handoff', allow: ROLES },
  { method: 'GET', path: '/server-pages.css', allow: ROLES },
  { method: 'GET', path: '/embed.js', allow: ROLES },
  { method: 'POST', path: '/api/v1/auth/logout', body: {}, allow: SESSION },
  { method: 'DELETE', path: '/api/v1/me', body: { password: 'not the password' }, allow: ACCOUNTS },
  // The session is checked first, then the body: an empty one is refused before any hash (T375).
  { method: 'POST', path: '/api/v1/me/password', body: {}, allow: ACCOUNTS, mode: 'local' },
  { method: 'GET', path: '/api/v1/me/matches', allow: ACCOUNTS },
  { method: 'GET', path: '/api/v1/me/export', allow: ACCOUNTS },
  { method: 'POST', path: '/api/v1/dev/sign-in', body: { as: 'nobody' }, allow: ROLES, dev: true },
  // Development only and outside any session: the load check's cleanup (no load account here).
  { method: 'DELETE', path: '/api/v1/dev/load-accounts', allow: ROLES, dev: true },
  { method: 'POST', path: '/api/v1/dev/quicktest', body: { bots: 0 }, allow: ACCOUNTS, dev: true },
  // A crashed page may have lost its session, so the record needs none (O219).
  { method: 'POST', path: '/api/v1/dev/client-error', body: {}, allow: ROLES, dev: true },
  { method: 'GET', path: '/api/v1/admin/settings', allow: ADMIN_VIEW },
  { method: 'GET', path: '/api/v1/admin/settings/:id', allow: ADMIN_VIEW },
  { method: 'PUT', path: '/api/v1/admin/settings/:id', body: {}, allow: ADMIN_VIEW },
  { method: 'GET', path: '/api/v1/admin/settings/:id/versions', allow: ADMIN_VIEW },
  { method: 'POST', path: '/api/v1/admin/settings/:id/rollback', body: {}, allow: ADMIN_VIEW },
  { method: 'GET', path: '/api/v1/admin/rounds/live', allow: ADMIN_VIEW },
  { method: 'GET', path: '/api/v1/admin/rounds/:id', allow: ADMIN_VIEW },
  { method: 'POST', path: '/api/v1/admin/rounds/:id/abort', body: {}, allow: ABORT },
  { method: 'POST', path: '/api/v1/admin/matches/:id/kick', body: {}, allow: MANAGE },
  {
    method: 'POST',
    path: '/api/v1/admin/rounds/:id/results/:playerKey/remove',
    body: {},
    allow: ADJUST,
  },
  { method: 'GET', path: '/api/v1/me/2fa', allow: ACCOUNTS },
  // Setup draws an unconfirmed factor only; the code routes refuse the empty body.
  { method: 'POST', path: '/api/v1/me/2fa/setup', body: {}, allow: ACCOUNTS },
  { method: 'POST', path: '/api/v1/me/2fa/confirm', body: {}, allow: ACCOUNTS },
  { method: 'POST', path: '/api/v1/me/2fa/step-up', body: {}, allow: ACCOUNTS },
  { method: 'POST', path: '/api/v1/me/2fa/disable', body: {}, allow: ACCOUNTS },
  { method: 'GET', path: '/api/v1/admin/audit', allow: AUDIT },
  { method: 'GET', path: '/api/v1/admin/audit/verify', allow: AUDIT },
  { method: 'GET', path: '/api/v1/admin/accounts', allow: ADMIN_VIEW },
  { method: 'GET', path: '/api/v1/admin/abuse', allow: ABUSE },
  { method: 'POST', path: '/api/v1/admin/accounts/:id/suspend', body: {}, allow: SUSPEND },
  { method: 'POST', path: '/api/v1/admin/accounts/:id/unsuspend', body: {}, allow: SUSPEND },
  { method: 'POST', path: '/api/v1/admin/accounts/:id/roles', body: {}, allow: ROLE_ASSIGN },
  { method: 'POST', path: '/api/v1/admin/accounts/:id/roles/remove', body: {}, allow: ROLE_ASSIGN },
  { method: 'GET', path: '/api/v1/games', allow: ROLES },
  { method: 'GET', path: '/api/v1/matches', allow: ROLES },
  { method: 'POST', path: '/api/v1/matches', body: {}, allow: CREATORS },
  { method: 'GET', path: '/api/v1/matches/:code', allow: ROLES },
  // A round runs in the match: the host's call is answered ROUND_RUNNING.
  { method: 'POST', path: '/api/v1/matches/:code/rounds', body: { season: 'spring' }, allow: HOST },
  // A series' host routes (04 §4.8 rule 7): the match is no series, so the host gets NOT_A_SERIES.
  { method: 'PUT', path: '/api/v1/matches/:code/next-round', body: { settings: {} }, allow: HOST },
  { method: 'POST', path: '/api/v1/matches/:code/next-round/start', body: {}, allow: HOST },
  { method: 'POST', path: '/api/v1/matches/:code/close', body: {}, allow: HOST, on: 'spare' },
  {
    method: 'POST',
    path: '/api/v1/matches/:code/abort',
    body: { reason: 'authz' },
    allow: HOST,
    on: 'spare',
  },
  // The host's "Show on the website" (O125).
  { method: 'PUT', path: '/api/v1/matches/:code/website', body: { show: true }, allow: HOST },
  { method: 'POST', path: '/api/v1/matches/:code/join', body: {}, allow: JOINERS, on: 'spare' },
  { method: 'POST', path: '/api/v1/matches/:code/leave', body: {}, allow: JOINERS, on: 'spare' },
  // Teams are locked while the round runs.
  { method: 'POST', path: '/api/v1/matches/:code/team', body: { team: 'spring' }, allow: JOINERS },
  // A player's own pre-picks (04 §4.8 rule 8): a guess game has none, its players get PREFS_OFF.
  { method: 'GET', path: '/api/v1/matches/:code/prefs', allow: ROSTER },
  { method: 'PUT', path: '/api/v1/matches/:code/prefs', body: { prefs: {} }, allow: ROSTER },
  { method: 'POST', path: '/api/v1/rounds/:id/start', body: {}, allow: HOST },
  { method: 'POST', path: '/api/v1/rounds/:id/end', body: {}, allow: HOST },
  { method: 'POST', path: '/api/v1/rounds/:id/abort', body: {}, allow: HOST },
  { method: 'GET', path: '/api/v1/rounds/:id/state', allow: WATCHERS },
  // Out of range: refused for a roster player without a cooldown, NOT_IN_ROUND for the rest.
  {
    method: 'POST',
    path: '/api/v1/rounds/:id/guesses',
    body: { value: 1_000_001 },
    allow: ROSTER,
    on: 'live',
  },
  { method: 'GET', path: '/api/v1/rounds/:id/result', allow: ROLES },
  { method: 'GET', path: '/api/v1/rounds/:id/verify', allow: ROLES },
  { method: 'GET', path: '/api/v1/seasons/current', allow: ROLES },
  { method: 'GET', path: '/api/v1/admin/seasons/feed', allow: SEASONS },
  { method: 'POST', path: '/api/v1/admin/seasons/feed/refresh', body: {}, allow: SEASONS },
  { method: 'GET', path: '/api/v1/admin/halving-days', allow: SEASONS },
  { method: 'POST', path: '/api/v1/admin/halving-days', body: {}, allow: SEASONS },
  { method: 'DELETE', path: '/api/v1/admin/halving-days/:day/:token', allow: SEASONS },
  { method: 'GET', path: '/api/v1/leaderboards', allow: ROLES },
  { method: 'GET', path: `/api/v1/leaderboards/${PERIOD}`, allow: ROLES },
  { method: 'GET', path: `/api/v1/leaderboards/${PERIOD}/me`, allow: ACCOUNTS },
  { method: 'GET', path: `/api/v1/leaderboards/${PERIOD}/teams`, allow: ROLES },
  { method: 'GET', path: '/api/v1/players/:displayName', allow: ROLES },
  {
    method: 'POST',
    path: '/api/v1/admin/leaderboard-adjustments',
    body: { periodId: NO_ONE, displayName: 'nobody-here', delta: 1, reason: 'authz matrix' },
    allow: ADJUST,
  },
  // The chat (builtin provider): watchers read, chat.send reports, chat.moderate moderates.
  // Every target is missing (NO_ONE) or every body invalid, so nothing changes.
  { method: 'GET', path: '/api/v1/chat/config', allow: ROLES },
  { method: 'GET', path: '/api/v1/chat/rooms/lobby', allow: WATCHERS },
  { method: 'GET', path: '/api/v1/chat/rooms/match/:code', allow: WATCHERS },
  { method: 'GET', path: '/api/v1/chat/rooms/:roomId/messages', allow: WATCHERS },
  {
    method: 'POST',
    path: '/api/v1/chat/messages/:id/report',
    body: { reason: 'authz' },
    allow: JOINERS,
  },
  { method: 'GET', path: '/api/v1/admin/moderation/reports', allow: MODERATE },
  {
    method: 'POST',
    path: '/api/v1/admin/moderation/reports/:id/resolve',
    body: {},
    allow: MODERATE,
  },
  { method: 'POST', path: '/api/v1/admin/chat/messages/:id/delete', body: {}, allow: MODERATE },
  { method: 'GET', path: '/api/v1/admin/chat/sanctions', allow: MODERATE },
  { method: 'POST', path: '/api/v1/admin/chat/sanctions', body: {}, allow: MODERATE },
  { method: 'POST', path: '/api/v1/admin/chat/sanctions/:id/lift', body: {}, allow: MODERATE },
  { method: 'PATCH', path: '/api/v1/admin/chat/rooms/:id', body: {}, allow: MODERATE },
  { method: 'GET', path: '/api/v1/admin/profanity-lists', allow: MODERATE },
  { method: 'PUT', path: '/api/v1/admin/profanity-lists/:id', body: {}, allow: MODERATE },
  // The public read API and the embed config (07 §1): anyone, nothing to change.
  { method: 'GET', path: '/api/v1/public/embed-config', allow: ROLES },
  { method: 'GET', path: '/api/v1/public/matches/open', allow: ROLES },
  { method: 'GET', path: '/api/v1/public/rounds/current', allow: ROLES },
  { method: 'GET', path: '/api/v1/public/leaderboards/current', allow: ROLES },
  { method: 'GET', path: '/api/v1/public/rounds/:id/result', allow: ROLES },
  { method: 'GET', path: '/api/v1/public/season', allow: ROLES },
  // The website's open-rounds status (07 §8, O124).
  { method: 'GET', path: '/api/public/open-rounds', allow: ROLES },
  // integration.manage: invalid bodies, missing targets.
  { method: 'GET', path: '/api/v1/admin/embed-origins', allow: INTEGRATION },
  { method: 'POST', path: '/api/v1/admin/embed-origins', body: {}, allow: INTEGRATION },
  { method: 'DELETE', path: '/api/v1/admin/embed-origins', allow: INTEGRATION },
  { method: 'GET', path: '/api/v1/admin/identity-providers', allow: INTEGRATION },
  { method: 'POST', path: '/api/v1/admin/identity-providers', body: {}, allow: INTEGRATION },
  { method: 'PUT', path: '/api/v1/admin/identity-providers/:id', body: {}, allow: INTEGRATION },
  { method: 'DELETE', path: '/api/v1/admin/identity-providers/:id', allow: INTEGRATION },
  { method: 'GET', path: '/api/v1/admin/webhooks', allow: INTEGRATION },
  { method: 'POST', path: '/api/v1/admin/webhooks', body: {}, allow: INTEGRATION },
  { method: 'PUT', path: '/api/v1/admin/webhooks/:id', body: {}, allow: INTEGRATION },
  { method: 'DELETE', path: '/api/v1/admin/webhooks/:id', allow: INTEGRATION },
  { method: 'GET', path: '/api/v1/admin/webhooks/:id/deliveries', allow: INTEGRATION },
];

// What a path's parameters are filled with, besides the match and round.
export const PARAMS: Readonly<Record<string, string>> = {
  ':displayName': 'dev-host',
  ':day': 'x',
  ':token': 'y',
  ':roomId': NO_ONE,
  ':playerKey': 'nobody-here',
  '*': 'index.html',
};
export const ACCOUNT_PARAM = NO_ONE;
export const SETTINGS_DOCUMENT = 'matchmaking';

// Every intent of the gateway (INTENT_TYPES); anonymous sockets are refused at the handshake.
// `round` is the ended round, `live` the running one, `code` the host's match.
interface Ids {
  readonly code: string;
  readonly round: string;
  readonly live: string;
}
export const INTENTS: Readonly<
  Record<string, { readonly data: (ids: Ids) => object; readonly allow: readonly Role[] }>
> = {
  'match.watch': { data: ({ code }) => ({ code }), allow: WATCHERS },
  'match.unwatch': { data: ({ code }) => ({ code }), allow: SESSION },
  'time.sync': { data: () => ({}), allow: SESSION },
  guess: { data: ({ live }) => ({ roundId: live, value: 1_000_001 }), allow: ROSTER },
  'team.choose': { data: ({ code }) => ({ code, team: 'spring' }), allow: JOINERS },
  'match.prefs': { data: ({ code }) => ({ code, prefs: {} }), allow: ROSTER },
  'round.start': { data: ({ round }) => ({ roundId: round }), allow: HOST },
  'round.end': { data: ({ round }) => ({ roundId: round }), allow: HOST },
  // Without a reason: the host's call is answered VALIDATION_FAILED.
  'round.abort': { data: ({ round }) => ({ roundId: round }), allow: HOST },
  // A room that does not exist: allowed callers are answered NOT_FOUND.
  'chat.join': { data: () => ({ roomId: NO_ONE }), allow: WATCHERS },
  'chat.leave': { data: () => ({ roomId: NO_ONE }), allow: SESSION },
  'chat.send': { data: () => ({ roomId: NO_ONE, text: 'authz' }), allow: JOINERS },
};
