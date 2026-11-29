export interface ThemePreset {
  id: string;
  name: string;
  note: string;
  colors: [string, string, string];
}

export const THEMES: ThemePreset[] = [
  {
    id: 'ember',
    name: '琥珀',
    note: '暖金 · 靛蓝 · 珊瑚',
    colors: ['oklch(0.84 0.15 82)', 'oklch(0.73 0.09 245)', 'oklch(0.76 0.14 35)'],
  },
  {
    id: 'cyber',
    name: '赛博',
    note: '霓虹青 · 品红 · 酸性黄绿',
    colors: ['oklch(0.86 0.18 195)', 'oklch(0.76 0.22 330)', 'oklch(0.9 0.2 115)'],
  },
  {
    id: 'tide',
    name: '海盐',
    note: '青碧 · 珊瑚 · 青柠',
    colors: ['oklch(0.82 0.13 195)', 'oklch(0.76 0.13 35)', 'oklch(0.82 0.12 130)'],
  },
  {
    id: 'violet',
    name: '紫电',
    note: '紫罗兰 · 青蓝 · 品红',
    colors: ['oklch(0.8 0.16 300)', 'oklch(0.78 0.12 200)', 'oklch(0.8 0.14 350)'],
  },
  {
    id: 'moss',
    name: '森野',
    note: '春绿 · 金盏 · 长春花',
    colors: ['oklch(0.82 0.15 140)', 'oklch(0.8 0.12 85)', 'oklch(0.78 0.1 250)'],
  },
  {
    id: 'morandi',
    name: '莫兰迪',
    note: '藕粉 · 雾蓝 · 鼠尾草（高饱和）',
    colors: ['oklch(0.8 0.1 15)', 'oklch(0.76 0.08 250)', 'oklch(0.8 0.08 150)'],
  },
];

const THEME_KEY = 'lifeng_theme_v1';

const THEME_COLORS: Record<string, string> = {
  ember: '#1c1a17',
  cyber: '#0f1120',
  tide: '#0c1b1c',
  violet: '#121020',
  moss: '#0d1b12',
  morandi: '#1a1815',
};

const syncMeta = (theme: string) => {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme] || THEME_COLORS.ember);
};

const hasTheme = (id: string | null) => !!id && THEMES.some((theme) => theme.id === id);

export function readTheme(): string {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    return hasTheme(stored) ? stored as string : 'ember';
  } catch {
    return 'ember';
  }
}

export function applyTheme(id: string) {
  const theme = hasTheme(id) ? id : 'ember';
  document.documentElement.dataset.theme = theme;
  syncMeta(theme);
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Theme still applies for this session when storage is unavailable.
  }
}

export function initTheme() {
  const theme = readTheme();
  document.documentElement.dataset.theme = theme;
  syncMeta(theme);
}
