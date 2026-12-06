import { writeFileSync } from 'node:fs';

import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

type V = 'pawn' | 'scarf' | 'round';
interface P {
  v: V;
  color: string | null;
  own?: boolean;
  cheer?: boolean;
}

const INK = '#2b2f3a';
const SKIN = '#f3d3b0';
const NEUTRAL = '#aeb7c6';

function face(cy: number): ReactElement[] {
  return [
    h('circle', { key: 'e1', cx: 16.5, cy, r: 1.3, fill: INK }),
    h('circle', { key: 'e2', cx: 23.5, cy, r: 1.3, fill: INK }),
    h('path', {
      key: 's',
      d: `M16.5 ${cy + 3.5} Q20 ${cy + 6.5} 23.5 ${cy + 3.5}`,
      fill: 'none',
      stroke: INK,
      strokeWidth: 1.4,
      strokeLinecap: 'round',
    }),
  ];
}

function arms(body: string): ReactElement[] {
  const arm = (d: string, hx: number, key: string) => [
    h('path', { key, d, fill: 'none', stroke: body, strokeWidth: 5, strokeLinecap: 'round' }),
    h('circle', { key: key + 'h', cx: hx, cy: 10, r: 2.8, fill: SKIN }),
  ];
  return [...arm('M10 34 L5 12', 5, 'l'), ...arm('M30 34 L35 12', 35, 'r')];
}

function Fig(p: P): ReactElement {
  const accent = p.color ?? NEUTRAL;
  const body = p.color === null ? NEUTRAL : '#7a86a0';
  const kids: ReactElement[] = [];
  if (p.cheer) kids.push(...arms(body));
  if (p.v === 'pawn') {
    kids.push(
      h('ellipse', {
        key: 'b',
        cx: 20,
        cy: 44,
        rx: 15,
        ry: 3.4,
        fill: accent,
        stroke: INK,
        strokeWidth: 1.2,
      }),
      h('path', {
        key: 'bd',
        d: 'M8 43 C8 31 13 28 20 28 C27 28 32 31 32 43 Z',
        fill: body,
        stroke: INK,
        strokeWidth: 1.2,
      }),
      h('circle', { key: 'hd', cx: 20, cy: 19, r: 9, fill: SKIN, stroke: INK, strokeWidth: 1.2 }),
      ...face(19),
    );
  } else if (p.v === 'scarf') {
    kids.push(
      h('path', {
        key: 'bd',
        d: 'M4 46 Q4 30 20 29 Q36 30 36 46 Z',
        fill: body,
        stroke: INK,
        strokeWidth: 1.2,
      }),
      h('circle', { key: 'hd', cx: 20, cy: 19, r: 8.5, fill: SKIN, stroke: INK, strokeWidth: 1.2 }),
      ...face(19),
      h('path', {
        key: 'sc',
        d: 'M11 29.5 Q20 34 29 29.5 L29.5 34 Q20 39 10.5 34 Z',
        fill: accent,
        stroke: INK,
        strokeWidth: 1.2,
      }),
      h('path', {
        key: 'st',
        d: 'M26 34 L28 43 L32 42 L30 33 Z',
        fill: accent,
        stroke: INK,
        strokeWidth: 1.2,
      }),
    );
  } else {
    kids.push(
      h('circle', { key: 'bd', cx: 20, cy: 33, r: 13, fill: body, stroke: INK, strokeWidth: 1.2 }),
      h('circle', {
        key: 'hd',
        cx: 20,
        cy: 20,
        r: 10.5,
        fill: SKIN,
        stroke: INK,
        strokeWidth: 1.2,
      }),
      h('path', {
        key: 'cap',
        d: 'M9.5 18 A10.5 10.5 0 0 1 30.5 18 Z',
        fill: accent,
        stroke: INK,
        strokeWidth: 1.2,
      }),
      h('circle', {
        key: 'pm',
        cx: 20,
        cy: 7.5,
        r: 2.4,
        fill: accent,
        stroke: INK,
        strokeWidth: 1,
      }),
      ...face(22),
    );
  }
  if (p.own) {
    kids.push(
      h('path', {
        key: 'cr',
        d: 'M12 8.5 L13.5 1.5 L17 5 L20 0.5 L23 5 L26.5 1.5 L28 8.5 Z',
        fill: '#f2b705',
        stroke: '#6b4a00',
        strokeWidth: 1.1,
        strokeLinejoin: 'round',
      }),
    );
  }
  return h('svg', { viewBox: '-2 -1 44 50', width: 64, height: 70 }, ...kids);
}

const SEASONS: [string, string | null][] = [
  ['neutral', null],
  ['spring', '#7aa63a'],
  ['summer', '#e8742a'],
  ['autumn', '#f5a623'],
  ['winter', '#1ea7fd'],
];

const rows = (['pawn', 'scarf', 'round'] as const).map((v) =>
  h(
    'div',
    { key: v, style: { display: 'flex', gap: 16, alignItems: 'flex-end', marginBottom: 14 } },
    h('b', { style: { width: 60, font: '14px sans-serif', color: '#fff' } }, v),
    ...SEASONS.map(([n, c]) => h('div', { key: n, title: n }, h(Fig, { v, color: c }))),
    h(Fig, { v, color: '#e8742a', own: true }),
    h(Fig, { v, color: '#1ea7fd', cheer: true }),
    h(
      'div',
      { style: { transform: 'scale(.5)', transformOrigin: 'bottom left', width: 32 } },
      h(Fig, { v, color: '#7aa63a' }),
    ),
    h(
      'div',
      { style: { transform: 'scale(.5)', transformOrigin: 'bottom left', width: 32 } },
      h(Fig, { v, color: null }),
    ),
  ),
);

const html = `<body style="margin:0;padding:20px;background:#2c5d45;width:900px">${renderToStaticMarkup(h('div', null, ...rows))}</body>`;
writeFileSync('logs/figs.html', html);
