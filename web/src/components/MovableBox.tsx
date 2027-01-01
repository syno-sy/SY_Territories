import {
  CSSProperties,
  PointerEvent,
  ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Box, Button, Group, Portal } from '@mantine/core';
import { useFloatingWindow } from '@mantine/hooks';
import Reveal from './Reveal';
import classes from './WarStatUi.module.css';

interface BoxProps {
  editing: boolean;
  position: UiPosition;
  /** Ends edit mode: the new position and size on "Set Position", the old ones on Escape */
  onDone: (position: UiPosition) => void;
  children: ReactNode;
  /** The show/hide animation */
  style: CSSProperties;
}

interface Props extends Omit<BoxProps, 'children' | 'style'> {
  /** null hides the box */
  data: UiData | null;
  children: (data: UiData) => ReactNode;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 2;
/** Space kept between a box and the window edge, in px. Editing leaves room for the frame. */
const EDGE = 5;
const EDIT_EDGE = 14;

export default function MovableBox({ data, children, ...box }: Props) {
  return (
    <Reveal data={data}>
      {(shown, style) => (
        <FloatingBox {...box} style={style}>
          {children(shown)}
        </FloatingBox>
      )}
    </Reveal>
  );
}

function FloatingBox({ editing, position, onDone, children, style }: BoxProps) {
  const dragged = useRef(position);
  const [scale, setScale] = useState(position.scale ?? 1);
  // A newly loaded, saved or cancelled position brings its own size
  const [from, setFrom] = useState(position);
  if (position !== from) {
    setFrom(position);
    setScale(position.scale ?? 1);
  }
  // Where a resize began: the pointer, and the box at that moment
  const start = useRef<{ x: number; y: number; scale: number; box: DOMRect } | null>(null);

  const startResize = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.parentElement!.parentElement!.getBoundingClientRect();
    start.current = { x: event.clientX, y: event.clientY, scale, box };
  };

  const resize = (event: PointerEvent<SVGSVGElement>) => {
    if (!start.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { x, y, scale: startScale, box } = start.current;
    // The corner follows the pointer along the box's diagonal, so the shape stays the same
    const grown = (event.clientX - x) * box.width + (y - event.clientY) * box.height;
    const ratio = 1 + grown / (box.width ** 2 + box.height ** 2);
    // Limited by the window only: a box at the edge is pushed inwards while it grows
    const room = Math.min(
      (window.innerWidth - 2 * EDIT_EDGE) / box.width,
      (window.innerHeight - 2 * EDIT_EDGE) / box.height
    );
    const next = Math.min(startScale * Math.min(ratio, room), MAX_SCALE);
    setScale(Math.max(next, MIN_SCALE));
  };

  const { ref, setPosition } = useFloatingWindow({
    enabled: editing,
    constrainToViewport: true,
    constrainOffset: editing ? EDIT_EDGE : EDGE,
    excludeDragHandleSelector: `.${classes.resizer}`,
    initialPosition: { top: position.y, left: position.x },
    onPositionChange: (next) => {
      dragged.current = next;
    },
  });

  // The box is pulled by its top right corner, so the bottom left one has to stay in place
  useLayoutEffect(() => {
    if (!start.current) {
      // Reset Size: the box may have grown past the window edge, so move it back in
      setPosition({ top: dragged.current.y, left: dragged.current.x });
      return;
    }
    const { box, scale: startScale } = start.current;
    setPosition({ top: box.bottom - (box.height * scale) / startScale, left: box.left });
  }, [scale, setPosition]);

  // The hook reads initialPosition only once and ignores window resizes, so apply both here.
  // setPosition keeps the box inside the window.
  useEffect(() => {
    const applyPosition = () => setPosition({ top: position.y, left: position.x });
    applyPosition();
    window.addEventListener('resize', applyPosition);
    return () => window.removeEventListener('resize', applyPosition);
  }, [position, setPosition]);

  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDone({ ...position });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editing, position, onDone]);

  return (
    <Portal>
      {editing && (
        <Group gap="xs" m={10} style={{ position: 'fixed', top: 0, right: 0, zIndex: 999999 }}>
          <Button disabled={scale === 1} onClick={() => setScale(1)}>
            Reset Size
          </Button>
          <Button
            onClick={() => onDone({ ...dragged.current, scale: Math.round(scale * 100) / 100 })}
          >
            Set Position
          </Button>
        </Group>
      )}
      <Box
        ref={ref}
        w={340}
        style={{
          position: 'fixed',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          cursor: editing ? 'move' : 'default',
          zIndex: editing ? 101 : 100,
        }}
      >
        <div className={classes.hud} data-glass-box style={style}>
          {children}
        </div>
        {editing && (
          // The frame keeps its own size while the box inside it grows or shrinks
          <div className={classes.frame} style={{ '--unscale': 1 / scale } as CSSProperties}>
            <svg
              className={classes.resizer}
              viewBox="0 0 24 24"
              onPointerDown={startResize}
              onPointerMove={resize}
              onLostPointerCapture={() => (start.current = null)}
            >
              <title>Drag to resize</title>
              <path d="M2 2h6a14 14 0 0 1 14 14v6" />
            </svg>
          </div>
        )}
      </Box>
    </Portal>
  );
}
