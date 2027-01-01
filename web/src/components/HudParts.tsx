import { CSSProperties, ReactNode } from 'react';
import { Icon } from '@iconify/react';
import { lighten } from '../utils/color';
import { Swap, SwapNumber } from './Swap';
import classes from './WarStatUi.module.css';

const icon = (paths: string) => ({
  body: `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`,
  width: 24,
  height: 24,
});

export const ICONS = {
  pin: icon(
    '<path d="M12 21c4-4.5 7-8 7-11a7 7 0 0 0-14 0c0 3 3 6.500 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
  ),
  clock: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  shield: icon(
    '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'
  ),
  swords: icon('<path d="M4 4l11 11M20 4L9 15M13 17l4-4M11 17l-4-4M16 16l4 4M8 16l-4 4"/>'),
  flag: icon('<path d="M5 21V4h13l-3 4.500 3 4.500H5"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
};

/** CSS variables for a part drawn in `color` ("r, g, b") */
export const colorVars = (color: string) =>
  ({
    '--color': color,
    '--text': lighten(color, 0.75),
    '--tint': lighten(color, 0.15),
  }) as CSSProperties;

interface ZoneRowProps {
  zone: string;
  /** rem */
  nameSize: number;
  badgeColor: string;
  badgeIcon: keyof typeof ICONS;
  badgeText: string;
  children: ReactNode;
}

/** Top row: the zone name and a coloured badge */
export function ZoneRow(props: ZoneRowProps) {
  return (
    <div className={classes.row}>
      <div className={`glass clear ${classes.panel} ${classes.zone}`}>
        <Icon
          icon={ICONS.pin}
          width="1.125rem"
          height="1.125rem"
          color="var(--mantine-primary-color-filled)"
        />
        <span className={classes.clip} style={{ fontSize: `${props.nameSize}rem` }}>
          <Swap text={props.zone} />
        </span>
      </div>
      <div
        className={`glass ${classes.panel} ${classes.tinted} ${classes.badge}`}
        style={colorVars(props.badgeColor)}
      >
        <Icon icon={ICONS[props.badgeIcon]} width="1.125rem" height="1.125rem" />
        <div>
          {props.children}
          <div className={classes.small}>{props.badgeText}</div>
        </div>
      </div>
    </div>
  );
}

export function InfluenceBar({ gang, gangColor, influence }: UiData) {
  return (
    <div
      className={`glass ${classes.panel} ${classes.tinted} ${classes.influence}`}
      style={colorVars(gangColor)}
    >
      <div className={classes.influenceText}>
        <span className={classes.clip} style={{ fontSize: '1.125rem' }}>
          <Swap text={gang} />
        </span>
        <span className={classes.influenceLabel}>Influence</span>
        <span style={{ fontSize: '1.1875rem' }}>
          <SwapNumber text={`${influence}`} />%
        </span>
      </div>
      <div className={classes.track}>
        <div className={classes.fill} style={{ width: `${influence}%` }} />
      </div>
    </div>
  );
}
