import { CSSProperties, ReactNode, useState } from 'react';
import { Transition } from '@mantine/core';

interface Props<T> {
  /** null hides the content */
  data: T | null;
  children: (data: T, style: CSSProperties) => ReactNode;
}

const SLIDE = {
  in: { opacity: 1, transform: 'translateY(0)' },
  out: { opacity: 0, transform: 'translateY(0.75rem)' },
  transitionProperty: 'opacity, transform',
};

/** Fades its content in and out. Put `style` on the element that should move. */
export default function Reveal<T>({ data, children }: Props<T>) {
  // Keeps the last data on screen while it fades out
  const [last, setLast] = useState(data);
  if (data && data !== last) setLast(data);

  return (
    <Transition mounted={data !== null} transition={SLIDE} duration={250} timingFunction="ease-out">
      {(style) => <>{last && children(last, style)}</>}
    </Transition>
  );
}
