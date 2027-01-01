import { useEffect, useState } from 'react';
import { Portal } from '@mantine/core';
import { useNuiEvent } from '../hooks/useNuiEvent';
import Reveal from './Reveal';
import { SwapNumber } from './Swap';
import classes from './WarStatUi.module.css';

/** The big countdown before a war starts */
export default function Countdown() {
  const [data, setData] = useState<CountdownData | null>(null);
  useNuiEvent<CountdownData | false>('setCountdown', (next) => setData(next || null));

  // The game sends one message a second. None for a while: the player left the zone or it was stopped
  useEffect(() => {
    if (!data) return;
    const timeout = setTimeout(() => setData(null), 2000);
    return () => clearTimeout(timeout);
  }, [data]);

  return (
    <Reveal data={data}>
      {(shown, style) => {
        const gang = (code: GangStatus['code']) =>
          shown.gangs.find((status) => status.code === code)?.gang;
        return (
          <Portal>
            <div className={classes.countdown}>
              <div className={classes.hud} data-glass-box style={style}>
                <div className={`glass liquid ${classes.countdownPanel}`}>
                  <div className={classes.countdownLabel}>War starts in</div>
                  <div className={classes.countdownNumber}>
                    <SwapNumber text={`${shown.seconds}`} />
                  </div>
                  <div className={`${classes.countdownZone} ${classes.clip}`}>{shown.zone}</div>
                  <div className={classes.countdownGangs}>
                    <span className={`${classes.attackerName} ${classes.clip}`}>
                      {gang('attacker')}
                    </span>
                    <span>vs</span>
                    <span className={`${classes.defenderName} ${classes.clip}`}>
                      {gang('defender')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Portal>
        );
      }}
    </Reveal>
  );
}
