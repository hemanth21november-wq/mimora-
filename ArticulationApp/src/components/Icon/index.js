import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme';

const PATHS = {
  home: 'M4 11 12 4l8 7v8a1.500 1.500 0 0 1-1.500 1.500H15V15H9v5.500H5.500A1.500 1.500 0 0 1 4 19Z',
  words: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4ZM5 17a3 3 0 0 1 3-3h11M9 8h6',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  progress: 'M5 20v-7M12 20V4M19 20v-10',
  profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6',
  sound: 'M4 9.500v5h3.500L12 18V6L7.500 9.500ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  stop: 'M7 7h10v10H7Z',
  play: 'M8 5.500v13l10.500-6.500Z',
  search: 'M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15.500 15.500 20 20',
  check: 'M5 12.500 10 17.500 19 7',
  close: 'M6 6l12 12M18 6 6 18',
  right: 'M9 5l7 7-7 7',
  left: 'M15 5l-7 7 7 7',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  cards: 'M8 4h11v12H8ZM5 8v12h11',
  quiz: 'M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.200-1.500 2.300M12 18.500v.01',
  chat: 'M4 5h16v11H11l-4.500 4v-4H4Z',
  blocks: 'M4 6h7v5H4ZM13 6h7v5h-7ZM4 13h10v5H4Z',
  flame: 'M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.300-3.800 2.200-5.500.8 1 1.200 1.700 1.500 2.700C11.500 9 12.500 6.500 12 3Z',
  star: 'M12 4l2.400 5.200 5.600.6-4.200 3.800 1.200 5.600L12 16.300 7 19.200l1.200-5.600L4 9.800l5.600-.6Z',
  timer: 'M19 14a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM12 10.500V14M10 3h4',
  eyeOff: 'M4 4l16 16M10 6.200A9.800 9.800 0 0 1 12 6c5.700 0 9 6 9 6a16 16 0 0 1-2.600 3.200M6.300 7.800A15.500 15.500 0 0 0 3 12s3.300 6 9 6a9.500 9.500 0 0 0 4-.9M10.200 10.300a2.500 2.500 0 0 0 3.500 3.500',
  mail: 'M4 6h16v12H4ZM4.500 7l7.500 6 7.500-6',
  lock: 'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 15v1.500',
  eye: 'M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6ZM14.500 12a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z',
};

export const Icon = ({ name, color = colors.text, size = 24, filled }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d={PATHS[name]}
      stroke={color}
      fill={filled ? color : 'none'}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
