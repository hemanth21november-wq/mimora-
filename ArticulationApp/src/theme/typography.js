import { colors } from './colors';

export const fonts = {
  regular: 'Nunito-Regular',
  bold: 'Nunito-Bold',
  extraBold: 'Nunito-ExtraBold',
};

export const typography = {
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, letterSpacing: -0.3, color: colors.text },
  heading: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, letterSpacing: -0.2, color: colors.text },
  subheading: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.text },
  secondary: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  button: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.text },
};
