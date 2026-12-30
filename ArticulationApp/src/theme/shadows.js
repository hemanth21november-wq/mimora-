import { Platform } from 'react-native';
import { colors } from './colors';

/**
 * Android paints every boxShadow again on each frame, so a page of cards stutters whenever anything
 * on it moves. There, cards get a fine edge and floating bars the system's own shadow. Keep `bar`
 * off anything that fades, since that makes Android draw the whole view twice.
 */
export const shadows = Platform.select({
  android: {
    soft: { borderWidth: 1, borderColor: colors.edge },
    none: { borderColor: 'transparent' },
    bar: { elevation: 8, shadowColor: colors.navy },
  },
  default: {
    soft: { boxShadow: '0px 2px 12px 0px rgba(8, 22, 88, 0.06)' },
    none: { boxShadow: 'none' },
    bar: { boxShadow: '0px 8px 24px 0px rgba(8, 22, 88, 0.16)' },
  },
});
