import { useState } from 'react';
import { useNuiEvent } from '../hooks/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { InfluenceBar, ZoneRow } from './HudParts';
import MovableBox from './MovableBox';
import { Swap } from './Swap';
import classes from './WarStatUi.module.css';

/* --- Component --- */
export default function InfluenceUI({ position, onMove }: MovableUiProps) {
  const [data, setData] = useState<UiData | null>(null);
  // Sample data shown in edit mode while there is no live data; null when not editing
  const [preview, setPreview] = useState<UiData | null>(null);

  useNuiEvent<UiData>('showInfluenceUi', setData);
  useNuiEvent('hideInfluenceUi', () => setData(null));
  useNuiEvent<UiData>('setInfluenceUiPosition', setPreview);

  const finishEditing = (next: UiPosition) => {
    fetchNui('setInfluenceUiPositionData', next);
    onMove(next);
    setPreview(null);
  };

  return (
    <MovableBox
      data={data ?? preview}
      editing={preview !== null}
      position={position}
      onDone={finishEditing}
    >
      {(shown) => (
        <>
          <ZoneRow
            zone={shown.zone}
            nameSize={1.25}
            badgeColor={shown.gangColor}
            badgeIcon={shown.holdOnly ? 'shield' : 'flag'}
            badgeText={shown.holdOnly ? 'Free to take' : 'Holds zone'}
          >
            <div className={`${classes.big} ${classes.clip}`}>
              <Swap text={shown.gang} />
            </div>
          </ZoneRow>
          <InfluenceBar {...shown} />
        </>
      )}
    </MovableBox>
  );
}
