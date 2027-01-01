import { useState } from 'react';
import { Icon } from '@iconify/react';
import { useNuiEvent } from '../hooks/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { colorVars, ICONS, InfluenceBar, ZoneRow } from './HudParts';
import MovableBox from './MovableBox';
import { Swap, SwapNumber } from './Swap';
import classes from './WarStatUi.module.css';

const TEAMS = [
  { code: 'attacker', label: 'Attacker', color: '255, 93, 98', icon: ICONS.swords },
  { code: 'defender', label: 'Defender', color: '60, 210, 90', icon: ICONS.shield },
] as const;

export default function WarStatUi({ position, onMove }: MovableUiProps) {
  const [warUiVisible, setWarUiVisible] = useState(false);
  // Sample data shown in edit mode while no war is visible; null when not editing
  const [preview, setPreview] = useState<UiData | null>(null);

  const [uiData, setUiData] = useState<UiData | null>(null);
  const [gangStatus, setGangStatus] = useState<GangStatus[]>([]);
  const [timerData, setTimerData] = useState<TimerData | null>(null);

  /* --- NUI Events --- */
  useNuiEvent('setWarStatVisible', (data) => setWarUiVisible(data.visible));
  useNuiEvent('setUiData', setUiData);
  useNuiEvent('setGangStatus', setGangStatus);
  useNuiEvent('setTimerData', setTimerData);
  useNuiEvent<UiData>('setWarStatUiPosition', setPreview);

  const finishEditing = (next: UiPosition) => {
    fetchNui('setWarStatUiPositionData', next);
    onMove(next);
    setPreview(null);
  };

  const countdown = timerData?.countdown;
  const secondsLeft = countdown ?? (timerData ? timerData.minutes * 60 + timerData.seconds : 0);
  const time = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  // Red in the last 3 minutes
  const badgeColor = !countdown && secondsLeft < 180 ? '255, 93, 98' : '79, 217, 234';

  return (
    <MovableBox
      data={warUiVisible ? uiData : preview}
      editing={preview !== null}
      position={position}
      onDone={finishEditing}
    >
      {(shown) => (
        <>
          <ZoneRow
            zone={shown.zone}
            nameSize={1.125}
            badgeColor={badgeColor}
            badgeIcon="clock"
            badgeText={countdown ? 'Countdown' : 'War active'}
          >
            <div className={classes.time}>
              <SwapNumber text={time} />
            </div>
          </ZoneRow>

          <div className={classes.row}>
            {TEAMS.map(({ code, label, color, icon }) => {
              const team = gangStatus.find((gang) => gang.code === code);
              return (
                <div
                  key={code}
                  className={`glass ${classes.panel} ${classes.tinted} ${classes.team}`}
                  style={colorVars(color)}
                >
                  <div className={classes.teamIcon}>
                    <Icon icon={icon} width="1.1875rem" height="1.1875rem" />
                  </div>
                  <div className={classes.teamName}>
                    <div className={classes.small}>{label}</div>
                    <div className={`${classes.big} ${classes.clip}`}>
                      <Swap text={team?.gang ?? 'Gang'} />
                    </div>
                  </div>
                  <div>
                    <div className={classes.count}>
                      <SwapNumber text={`${team?.value ?? 0}`} />
                    </div>
                    <div className={classes.soft}>In zone</div>
                  </div>
                </div>
              );
            })}
          </div>

          <InfluenceBar {...shown} />
        </>
      )}
    </MovableBox>
  );
}
