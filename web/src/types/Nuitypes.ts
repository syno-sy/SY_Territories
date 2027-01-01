/* ------------------------------------------------------------------ */
/* Types */
/* ------------------------------------------------------------------ */

interface UiData {
  zone: string;
  gang: string;
  gangColor: string;
  influence: number;
  /** Police: holds the zone only until a gang takes it */
  holdOnly?: boolean;
}

interface GangStatus {
  code: 'defender' | 'attacker';
  gang: string;
  value: number;
  max: number;
}

interface TimerData {
  minutes: number;
  seconds: number;
  total: number;
  /** Seconds until the war starts; missing once it runs */
  countdown?: number;
}

interface CountdownData {
  seconds: number;
  zone: string;
  gangs: GangStatus[];
}

interface SelectOption {
  value: string;
  label: string;
}

interface UiPosition {
  x: number;
  y: number;
  /** Size of the box: 1 or missing is normal */
  scale?: number;
}

interface MovableUiProps {
  position: UiPosition;
  onMove: (position: UiPosition) => void;
}
