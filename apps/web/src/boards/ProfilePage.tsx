/**
 * @file   apps/web/src/boards/ProfilePage.tsx
 * @module web/boards
 * @brief  A player's public profile: numbers, boards, last rounds, staff adjustments.
 *
 * Responsibility: the display name and member-since date; matches and rounds played, round
 *                 wins, solves and best place; each board the player is on (name, rank,
 *                 points, linking to that board; one board for every game, O41); the last
 *                 rounds (match with its game and date, place or "took
 *                 part", points, a link to the round's verification page); and every staff
 *                 adjustment with its reason, public by design (Bingo 03 §11). An unknown
 *                 name says "No player with that name." A website member's Discord steps
 *                 follow the name in the heading (the kit's StepBadges, 07 §7).
 * Depends on:     react, @seasonal/kit/react (useApiGet, StepBadges), @smg/contracts
 *                 (PlayerProfileView), ../components/fields, ../lobby/games, ../shell/http,
 *                 ../shell/router, ./boardsText, ./boards.css, ../round/result.css
 * Used by:        ../shell/AppShell
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { ActionMessage, LoadState, Panel, StepBadges, useApiGet } from '@seasonal/kit/react';
import type { PlayerProfileView } from '@smg/contracts';
import type { ReactElement } from 'react';

import { gameName, useGames } from '../lobby/games.js';
import { api } from '../shell/http.js';
import { OtherPage } from '../shell/OtherPage.js';
import { hrefOf } from '../shell/router.js';
import { dateText, deltaText, placeText, pointsText, refusalText } from './boardsText.js';
import '../round/result.css';
import './boards.css';

function Facts({ p }: { readonly p: PlayerProfileView }): ReactElement {
  const facts: readonly (readonly [string, string | number])[] = [
    ['Matches played', p.matchesPlayed],
    ['Rounds played', p.roundsPlayed],
    ['Round wins', p.wins],
    ['Solves', p.solves],
    ['Best place', p.bestPlace ?? 'none yet'],
  ];
  return (
    <dl className="boards-facts" data-testid="profile-facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Boards({ p }: { readonly p: PlayerProfileView }): ReactElement {
  return (
    <Panel title="Boards" level={2} titleId="profile-boards">
      {p.boards.length === 0 ? (
        <p>Not on a board yet.</p>
      ) : (
        <ul className="boards-list" data-testid="profile-boards">
          {p.boards.map((b) => (
            <li key={b.period.id}>
              <a href={hrefOf({ name: 'leaderboard', periodId: b.period.id })}>{b.period.name}</a>:{' '}
              {b.rank === null ? 'no rank yet' : `rank ${String(b.rank)}`}, {pointsText(b.points)}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Recent({ p }: { readonly p: PlayerProfileView }): ReactElement {
  const games = useGames();
  return (
    <Panel title="Last rounds" level={2} titleId="profile-recent">
      {p.recent.length === 0 ? (
        <p>No rounds yet.</p>
      ) : (
        <div className="round-table-wrap">
          <table className="round-table" data-testid="profile-recent">
            <caption className="sk-visually-hidden">Last rounds</caption>
            <thead>
              <tr>
                <th scope="col">Match</th>
                <th scope="col">Place</th>
                <th scope="col">Points</th>
                <th scope="col">Proof</th>
              </tr>
            </thead>
            <tbody>
              {p.recent.map((r) => (
                <tr key={r.roundId}>
                  <td>
                    <a href={hrefOf({ name: 'match', code: r.matchCode })}>{r.matchTitle}</a>
                    <br />
                    <small className="smg-muted">
                      {gameName(games, r.gameId)} · {dateText(r.endedAt)}
                    </small>
                  </td>
                  <td>{placeText(r.place, r.secretMode)}</td>
                  <td>{r.points}</td>
                  <td>
                    <a href={hrefOf({ name: 'verify', roundId: r.roundId })}>Verify</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function Adjustments({ p }: { readonly p: PlayerProfileView }): ReactElement {
  return (
    <Panel title="Staff adjustments" level={2} titleId="profile-adjustments">
      {p.adjustments.length === 0 ? (
        <p>No staff adjustments.</p>
      ) : (
        <ul className="boards-list" data-testid="profile-adjustments">
          {p.adjustments.map((a) => (
            <li key={`${String(a.at)}/${a.periodName}`}>
              {a.periodName}: {deltaText(a.delta)} on {dateText(a.at)} — {a.reason}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// A normal page that scrolls as a whole (kit step B, ../shell/OtherPage).
export function ProfilePage({ displayName }: { readonly displayName: string }): ReactElement {
  return (
    <OtherPage>
      <ProfileBody displayName={displayName} />
    </OtherPage>
  );
}

function ProfileBody({ displayName }: { readonly displayName: string }): ReactElement {
  const path = `/players/${encodeURIComponent(displayName)}`;
  const profile = useApiGet<PlayerProfileView>(api, path);
  if (profile.kind === 'failed' && profile.error.status === 404) {
    return (
      <section className="sk-panel" data-testid="profile-missing">
        <h1>No player with that name.</h1>
      </section>
    );
  }
  if (profile.kind === 'failed')
    return <ActionMessage tone="error">{refusalText(profile.error)}</ActionMessage>;
  if (profile.kind !== 'ready') return <LoadState status="loading" />;
  const data = profile.value;
  return (
    <div className="smg-stack boards-page" data-testid="profile">
      <Panel
        title={
          <span className="boards-name">
            {data.displayName}
            <StepBadges steps={data.steps} />
          </span>
        }
        level={1}
        titleLook="plain"
      >
        <div className="smg-stack">
          <p className="smg-muted">Member since {dateText(data.memberSince)}</p>
          <Facts p={data} />
        </div>
      </Panel>
      <Boards p={data} />
      <Recent p={data} />
      <Adjustments p={data} />
    </div>
  );
}
