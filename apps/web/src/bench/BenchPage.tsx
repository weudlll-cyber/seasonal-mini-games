/**
 * @file   apps/web/src/bench/BenchPage.tsx
 * @module web/bench
 * @brief  The screen bench's page (K308, K319): draws a screen of a played match from its recording.
 *
 * Responsibility: `#/bench/<name>` reads the checked-in recording `./recordings/<name>.json` (bundled
 *                 with the page: no request for it) and mounts the screen it names (`MOUNTS`, one
 *                 function per screen name, the recording in and the element out: the kit's
 *                 `ScreenMount`; a test may hand it a recording in `window.__benchRecordings`) in the same frame the live screen has (../match/MatchPage). A
 *                 recording that cannot be drawn shows one line saying why (`data-sk-bench-error`).
 *                 The window, the pixel ratio and the clock are the page's own, so a picture of it
 *                 is taken like one of any screen.
 * Depends on:     react, ./benchProbe (BenchRoundProps), ../round/RoundScreen
 * Used by:        ./benchBuilt (lazy), e2e/bench.spec.ts
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import type { ReactElement } from 'react';

import { DockedMatch } from '../match/DockedMatch.js';
import { RoundScreen } from '../round/RoundScreen.js';
import { BuildBadge } from '../shell/BuildBadge.js';
import type { BenchRoundProps } from './benchProbe.js';
import { restored } from './redaction.js';

interface Recording {
  readonly version: number;
  readonly screen: string;
  readonly props: unknown;
  readonly state: { readonly now: number };
}

// A test can hand the page a recording it has just read from a live screen (e2e/bench.spec): the
// bench draws it as it draws a checked-in one.
declare global {
  interface Window {
    __benchRecordings?: Readonly<Record<string, unknown>>;
  }
}

const RECORDINGS = import.meta.glob<unknown>('./recordings/*.json', {
  eager: true,
  import: 'default',
});

// The frame of a running round: the page's own (../match/MatchPage, ../match/DockedMatch) without its chat,
// inside the shell's main box and with the build badge under it, as the live page lays them out.
const MOUNTS: Readonly<Record<string, (recording: Recording) => ReactElement>> = {
  round: (recording) => {
    const p = recording.props as BenchRoundProps;
    const state = restored(p.state);
    if (state.status === 'ended' || state.status === 'aborted') {
      return problem(
        'The result is drawn inside the match page; only a running round is drawn here.',
      );
    }
    return (
      <>
        <main className="shell-main">
          <DockedMatch phase="live" chat={null} bar="field">
            <div className="match-live">
              <RoundScreen
                live={{ state, feed: p.feed, reload: () => Promise.resolve() }}
                gameId={p.gameId}
                viewerKey={p.viewerKey}
                host={null}
                teamPoints={p.teamPoints}
                standings={p.standings}
                chat={null}
                own={
                  p.own === null
                    ? undefined
                    : { ...p.own, save: () => Promise.resolve({ ok: true }) }
                }
                roundNo={p.roundNo}
              />
            </div>
          </DockedMatch>
        </main>
        <BuildBadge />
      </>
    );
  },
};

function problem(text: string): ReactElement {
  return <p data-sk-bench-error="">{text}</p>;
}

export function BenchPage({ name }: { readonly name: string }): ReactElement {
  const raw = (window.__benchRecordings?.[name] ?? RECORDINGS[`./recordings/${name}.json`]) as
    Recording | undefined;
  if (raw === undefined) return problem(`No recording named ${name}.`);
  if (raw.version !== 1) return problem(`The recording ${name} is version ${String(raw.version)}.`);
  const mount = MOUNTS[raw.screen];
  return mount === undefined ? problem(`No screen named ${raw.screen}.`) : mount(raw);
}
