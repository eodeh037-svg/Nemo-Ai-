import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { C } from '@/constants/design';

const paths: Record<string, ReactNode> = {
  home: (
    <>
      <Path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <Path d="M9 21v-7h6v7" />
    </>
  ),
  chart: (
    <>
      <Path d="M3 3v18h18M8 16v-4m5 4V7m5 9v-6" />
    </>
  ),
  spark: (
    <>
      <Path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z" />
      <Path d="M19 3v4m-2-2h4" />
    </>
  ),
  activity: (
    <>
      <Rect x="4" y="3" width="16" height="18" rx="3" />
      <Path d="M8 8h8m-8 4h8m-8 4h5" />
    </>
  ),
  user: (
    <>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" />
    </>
  ),
  wallet: (
    <>
      <Path d="M20 8V6a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V7" />
      <Path d="M22 13h-5a2 2 0 0 0 0 4h5" />
    </>
  ),
  target: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Circle cx="12" cy="12" r="5" />
      <Circle cx="12" cy="12" r="1" />
    </>
  ),
  people: (
    <>
      <Circle cx="9" cy="8" r="3" />
      <Path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m5 9v-2a4 4 0 0 0-4-4" />
    </>
  ),
  bell: (
    <>
      <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
    </>
  ),
  down: <Path d="m6 9 6 6 6-6" />,
  right: <Path d="m9 18 6-6-6-6" />,
  arrow: <Path d="M4 12h15m-6-6 6 6-6 6" />,
  date: (
    <>
      <Rect x="3" y="5" width="18" height="16" rx="2" />
      <Path d="M8 3v4m8-4v4M3 10h18" />
    </>
  ),
  eye: (
    <>
      <Path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" />
      <Circle cx="12" cy="12" r="2.5" />
    </>
  ),
  hide: (
    <>
      <Path d="m3 3 18 18M10 6a11 11 0 0 1 2 0c6 0 10 6 10 6a16 16 0 0 1-3 3M6 7a17 17 0 0 0-4 5s4 6 10 6a10 10 0 0 0 4-1" />
    </>
  ),
  in: <Path d="M17 7 7 17m0-8v8h8" />,
  out: <Path d="M7 17 17 7m-8 0h8v8" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  close: <Path d="m6 6 12 12M18 6 6 18" />,
  card: (
    <>
      <Rect x="2" y="5" width="20" height="14" rx="3" />
      <Path d="M2 10h20m-15 5h4" />
    </>
  ),
  search: (
    <>
      <Circle cx="10.5" cy="10.5" r="6.5" />
      <Path d="m16 16 5 5" />
    </>
  ),
  check: <Path d="m5 12 4 4L19 6" />,
  send: (
    <>
      <Path d="m3 3 19 9-19 9 4-9-4-9Zm4 9h15" />
    </>
  ),
  mic: (
    <>
      <Rect x="9" y="2" width="6" height="13" rx="3" />
      <Path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6" />
    </>
  ),
  bag: (
    <>
      <Rect x="4" y="7" width="16" height="14" rx="3" />
      <Path d="M9 9V6a3 3 0 0 1 6 0v3" />
    </>
  ),
  bolt: <Path d="m13 2-9 12h7l-1 8 10-12h-8l1-8Z" />,
  lock: (
    <>
      <Rect x="5" y="10" width="14" height="11" rx="2" />
      <Path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  color = C.ink,
  style,
}: {
  name: string;
  size?: number;
  color?: string;
  style?: any;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden={true}
      accessible={false}
    >
      {paths[name] ?? paths.spark}
    </Svg>
  );
}
