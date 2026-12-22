// florescer/constants/typography.ts
import { TextStyle } from 'react-native';

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

const fullTypography = {
  displayLarge: { fontFamily: fontFamily.medium, fontSize: 56, fontWeight: '500', lineHeight: 62, letterSpacing: -1.6 } as TextStyle,
  displayMedium: { fontFamily: fontFamily.medium, fontSize: 44, fontWeight: '500', lineHeight: 50, letterSpacing: -1.2 } as TextStyle,
  displaySmall: { fontFamily: fontFamily.medium, fontSize: 34, fontWeight: '500', lineHeight: 40, letterSpacing: -0.8 } as TextStyle,
  headlineLarge: { fontFamily: fontFamily.medium, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.6 } as TextStyle,
  headlineMedium: { fontFamily: fontFamily.medium, fontSize: 24, fontWeight: '500', lineHeight: 30, letterSpacing: -0.5 } as TextStyle,
  headlineSmall: { fontFamily: fontFamily.medium, fontSize: 20, fontWeight: '500', lineHeight: 26, letterSpacing: -0.4 } as TextStyle,
  titleLarge: { fontFamily: fontFamily.medium, fontSize: 18, fontWeight: '500', lineHeight: 24, letterSpacing: -0.3 } as TextStyle,
  titleMedium: { fontFamily: fontFamily.medium, fontSize: 15, fontWeight: '500', lineHeight: 22, letterSpacing: -0.1 } as TextStyle,
  titleSmall: { fontFamily: fontFamily.medium, fontSize: 13, fontWeight: '500', lineHeight: 18, letterSpacing: 0 } as TextStyle,
  labelLarge: { fontFamily: fontFamily.medium, fontSize: 14, fontWeight: '500', lineHeight: 20, letterSpacing: 0 } as TextStyle,
  labelMedium: { fontFamily: fontFamily.medium, fontSize: 12, fontWeight: '500', lineHeight: 16, letterSpacing: 0.1 } as TextStyle,
  labelSmall: { fontFamily: fontFamily.medium, fontSize: 11, fontWeight: '500', lineHeight: 14, letterSpacing: 0.2 } as TextStyle,
  bodyLarge: { fontFamily: fontFamily.regular, fontSize: 15, fontWeight: '400', lineHeight: 22, letterSpacing: 0 } as TextStyle,
  bodyMedium: { fontFamily: fontFamily.regular, fontSize: 13, fontWeight: '400', lineHeight: 19, letterSpacing: 0 } as TextStyle,
  bodySmall: { fontFamily: fontFamily.regular, fontSize: 12, fontWeight: '400', lineHeight: 17, letterSpacing: 0 } as TextStyle,
};

export default fullTypography;
