import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { MantineProvider } from '@mantine/core';

import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './index.css';
import '@mantine/core/styles.css';

import Countdown from './components/Countdown';
import CreateWarLayer from './components/Create/CreateWarLayer';
import DevPanel from './components/DevPanel';
import GameBlur from './components/GameBlur';
import InfluenceUI from './components/InfluenceUI';
import WarStatUi from './components/WarStatUi';
import { useNuiEvent } from './hooks/useNuiEvent';
import LocaleProvider from './providers/LocaleProvider';
import { theme } from './theme/theme';
import { fetchNui } from './utils/fetchNui';
import { isEnvBrowser } from './utils/misc';

// Past the window edge on purpose: MovableBox keeps it inside, so it lands in the bottom right corner
const BOTTOM_RIGHT: UiPosition = { x: 99999, y: 99999 };

const DEV_BACKGROUND = 'https://i.imgur.com/3pzRj9n.png';

function Root() {
  const [influencePos, setInfluencePos] = useState(BOTTOM_RIGHT);
  const [warStatPos, setWarStatPos] = useState(BOTTOM_RIGHT);

  useNuiEvent<UiPosition>('getInfluenceUiPosition', (data) => {
    if (data?.x !== undefined) setInfluencePos(data);
  });

  useNuiEvent<UiPosition>('getWarStatUiPosition', (data) => {
    if (data?.x !== undefined) setWarStatPos(data);
  });
  useEffect(() => {
    fetchNui('getInfluenceUiPosition').catch(() => {});
    fetchNui('getWarStatUiPosition').catch(() => {});
  }, []);
  return (
    <LocaleProvider>
      <MantineProvider defaultColorScheme="dark" theme={theme}>
        <GameBlur background={DEV_BACKGROUND} />
        <WarStatUi position={warStatPos} onMove={setWarStatPos} />
        <InfluenceUI position={influencePos} onMove={setInfluencePos} />
        <Countdown />
        <CreateWarLayer />
        {import.meta.env.DEV && isEnvBrowser() && <DevPanel />}
      </MantineProvider>
    </LocaleProvider>
  );
}

// Browser Background for Testing
if (isEnvBrowser()) {
  const root = document.getElementById('root');
  if (root) {
    root.style.backgroundImage = `url("${DEV_BACKGROUND}")`;
    root.style.backgroundSize = 'cover';
  }
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
