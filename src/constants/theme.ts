// The website's colours and type, so the app and the site read as one product.
export const Colors = {
  bg: '#f6f0fa',
  wash: '#e9dbf8',
  surface: '#ffffff',
  raised: '#ede3f6',
  ink: '#2a1f3d',
  muted: '#675a7e',
  line: '#dfd2ec',
  accent: '#6a48c6',
  accentText: '#5a3bb3',
  tint: '#fbe3d6',
  good: '#2e7d5b',
  warn: '#b4532a',
} as const;
/** The button gradient and the soft arch gradient. */
export const Gradients = { button: ['#7a54d6', '#5e3fb8'], arch: ['#e2d2f8', '#fad8cc'] } as const;
/** Quicksand for headings, Mukta for text (Mukta also carries Hindi), and a symbols font so sign and planet symbols look the same on every phone. Loaded in the root layout. */
export const Fonts = { display: 'Quicksand_600SemiBold', text: 'Mukta_400Regular', textMedium: 'Mukta_500Medium', textBold: 'Mukta_700Bold', symbols: 'NotoSansSymbols_500Medium' } as const;
export const Spacing = { half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 48 } as const;
export const Radius = { card: 20, sheet: 28, pill: 999 } as const;
export const MaxContentWidth = 560;
