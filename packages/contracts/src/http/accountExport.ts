/**
 * @file   packages/contracts/src/http/accountExport.ts
 * @module contracts/http
 * @brief  The shape of GET /me/export: a person's own data as one JSON document.
 *
 * Responsibility: name every kind of row docs/PRIVACY-DATA.md lists for one account, as the
 *                 server writes them into the downloaded file. Times are ISO strings. What is
 *                 not here is a secret, not the person's data: the password hash, the two-factor
 *                 secret and recovery codes, and the sessions' token hashes and CSRF tokens.
 *                 A round's secret is not stored in a table (it comes from the sealed seed), so it
 *                 is never in the file; the account's own moves appear only for rounds that ended.
 * Depends on:     (nothing)
 * Used by:        ../index, apps/server (auth/accountExport), apps/web (account)
 * Spec:           docs/spec/06-data-model-api-realtime.md §3; docs/PRIVACY-DATA.md
 */

interface AccountExportAccount {
  readonly id: string;
  // Standalone accounts only; a website account has none.
  readonly email: string | null;
  readonly emailVerifiedAt: string | null;
  readonly displayName: string;
  readonly status: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly lastLoginAt: string | null;
  // Website mode: the Discord steps the website sent.
  readonly steps: readonly unknown[];
  // Website mode: the code of the player figure the website sent (kit K153), or null.
  readonly figure: string | null;
  readonly roles: readonly string[];
}

interface AccountExportMatch {
  readonly code: string;
  readonly title: string;
  readonly gameId: string;
  readonly status: string;
  readonly joinedAt: string;
  readonly leftAt: string | null;
  readonly state: string;
  readonly team: string | null;
  // The player's own choices in this match (Mind Games' pre-picks), if any.
  readonly prefs: unknown;
}

interface AccountExportResult {
  readonly matchCode: string;
  readonly roundIndex: number;
  readonly place: number | null;
  readonly solved: boolean;
  readonly guesses: number;
  readonly team: string | null;
  readonly points: number;
  readonly solveAt: string | null;
}

interface AccountExportEvent {
  readonly matchCode: string;
  readonly roundIndex: number;
  readonly seq: number;
  readonly type: string;
  readonly payload: unknown;
  readonly occurredAt: string;
}

export interface AccountExportView {
  readonly exportedAt: string;
  readonly account: AccountExportAccount;
  readonly sessions: readonly {
    readonly kind: string;
    readonly createdAt: string;
    readonly lastSeenAt: string;
    readonly expiresAt: string;
    readonly revokedAt: string | null;
    readonly userAgent: string | null;
  }[];
  readonly linkedIdentities: readonly {
    readonly provider: string;
    readonly subject: string;
    readonly claims: unknown;
    readonly linkedAt: string;
  }[];
  readonly gamePreferences: readonly {
    readonly gameId: string;
    readonly prefs: unknown;
    readonly updatedAt: string;
  }[];
  readonly matches: readonly AccountExportMatch[];
  readonly results: readonly AccountExportResult[];
  readonly standings: readonly {
    readonly matchCode: string;
    readonly points: number;
    readonly wins: number;
    readonly rank: number;
  }[];
  readonly roundEvents: readonly AccountExportEvent[];
  readonly leagueEntries: readonly {
    readonly period: string;
    readonly points: number;
    readonly wins: number;
    readonly solves: number;
    readonly matches: number;
  }[];
  readonly leagueAwards: readonly {
    readonly period: string;
    readonly matchCode: string;
    readonly points: number;
    readonly wins: number;
    readonly solves: number;
    readonly place: number;
  }[];
  readonly boardAdjustments: readonly {
    readonly period: string;
    readonly delta: number;
    readonly reason: string;
    readonly createdAt: string;
  }[];
  readonly abuseSignals: readonly {
    readonly kind: string;
    // For a failed sign-in, the IP address it came from.
    readonly detail: string;
    readonly weight: number;
    readonly at: string;
  }[];
  readonly chatMessages: readonly {
    // `lobby`, or the code of the match whose room it was written in.
    readonly room: string;
    readonly body: string;
    readonly bodyShown: string;
    readonly createdAt: string;
    readonly removedAt: string | null;
  }[];
  readonly chatReports: readonly {
    readonly reason: string;
    readonly status: string;
    readonly createdAt: string;
  }[];
  readonly chatSanctions: readonly {
    readonly kind: string;
    readonly scope: string;
    readonly reason: string;
    readonly createdAt: string;
    readonly expiresAt: string | null;
    readonly liftedAt: string | null;
  }[];
}
