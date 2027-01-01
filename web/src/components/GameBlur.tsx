import { useEffect, useRef } from 'react';
import { useViewportSize } from '@mantine/hooks';
import { startBlur } from '../utils/blur';
import { isEnvBrowser } from '../utils/misc';

interface Props {
  /** Image URL that stands in for the game in a normal browser */
  background: string;
}

/** The blurred game picture behind the `.glass` boxes */
export default function GameBlur({ background }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = useViewportSize();
  // The browser picture is drawn for one window size; the game's picture follows by itself
  const size = isEnvBrowser() ? `${width}x${height}` : 'game';

  useEffect(() => {
    if (!isEnvBrowser()) return startBlur(canvas.current!);
    if (!width) return;

    let stop = () => {};
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (!canvas.current) return;
      const picture = document.createElement('canvas');
      picture.width = width;
      picture.height = height;
      // Same as CSS background-size: cover
      const scale = Math.max(width / image.width, height / image.height);
      picture.getContext('2d')!.drawImage(image, 0, 0, image.width * scale, image.height * scale);
      stop = startBlur(canvas.current, picture);
    };
    image.src = background;
    return () => {
      image.onload = null;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- size covers width and height
  }, [size, background]);

  return (
    <canvas
      key={size}
      ref={canvas}
      style={{ position: 'fixed', top: 0, left: 0, pointerEvents: 'none' }}
    />
  );
}
