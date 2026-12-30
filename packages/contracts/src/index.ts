/**
 * @file   packages/contracts/src/index.ts
 * @module contracts
 * @brief  Public entry point of @smg/contracts: every platform shape shared across the wire.
 *
 * Responsibility: the platform settings catalogue (08), the admin API shapes, and the match,
 *                 round, frame, Quick Test and season shapes the player client reads, and the
 *                 boards (match standings, leaderboards, profiles), the chat, and the integration
 *                 shapes (handoff, embed allowlist, webhooks, public read API) (06, 07), and the
 *                 session answer with a website member's Discord steps (O66), the account export
 *                 (GET /me/export, ./http/accountExport). The website's
 *                 open-rounds answer is the kit's (@seasonal/kit/server openRoundsPage).
 * Depends on:     ./withoutEval (first: no eval in a browser), ./settings/platform,
 *                 ./http/accountExport, ./http/admin, ./http/boards, ./http/chat, ./http/frames,
 *                 ./http/integration, ./http/play, ./http/session
 * Used by:        apps/server, apps/web, apps/admin, packages/application
 * Spec:           docs/spec/04-software-architecture.md §3; docs/spec/06-data-model-api-realtime.md
 */
// First, before any schema is created (DECISIONS T178).
import './withoutEval.js';

export { NEW_ACCOUNT_GAP_S } from './settings/chat.js';
export {
  IN_SEASON_POLL_DEFAULT_S,
  MATCH_PLAYERS_MAX,
  MATCH_PLAYERS_MIN,
  MATCH_TITLE_MAX,
  PLATFORM_SETTINGS,
} from './settings/platform.js';
export {
  ACCOUNT_QUERY_MAX,
  AccountQuery,
  AuditQuery,
  KickBody,
  REASON_LIMITS,
  ReasonBody,
  RoleBody,
  SettingsRollbackBody,
  SettingsUpdateBody,
  TwoFactorCodeBody,
  type AbuseRowView,
  type AccountView,
  type AuditEntryView,
  type LiveRoundView,
  type SettingInEffectView,
  type SettingsDocumentView,
  type SettingsUpdate,
  type SettingsVersionView,
  type TwoFactorSetupView,
  type TwoFactorStatusView,
} from './http/admin.js';
export {
  ChatReportBody,
  ChatResolveBody,
  ChatRoomPatchBody,
  ChatSanctionBody,
  ChatSendBody,
  CHAT_LIMITS,
  WordListBody,
  type ChatConfigView,
  type ChatEventView,
  type ChatMessageView,
  type ChatProvider,
  type ChatReportView,
  type ChatRoomView,
  type ChatSanctionView,
} from './http/chat.js';
export {
  EmbedOriginBody,
  HandoffBody,
  HANDOFF_ALGS,
  IdentityProviderBody,
  IdentityProviderChange,
  MAPPED_ROLES,
  WEBHOOK_EVENTS,
  WebhookEndpointBody,
  type EmbedConfigView,
  type EmbedOriginView,
  type IdentityProviderView,
  type PublicCurrentRoundView,
  type PublicLeaderboardView,
  type PublicMatchView,
  type PublicRoundResultView,
  type WebhookDeliveryView,
  type WebhookEndpointCreated,
  type WebhookEndpointView,
  type WebhookEvent,
  type WebhookPayload,
} from './http/integration.js';
export {
  AdjustmentBody,
  type Adjustment,
  type LeaderboardPageView,
  type LeaderboardPeriodView,
  type LeaderboardRowView,
  type MatchStandingView,
  type PlayerProfileView,
  type TeamLeagueRowView,
} from './http/boards.js';
export type {
  ClosestRowView,
  FrameEventView,
  GameInfoView,
  InactivityView,
  MatchDetailsView,
  MatchEndView,
  MatchOwnKey,
  MatchOwnParts,
  MatchPublicKey,
  MatchPublicParts,
  MatchPushView,
  MatchSummaryView,
  PlayerResultView,
  QuickTestStartedView,
  RosterRowView,
  RoundFrameView,
  RoundStateView,
  SeasonsCurrentView,
  SettingRefusalView,
} from './http/play.js';
export {
  applyView,
  frameStep,
  splitView,
  stepMatch,
  type FrameChannel,
  type FrameCounters,
  type FrameStep,
  type MatchCounters,
  type MatchStepResult,
  type ViewPush,
} from './http/frames.js';
export type { SeasonName, TeamName } from './http/teams.js';
export type { AccountExportView } from './http/accountExport.js';
export {
  DISPLAY_NAME,
  DISPLAY_NAME_MAX,
  DISPLAY_NAME_MIN,
  MAX_PLAYER_STEPS,
  PlayerStep,
  SESSION_ENDED_HEADER,
  type PlayerStepView,
  type SessionView,
} from './http/session.js';
