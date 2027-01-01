/**
 * @file   games/guess-the-number/web/PlayerPanel.tsx
 * @module games/guess-the-number/web
 * @brief  The player's two parts: the round's scene, and the input row as the bar under it.
 *
 * Responsibility: `PlayerPanel` is the player's scene, the studio (./Studio, O208): the range
 *                 block's facts with Spring Herald's hint ("Free hint: …", O35) and, in a Leaf
 *                 Fall round, the fallen numbers (T115), the LED panel, "Just in" and the
 *                 ranking; the platform draws it in the stage and keeps the whole list with
 *                 the events in its Log panel. `GuessInput` is the input row, placed by the
 *                 platform as the bar across the scene's foot (on a phone under the studio):
 *                 the platform's cooldown ring, a number field that takes
 *                 a minus sign (with the shared ± button of @smg/ui where negative numbers are
 *                 possible, since phone keypads often lack one, T57) and a large Guess button
 *                 that reads "Wait 6 s" during the cooldown (`buttonText`, T125); Enter sends.
 *                 Guess waits while a guess is on its way, and the field is emptied only if
 *                 it still holds the guess sent, so nothing typed is lost (T76). The field takes whole numbers from −1 000 000 000 to 1 000 000 000
 *                 (T53). The game's own refusals are shown in plain words; the platform's are
 *                 shown by the platform. A fallen number gets "Already fallen." at once,
 *                 without being sent (O37).
 * Depends on:     react, @seasonal/kit/react (ActionMessage), @smg/game-sdk (props, buttonText), @smg/ui (sign toggle),
 *                 @smg-game/guess-the-number (types, limit), ./FallenNumbers (leafFallOn),
 *                 ./Studio, ./text
 * Used by:        ./index
 * Spec:           docs/spec/02-game-guess-the-number.md §6, §12, §12.1; docs/spec/03-seasonal-specials.md §2.1, §2.4
 */
import { GUESS_LIMIT, type PlayerView } from '@smg-game/guess-the-number';
import { ActionMessage } from '@seasonal/kit/react';
import { buttonText, type PlayerPanelProps } from '@smg/game-sdk';
import { flipSign, SignToggle } from '@smg/ui';
import { useState, type ReactElement, type ReactNode, type SyntheticEvent } from 'react';

import { leafFallOn } from './FallenNumbers.js';
import { Studio } from './Studio.js';
import { gtnText } from './text.js';

// The platform hands its cooldown ring in, to sit at the start of the input row.
type GtnPlayerProps = PlayerPanelProps & { readonly ring?: ReactNode };

// A whole number the field takes, or null.
function parsed(text: string): number | null {
  const t = text.trim().replace('−', '-');
  if (!/^-?\d+$/.test(t)) return null;
  const n = Number(t);
  return Math.abs(n) <= GUESS_LIMIT ? n : null;
}

// The field's text, the game's refusal line, sending, and flipping the sign.
function useGuess(act: PlayerPanelProps['act'], removed: readonly number[]) {
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  // A guess on its way: Guess waits for its answer, so the next one is never sent early.
  const [sending, setSending] = useState(false);
  const submit = (e: SyntheticEvent): void => {
    e.preventDefault();
    const n = parsed(value);
    if (n === null) {
      setMessage(gtnText.code('INVALID_ACTION'));
      return;
    }
    // A fallen number is refused at once, the server's words, nothing sent (O37); the server
    // still refuses it the same way without a cooldown should the view be behind.
    if (removed.includes(n)) {
      setMessage(gtnText.code('NUMBER_REMOVED'));
      return;
    }
    const sent = value;
    setSending(true);
    void act({ value: n })
      .then((reply) => {
        setMessage(reply.ok ? null : gtnText.code(reply.code ?? ''));
        // Empty the field only if it still holds the guess sent: text typed while the answer
        // was on its way is the player's next guess and stays.
        if (reply.ok) setValue((now) => (now === sent ? '' : now));
      })
      .finally(() => {
        setSending(false);
      });
  };
  const flip = (): void => {
    setValue(flipSign);
  };
  return { value, setValue, message, sending, submit, flip };
}

export function GuessInput(props: GtnPlayerProps): ReactElement {
  const view = props.view as PlayerView;
  const { value, setValue, message, sending, submit, flip } = useGuess(props.act, view.removed);
  const negative = view.range === null || view.range.low < 0;
  return (
    <div className="gtn-input">
      <form className="gtn-guess" onSubmit={submit}>
        {props.ring}
        <label className="sk-visually-hidden" htmlFor="gtn-value">
          Your guess
        </label>
        <input
          id="gtn-value"
          className="sk-input"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="send"
          // The range block above names the range; a phone has no room for it in the field.
          placeholder="Your guess"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
          }}
          data-testid="guess-input"
        />
        {negative ? <SignToggle label="Change the sign" onFlip={flip} /> : null}
        <button
          className="sk-btn sk-btn--primary gtn-go"
          type="submit"
          disabled={!props.canAct || sending}
          data-testid="guess-button"
        >
          {buttonText('Guess', props.waitS)}
        </button>
      </form>
      {message === null ? null : <ActionMessage tone="error">{message}</ActionMessage>}
    </div>
  );
}

// The player's round scene, the studio (./Studio, O208): the platform draws it in the stage.
export function PlayerPanel(props: PlayerPanelProps): ReactElement {
  return (
    <Studio
      view={props.view as PlayerView}
      player
      names={props.names}
      viewerKey={props.viewerKey ?? null}
      standings={props.standings}
      figures={props.figures}
      leafFall={leafFallOn(props)}
      frostMs={props.frostDelayMs}
      now={props.now}
    />
  );
}
