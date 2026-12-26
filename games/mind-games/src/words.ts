/**
 * @file   games/mind-games/src/words.ts
 * @module games/mind-games
 * @brief  The result's words: option names, places, the headline and the chat's round line.
 *
 * Responsibility: one wording for the result page's headline and the line beside it (02e §9,
 *                 the reference of MG-N8: "Winter wins!", "Spring and Winter win!", "Nobody wins
 *                 this round."; "Least chosen season · 25 of 30 chose · 5 made no choice", O220), the winners panel's title
 *                 ("36 winners · +1 each"), a losing option's reason ("not least chosen", "not
 *                 chosen") and the game's part of the chat's round-end line
 *                 (`reveal`, 07 §2), all from the result view only.
 * Depends on:     ./choices, ./views (types)
 * Used by:        ./module, ./index
 * Spec:           docs/spec/02e-game-mind-games.md §8, §9; docs/spec/07-integration.md §2
 */
import type { Choice } from './choices.js';
import type { ResultView } from './views.js';

export const CHOICE_NAMES: Readonly<Record<Choice, string>> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
  all: 'All',
};

const ORDINALS = ['', '', '2nd', '3rd', '4th', '5th'];

// "least chosen", "2nd least chosen", …
export const placeWords = (place: number): string =>
  place === 1 ? 'least chosen' : `${ORDINALS[place] ?? `${String(place)}th`} least chosen`;

// "Winter", "Spring and Autumn", "Spring, Summer and Autumn".
function namesOf(choices: readonly Choice[]): string {
  const names = choices.map((c) => CHOICE_NAMES[c]);
  const last = names.pop() ?? '';
  return names.length === 0 ? last : `${names.join(', ')} and ${last}`;
}

// The players whose final choice is a winning option.
const winningPlayers = (r: ResultView) => r.players.filter((p) => p.points > 0).length;

// The headline: the winning options, else that nobody won or nobody chose.
export function resultTitle(r: ResultView): string {
  if (r.entrants === 0) return 'Nobody chose this round.';
  if (r.winners.length === 0) return 'Nobody wins this round.';
  return `${namesOf(r.winners)} ${r.winners.length === 1 ? 'wins' : 'win'}!`;
}

const playersWord = (n: number) => `${String(n)} ${n === 1 ? 'player' : 'players'}`;

// Who chose and who did not, out of the players in the round (02e §9, O220): "25 of 30 chose · 5 made
// no choice". The numbers are the result view's (`entrants`, `inRound`); the one subtraction is the
// players who made no choice (the host, a bot whose pre-pick the round refused, a player who stayed away).
function chosenWords(r: ResultView): string {
  const none = Math.max(0, r.inRound - r.entrants);
  return `${String(r.entrants)} of ${String(r.inRound)} chose · ${String(none)} made no choice`;
}

// The line beside the headline: the winning place in words and who chose
// ("Least chosen season · 25 of 30 chose · 5 made no choice", the reference of MG-N8 with O220);
// just who chose when nobody did.
export function resultLine(r: ResultView): string {
  if (r.entrants === 0) return chosenWords(r);
  const place = placeWords(r.rules.winnerPlace);
  return `${place.charAt(0).toUpperCase()}${place.slice(1)} season · ${chosenWords(r)}`;
}

// The winners panel's title (02e §8.2): "36 winners · +1 each", "1 winner · +1", "3 winners ·
// +1 each, +2 for All", "1 winner · +2 for All"; null when nobody won.
export function winnersTitle(r: ResultView): string | null {
  const n = winningPlayers(r);
  if (n === 0) return null;
  // The worths are the view's, as the cards show them (./choices `worths`).
  const worth = r.rules.worth;
  const season = r.winners.find((c) => c !== 'all');
  const one = season === undefined ? '' : `+${String(worth[season])}${n === 1 ? '' : ' each'}`;
  const all = r.winners.includes('all') ? `+${String(worth.all)} for All` : '';
  return `${String(n)} ${n === 1 ? 'winner' : 'winners'} · ${[one, all].filter(Boolean).join(', ')}`;
}

// Why an option did not win: nobody chose it, or it was not at the winning place.
export const whyNot = (r: ResultView, c: Choice): string =>
  r.counts[c] === 0 ? 'not chosen' : `not ${placeWords(r.rules.winnerPlace)}`;

// The chat line's part after "Round 3:" (O32); null when nobody won, so the line says only that.
export function revealOf(result: unknown): string | null {
  const r = result as ResultView;
  if (r.winners.length === 0) return null;
  const verb = r.winners.length === 1 ? 'was' : 'were';
  const place = placeWords(r.rules.winnerPlace);
  return `${namesOf(r.winners)} ${verb} the ${place} (${playersWord(winningPlayers(r))})`;
}
