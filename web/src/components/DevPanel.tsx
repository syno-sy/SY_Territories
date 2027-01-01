import { useEffect, useState } from 'react';
import { Button, Code, Group, Paper, Slider, Stack, Switch, Text } from '@mantine/core';
import { debugData } from '../utils/debugData';
import { NUI_CALLBACK_EVENT, NuiCallback } from '../utils/fetchNui';

const WAR_SECONDS = 720;
const COUNTDOWN_SECONDS = 10;

const send = (action: string, data?: unknown) => debugData([{ action, data }], 0);

/** Plays the role of the Lua client while developing in a browser. Not part of the game build. */
export default function DevPanel() {
  const [influenceBox, setInfluenceBox] = useState(true);
  const [warBox, setWarBox] = useState(true);
  const [warForm, setWarForm] = useState(false);
  const [police, setPolice] = useState(false);
  const [longNames, setLongNames] = useState(false);
  const [influence, setInfluence] = useState(75);
  const [secondsLeft, setSecondsLeft] = useState(WAR_SECONDS);
  // The form and the test button play the countdown, then the war timer
  const [running, setRunning] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [lastCallback, setLastCallback] = useState('none yet');

  const startWar = () => {
    setWarBox(true);
    setSecondsLeft(WAR_SECONDS);
    setCountdown(COUNTDOWN_SECONDS);
    setRunning(true);
  };

  const stopWar = () => {
    setRunning(false);
    setCountdown(0);
    setSecondsLeft(WAR_SECONDS);
  };

  const zone = longNames ? 'Chamberlain Hills Projects' : 'East V';
  const tva = longNames ? 'Los Santos Vagos Family' : 'TVA';

  useEffect(() => {
    const holder = police
      ? { gang: 'Police', gangColor: '92, 157, 255', holdOnly: true }
      : { gang: tva, gangColor: '255, 0, 0', holdOnly: false };
    const data = { zone, influence, ...holder };
    send(influenceBox ? 'showInfluenceUi' : 'hideInfluenceUi', data);
    send('setUiData', data);
  }, [influenceBox, zone, tva, influence, police]);

  useEffect(() => {
    send('setWarStatVisible', { visible: warBox });
  }, [warBox]);

  useEffect(() => {
    const gangs = [
      { code: 'defender', gang: tva, value: 12, max: 20 },
      { code: 'attacker', gang: 'KVA', value: 0, max: 0 },
    ];
    send('setGangStatus', gangs);
    send('setCountdown', countdown > 0 && { seconds: countdown, zone, gangs });
  }, [tva, zone, countdown]);

  useEffect(() => {
    if (!running) return;
    const timeout = setTimeout(() => {
      if (countdown > 0) setCountdown(countdown - 1);
      else setSecondsLeft(Math.max(0, secondsLeft - 1));
    }, 1000);
    return () => clearTimeout(timeout);
  }, [running, countdown, secondsLeft]);

  useEffect(() => {
    send('setTimerData', {
      minutes: Math.floor(secondsLeft / 60),
      seconds: secondsLeft % 60,
      total: WAR_SECONDS,
      countdown: countdown || undefined,
    });
  }, [secondsLeft, countdown]);

  useEffect(() => {
    if (!warForm) {
      send('hideCreateWarUi');
      return;
    }
    send('showCreateWarUi', {
      zones: [
        { value: 'eastv', label: 'East V' },
        { value: 'davis', label: 'Davis' },
      ],
      gangs: [
        { value: 'tva', label: 'TVA' },
        { value: 'kva', label: 'KVA' },
        { value: 'srra', label: 'SRRA' },
      ],
    });
  }, [warForm]);

  useEffect(() => {
    const onCallback = (event: Event) => {
      const { eventName, data } = (event as CustomEvent<NuiCallback>).detail;
      setLastCallback(`${eventName} ${JSON.stringify(data) ?? ''}`);
      if (eventName === 'createWar') startWar();
      if (eventName === 'createWar' || eventName === 'hide-create-war-ui') setWarForm(false);
    };
    window.addEventListener(NUI_CALLBACK_EVENT, onCallback);
    return () => window.removeEventListener(NUI_CALLBACK_EVENT, onCallback);
  }, []);

  const sample = { zone: 'Zone', gang: 'Gang', gangColor: '255, 255, 255', influence: 70 };

  return (
    <Paper
      withBorder
      p="sm"
      w={300}
      style={{ position: 'fixed', left: 10, bottom: 10, zIndex: 1000 }}
    >
      <Stack gap="xs">
        <Text fw={600}>Dev panel</Text>
        <Switch
          label="Influence box"
          checked={influenceBox}
          onChange={(event) => setInfluenceBox(event.currentTarget.checked)}
        />
        <Switch
          label="War box"
          checked={warBox}
          onChange={(event) => setWarBox(event.currentTarget.checked)}
        />
        <Switch
          label="Create War form"
          checked={warForm}
          onChange={(event) => setWarForm(event.currentTarget.checked)}
        />
        <Switch
          label="Held by police"
          checked={police}
          onChange={(event) => setPolice(event.currentTarget.checked)}
        />
        <Switch
          label="Long names"
          checked={longNames}
          onChange={(event) => setLongNames(event.currentTarget.checked)}
        />
        <Text size="sm">Influence: {influence}%</Text>
        <Slider value={influence} onChange={setInfluence} label={null} thumbLabel="Influence" />
        <Text size="sm">War time left: {secondsLeft}s</Text>
        <Slider
          value={secondsLeft}
          onChange={setSecondsLeft}
          max={WAR_SECONDS}
          label={null}
          thumbLabel="War time left"
        />
        <Button size="xs" onClick={running ? stopWar : startWar}>
          {running ? 'Stop war timer' : 'Test war timer'}
        </Button>
        <Group grow gap="xs">
          <Button size="xs" onClick={() => send('setInfluenceUiPosition', sample)}>
            Move influence
          </Button>
          <Button size="xs" onClick={() => send('setWarStatUiPosition', sample)}>
            Move war
          </Button>
        </Group>
        <Text size="sm">Last message to the game</Text>
        <Code block style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {lastCallback}
        </Code>
      </Stack>
    </Paper>
  );
}
