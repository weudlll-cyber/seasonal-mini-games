/**
 * @file   apps/admin/src/bench/bench.ts
 * @module admin/bench
 * @brief  The admin app's screen bench (kit K319): each area's page read from the page, and drawn from a recording.
 *
 * Responsibility: an area of the admin app (Live, Settings, Accounts, ...) is a page whose picture depends on what the
 *                 server answered it, so its reading is those answers: `probe` keeps the last answer to every GET the
 *                 page made (its session included, without the CSRF token) and offers them as `window.__admin.read(area)`
 *                 for the area the address shows. `mount` is the other way round: it reads the recording the address
 *                 names (`?bench=<area>`, a file of ./recordings or one a test hands over in `window.__benchRecordings`),
 *                 sets the address to the area and answers every call of the page from the recording, so the page itself,
 *                 the same `App`, draws the same screen without a server. A call the recording has no answer for is
 *                 answered 404. Keys and values the kit's recorder takes for secrets are stood in for (@smg/ui
 *                 `scrubbed`): a path and a query are kept in parts, so an id in one is the same stand-in as in a body.
 *                 Development builds only (./benchBuilt).
 * Depends on:     @smg/ui (scrubbed, unscrubbed)
 * Used by:        ../main, e2e/benchAdmin.spec.ts
 * Spec:           docs/spec/10-repository-structure.md (the screen bench)
 */
import { scrubbed, scrubbedKeys, unscrubbed } from '@smg/ui';

// One answer the page got: the call in parts, and the body.
interface Call {
  readonly path: readonly string[];
  readonly query: readonly (readonly [string, string])[];
  readonly body: unknown;
}

export interface AdminProps {
  readonly hash: string;
  readonly calls: readonly Call[];
}

export interface Recording {
  readonly version: number;
  readonly screen: string;
  readonly props: unknown;
  readonly state: { readonly now: number };
}

declare global {
  interface Window {
    __admin?: { read: (screen: string, keysOnly?: boolean) => unknown };
    __benchRecordings?: Readonly<Record<string, unknown>>;
    __benchUsed?: string;
  }
}

const RECORDINGS = import.meta.glob<unknown>('./recordings/*.json', {
  eager: true,
  import: 'default',
});

const areaOf = (): string => window.location.hash.replace(/^#\/?/, '').split('/')[0] ?? '';

function partsOf(url: string): Pick<Call, 'path' | 'query'> {
  const at = new URL(url, window.location.href);
  return {
    path: at.pathname.split('/').filter((part) => part !== ''),
    query: [...at.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b)),
  };
}

const pairText = ([k, v]: readonly [string, string]): string => `${k}=${v}`;

const keyOf = ({ path, query }: Pick<Call, 'path' | 'query'>): string =>
  `${path.join('/')}?${query.map(pairText).join('&')}`;

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.href : input.url;
}

// The answers the page got to its GETs, the last for each call; the session without the CSRF token.
const answers = new Map<string, Call>();

export function probe(): void {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const response = await real(input, init);
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    if (method === 'GET' && response.ok) {
      const body: unknown = await response
        .clone()
        .json()
        .catch(() => undefined);
      if (body !== undefined) {
        const parts = partsOf(urlOf(input));
        const safe =
          parts.path.at(-1) === 'session' && body !== null && typeof body === 'object'
            ? { ...body, csrfToken: null }
            : body;
        answers.set(keyOf(parts), { ...parts, body: safe });
      }
    }
    return response;
  };
  window.__admin = {
    // `keysOnly`: the keys' stand-ins without the values' (a test that draws the reading at once keeps every name as long as it is).
    read: (screen, keysOnly = false) =>
      screen === areaOf()
        ? {
            props: (keysOnly ? scrubbedKeys : scrubbed)({
              hash: areaOf(),
              calls: [...answers.values()],
            } satisfies AdminProps),
            state: { now: Date.now() },
          }
        : undefined,
  };
}

// The recording `name` draws: the address is set to its area and the page's calls are answered from it.
export function mount(name: string): string | null {
  const handed = window.__benchRecordings?.[name];
  const raw = (handed ?? RECORDINGS[`./recordings/${name}.json`]) as Recording | undefined;
  window.__benchUsed = handed === undefined ? 'the checked-in file' : "the test's recording";
  if (raw?.version !== 1) return `No recording named ${name}.`;
  const props = unscrubbed(raw.props) as AdminProps;
  const table = new Map(props.calls.map((call) => [keyOf(call), call.body]));
  window.history.replaceState(null, '', `#/${props.hash}`);
  window.fetch = (input) => {
    const body = table.get(keyOf(partsOf(urlOf(input))));
    const json = (status: number, value: unknown): Promise<Response> =>
      Promise.resolve(
        new Response(JSON.stringify(value), {
          status,
          headers: { 'content-type': 'application/json' },
        }),
      );
    return body === undefined ? json(404, { code: 'NOT_FOUND' }) : json(200, body);
  };
  return null;
}
