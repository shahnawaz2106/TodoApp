// Premium Black & White Theme Configuration
export const theme = {
  colors: {
    // Pure black & white palette
    pure: {
      black: '#000000',
      white: '#FFFFFF',
    },
    // Elegant grays
    gray: {
      50: '#FAFAFA',
      100: '#F5F5F5',
      200: '#E5E5E5',
      300: '#D4D4D4',
      400: '#A3A3A3',
      500: '#737373',
      600: '#525252',
      700: '#404040',
      800: '#262626',
      900: '#171717',
    },
    // Semantic colors
    background: '#000000',
    surface: '#0A0A0A',
    card: '#0F0F0F',
    border: '#1A1A1A',
    text: {
      primary: '#FFFFFF',
      secondary: '#A3A3A3',
      tertiary: '#737373',
      disabled: '#525252',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
  typography: {
    sizes: {
      xs: 11,
      sm: 13,
      md: 15,
      lg: 17,
      xl: 20,
      xxl: 24,
      xxxl: 32,
    },
    weights: {
      regular: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
    },
    families: {
      regular: 'Raleway-Regular',
      medium: 'Raleway-Medium',
      semibold: 'Raleway-SemiBold',
      bold: 'Raleway-Bold',
    },
  },
  shadows: {
    subtle: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    soft: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 6,
    },
    strong: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  animation: {
    timing: {
      fast: 200,
      normal: 300,
      slow: 400,
      verySlow: 600,
    },
    spring: {
      soft: {
        damping: 20,
        stiffness: 100,
      },
      medium: {
        damping: 18,
        stiffness: 120,
      },
      bouncy: {
        damping: 15,
        stiffness: 140,
      },
    },
  },
};

export type Theme = typeof theme;