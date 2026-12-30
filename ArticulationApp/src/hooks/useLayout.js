import { useWindowDimensions } from 'react-native';

/**
 * What kind of space the app has right now. It follows rotation, folding and split screen.
 * `sideways`: a phone on its side, wide but very low, so pages show two parts next to each other.
 * `tablet`: room for bigger pictures and two columns of cards. `small`: an old or split phone screen.
 */
export const layoutOf = ({ width, height }) => {
  const sideways = width >= 560 && height < 500;
  const tablet = width >= 700 && !sideways;
  const small = !sideways && (width < 350 || height < 600);
  return { width, height, sideways, tablet, small, voxy: sideways ? 0.62 : small ? 0.8 : tablet ? 1.25 : 1 };
};

export const useLayout = () => layoutOf(useWindowDimensions());
