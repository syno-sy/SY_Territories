import { useState } from 'react';
import { useNuiEvent } from '../../hooks/useNuiEvent';
import CreateWar from './CreateWar';

export default function CreateWarLayer() {
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<{
    zones: SelectOption[];
    gangs: SelectOption[];
  } | null>(null);

  useNuiEvent('showCreateWarUi', (payload) => {
    setVisible(true);
    setData({
      zones: payload.zones ?? [],
      gangs: payload.gangs ?? [],
    });
  });

  useNuiEvent('hideCreateWarUi', () => {
    setVisible(false);
    setData(null);
  });

  if (!visible || !data) return null;

  return <CreateWar zones={data.zones} gangs={data.gangs} />;
}
