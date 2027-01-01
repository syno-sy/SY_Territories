import { useState } from 'react';
import classes from './WarStatUi.module.css';

/** Text that slides the old value out and the new one in when it changes */
export function Swap({ text }: { text: string }) {
  const [state, setState] = useState({ now: text, old: '', count: 0 });
  if (text !== state.now) setState({ now: text, old: state.now, count: state.count + 1 });

  // The count in the keys restarts the animation on every change
  return (
    <span className={classes.swap}>
      <span key={`in${state.count}`} className={state.count ? classes.swapIn : undefined}>
        {state.now}
      </span>
      {state.count > 0 && (
        <span key={`out${state.count}`} className={classes.swapOut} aria-hidden>
          {state.old}
        </span>
      )}
    </span>
  );
}

/** A number where only the digits that change move. Keys count from the right, so units stay units. */
export function SwapNumber({ text }: { text: string }) {
  return [...text].map((digit, index) => <Swap key={text.length - index} text={digit} />);
}
