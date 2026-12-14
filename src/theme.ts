// Little Steps ADHD — design tokens
// Sıcak, sakin, düşük uyaran: krem zemin, havuç turuncusu vurgu, adaçayı yeşili başarı.
export const colors = {
  bg: '#FFF8EF',
  bgDeep: '#FDEFDF',
  card: '#FFFFFF',
  ink: '#3B2E2A',
  inkSoft: '#7A6A62',
  inkFaint: '#B4A69D',
  line: '#F1E4D6',
  carrot: '#FF8A3D',
  carrotDeep: '#F26B1D',
  carrotSoft: '#FFE3CF',
  leaf: '#6CBF7A',
  leafSoft: '#DDF3E0',
  lilac: '#9C8CF2',
  lilacSoft: '#ECE8FF',
  sky: '#6BB8E8',
  skySoft: '#E1F1FB',
  pink: '#FF9FB0',
  danger: '#E8615A',
  night: '#2F2440',
  nightSoft: '#43355A',
};

export const priorityColor = {
  high: colors.danger,
  medium: colors.carrot,
  low: colors.leaf,
} as const;

export const priorityLabel = {
  high: 'Öncelikli',
  medium: 'Normal',
  low: 'Rahat',
} as const;

export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 };
export const space = (n: number) => n * 4;

export const font = {
  h1: { fontSize: 30, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: '700' as const, color: colors.ink },
  body: { fontSize: 15, fontWeight: '500' as const, color: colors.ink, lineHeight: 21 },
  small: { fontSize: 13, fontWeight: '600' as const, color: colors.inkSoft },
  tiny: { fontSize: 11, fontWeight: '700' as const, color: colors.inkFaint, letterSpacing: 0.6 },
};

export const shadow = {
  shadowColor: '#8A5A3C',
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};
