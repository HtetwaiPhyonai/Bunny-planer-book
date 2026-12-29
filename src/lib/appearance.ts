import { useSyncExternalStore } from 'react';
import {
  ART_ASSETS,
  BLUE_ART_ASSETS,
  CAT_ART_ASSETS,
  CoverTheme,
  GREEN_ART_ASSETS,
  StickerType,
} from '../types/planner';

export type AppThemeId =
  | 'bunny'
  | 'cat'
  | 'blue'
  | 'green'
  | 'sakura'
  | 'matcha'
  | 'honey'
  | 'lavender';
export type AppearanceMode = 'light' | 'dark';

export interface AppThemeOption {
  id: AppThemeId;
  label: string;
  subtitle: string;
  coverThemeFallback: CoverTheme;
  accent: string;
  accentHover: string;
  soft: string;
  ribbon: string;
  darkAccent: string;
  darkSoft: string;
  swatchBg: string;
  swatchBorder: string;
}

export const APP_THEMES: AppThemeOption[] = [
  {
    id: 'bunny',
    label: 'Bunny Journal',
    subtitle: 'Default · Cream, sage & blush',
    coverThemeFallback: 'blush',
    accent: '#B97874',
    accentHover: '#9D5E5A',
    soft: '#F6E8E5',
    ribbon: '#A8B194',
    darkAccent: '#D99B95',
    darkSoft: '#3A2B2A',
    swatchBg: '#FBF5EA',
    swatchBorder: '#B7BFA4',
  },
  {
    id: 'cat',
    label: 'Black & White Cat',
    subtitle: 'Monochrome bows, sparkles & cats',
    coverThemeFallback: 'oat',
    accent: '#1F1F1F',
    accentHover: '#000000',
    soft: '#EFEFED',
    ribbon: '#1C1C1C',
    darkAccent: '#ECECE8',
    darkSoft: '#2E2E30',
    swatchBg: '#FFFFFF',
    swatchBorder: '#242424',
  },
  {
    id: 'blue',
    label: 'Cloud Puppy',
    subtitle: 'Sky blue, navy ink & clouds',
    coverThemeFallback: 'lavender',
    accent: '#2D4872',
    accentHover: '#203556',
    soft: '#DCE8FA',
    ribbon: '#5E82B5',
    darkAccent: '#9DBDF0',
    darkSoft: '#22314A',
    swatchBg: '#DCE8FA',
    swatchBorder: '#5E82B5',
  },
  {
    id: 'green',
    label: 'Garden Bunny',
    subtitle: 'Olive green, cream & tangerine',
    coverThemeFallback: 'sage',
    accent: '#4E6B33',
    accentHover: '#3C5426',
    soft: '#EBF0E1',
    ribbon: '#EA6A20',
    darkAccent: '#9CC072',
    darkSoft: '#24311B',
    swatchBg: '#FCF9F2',
    swatchBorder: '#4E6B33',
  },
  {
    id: 'sakura',
    label: 'Sakura Linen',
    subtitle: 'Soft blossom rose',
    coverThemeFallback: 'blush',
    accent: '#C94C74',
    accentHover: '#A9395E',
    soft: '#FAEBF0',
    ribbon: '#C94C74',
    darkAccent: '#E27A9B',
    darkSoft: '#3A242D',
    swatchBg: '#FDF2F6',
    swatchBorder: '#E5A3B9',
  },
  {
    id: 'matcha',
    label: 'Matcha Tea',
    subtitle: 'Botanical sage cloth',
    coverThemeFallback: 'sage',
    accent: '#3E7B61',
    accentHover: '#2E624C',
    soft: '#EBF3EF',
    ribbon: '#3E7B61',
    darkAccent: '#74B297',
    darkSoft: '#1F332B',
    swatchBg: '#F0F6F2',
    swatchBorder: '#9BBFA9',
  },
  {
    id: 'honey',
    label: 'Honey Oat',
    subtitle: 'Warm caramel amber',
    coverThemeFallback: 'oat',
    accent: '#B36A22',
    accentHover: '#925418',
    soft: '#FBF1E6',
    ribbon: '#B36A22',
    darkAccent: '#DDA05A',
    darkSoft: '#362A1C',
    swatchBg: '#FCF5EB',
    swatchBorder: '#DDBB92',
  },
  {
    id: 'lavender',
    label: 'Lavender Mist',
    subtitle: 'Periwinkle dusk',
    coverThemeFallback: 'lavender',
    accent: '#466AA8',
    accentHover: '#355489',
    soft: '#EDF2FA',
    ribbon: '#466AA8',
    darkAccent: '#86A6DF',
    darkSoft: '#222A3A',
    swatchBg: '#F1F4FA',
    swatchBorder: '#A9BBE0',
  },
];

export interface AppearanceState {
  themeId: AppThemeId;
  mode: AppearanceMode;
}

const STORAGE_KEY = 'mochi-appearance-v1';

const DEFAULT_STATE: AppearanceState = {
  themeId: 'bunny',
  mode: 'light',
};

function readInitialState(): AppearanceState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppearanceState>;
    const validTheme = APP_THEMES.some((t) => t.id === parsed.themeId)
      ? (parsed.themeId as AppThemeId)
      : 'bunny';
    const validMode: AppearanceMode = parsed.mode === 'dark' ? 'dark' : 'light';
    return { themeId: validTheme, mode: validMode };
  } catch {
    return DEFAULT_STATE;
  }
}

export function getThemeMeta(themeId: AppThemeId): AppThemeOption {
  return APP_THEMES.find((t) => t.id === themeId) || APP_THEMES[0];
}

function applyToDocument(state: AppearanceState) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', state.themeId);
  if (state.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const meta = getThemeMeta(state.themeId);
  const accent = state.mode === 'dark' ? meta.darkAccent : meta.accent;
  const soft = state.mode === 'dark' ? meta.darkSoft : meta.soft;
  root.style.setProperty('--app-accent', accent);
  root.style.setProperty('--app-soft', soft);
}

class AppearanceStore {
  private state: AppearanceState;
  private listeners = new Set<() => void>();

  constructor() {
    this.state = readInitialState();
    applyToDocument(this.state);
  }

  getSnapshot = (): AppearanceState => {
    return this.state;
  };

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    applyToDocument(this.state);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
    this.listeners.forEach((fn) => fn());
  }

  setTheme = (themeId: AppThemeId) => {
    if (this.state.themeId === themeId) return;
    this.state = { ...this.state, themeId };
    this.emit();
  };

  setMode = (mode: AppearanceMode) => {
    if (this.state.mode === mode) return;
    this.state = { ...this.state, mode };
    this.emit();
  };

  toggleMode = () => {
    this.setMode(this.state.mode === 'dark' ? 'light' : 'dark');
  };
}

export const appearanceStore = new AppearanceStore();

export interface ThemeMascot {
  isCat: boolean;
  isBlue: boolean;
  isGreen: boolean;
  coverHero: string;
  coverAlt: string;
  stickerTea: string;
  stickerGarden: string;
  stickerMoon: string;
  stickerBouquet: string;
  stickerHeart: string;
  stickerDaisyNap: string;
  stickerPeeking: string;
  stickerMedallion: string;
  logoSrc: string;
  logoAlt: string;
  brandFallback: string;
  brandShort: string;
  almanacTitle: string;
  drawerTitle: string;
  drawerSubtitle: string;
  drawerHint: string;
  emptyHint: string;
  dividerGlyph: string;
  stickerLabels: Record<StickerType, string>;
  getStickerSrc: (id: StickerType) => string | null;
  getDisplayTitle: (savedTitle?: string | null) => string;
}

const BUNNY_MASCOT: ThemeMascot = {
  isCat: false,
  isBlue: false,
  isGreen: false,
  coverHero: ART_ASSETS.coverHero,
  coverAlt: 'Fluffy cream lop-eared bunny peeking over stacked linen planner books',
  stickerTea: ART_ASSETS.stickerTea,
  stickerGarden: ART_ASSETS.stickerGarden,
  stickerMoon: ART_ASSETS.stickerMoon,
  stickerBouquet: ART_ASSETS.stickerBouquet,
  stickerHeart: ART_ASSETS.stickerHeart,
  stickerDaisyNap: ART_ASSETS.stickerDaisyNap,
  stickerPeeking: ART_ASSETS.stickerPeeking,
  stickerMedallion: ART_ASSETS.stickerMedallion,
  logoSrc: ART_ASSETS.stickerMedallion,
  logoAlt: 'Mochi Bunny Planner logo',
  brandFallback: 'Mochi Bunny Planner',
  brandShort: 'Mochi Bunny',
  almanacTitle: 'Mochi Bunny Almanac',
  drawerTitle: 'Bunny Stickers & Stamps',
  drawerSubtitle: 'Cottagecore Stationery Box',
  drawerHint: 'Tap any bunny sticker to paste it onto today’s page.',
  emptyHint: 'Start writing today’s spread or load starter bunny pages to explore.',
  dividerGlyph: '♥',
  stickerLabels: {
    tea: 'Tea Time',
    garden: 'Garden Day',
    moon: 'Sleepy Moon',
    none: 'Clean Page',
  },
  getStickerSrc: (id) =>
    id === 'tea'
      ? ART_ASSETS.stickerTea
      : id === 'garden'
      ? ART_ASSETS.stickerGarden
      : id === 'moon'
      ? ART_ASSETS.stickerMoon
      : null,
  getDisplayTitle: (savedTitle) => savedTitle || 'Mochi Bunny Planner',
};

const CAT_MASCOT: ThemeMascot = {
  isCat: true,
  isBlue: false,
  isGreen: false,
  coverHero: CAT_ART_ASSETS.cattySitSparkle,
  coverAlt: 'Cute wide-eyed black cat sitting with tiny sparkles',
  stickerTea: CAT_ART_ASSETS.pawTea,
  stickerGarden: CAT_ART_ASSETS.tabbyWave,
  stickerMoon: CAT_ART_ASSETS.cattyNapTop,
  stickerBouquet: CAT_ART_ASSETS.cattyBox,
  stickerHeart: CAT_ART_ASSETS.cattyStretch,
  stickerDaisyNap: CAT_ART_ASSETS.cattyBox,
  stickerPeeking: CAT_ART_ASSETS.cattyBigPeek,
  stickerMedallion: CAT_ART_ASSETS.cattyBigPeek,
  logoSrc: CAT_ART_ASSETS.cattySitSparkle,
  logoAlt: 'Kuro & Shiro Cat Planner logo',
  brandFallback: 'Kuro & Shiro Cat Planner',
  brandShort: 'Kuro & Shiro',
  almanacTitle: 'Kuro & Shiro Cat Almanac',
  drawerTitle: 'Cat Stickers & Stamps',
  drawerSubtitle: 'Purr-fect Stationery Box',
  drawerHint: 'Tap any cat sticker to paste it onto today’s page.',
  emptyHint: 'Plan today for a purr-fect tomorrow — start writing or load starter cat pages.',
  dividerGlyph: '✦',
  stickerLabels: {
    tea: 'Paw Tea',
    garden: 'Happy Paw',
    moon: 'Cat Nap',
    none: 'Clean Page',
  },
  getStickerSrc: (id) =>
    id === 'tea'
      ? CAT_ART_ASSETS.pawTea
      : id === 'garden'
      ? CAT_ART_ASSETS.tabbyWave
      : id === 'moon'
      ? CAT_ART_ASSETS.cattyNapTop
      : null,
  getDisplayTitle: (savedTitle) => {
    const trimmed = (savedTitle || '').trim();
    if (!trimmed || /^mochi bunny/i.test(trimmed)) return 'Kuro & Shiro Cat Planner';
    return trimmed;
  },
};

const BLUE_MASCOT: ThemeMascot = {
  isCat: false,
  isBlue: true,
  isGreen: false,
  coverHero: BLUE_ART_ASSETS.pupWrite,
  coverAlt: 'Cute black-and-white doodle puppy writing at a tiny desk',
  stickerTea: BLUE_ART_ASSETS.pupWrite,
  stickerGarden: BLUE_ART_ASSETS.pupSitSmile,
  stickerMoon: BLUE_ART_ASSETS.pupNap,
  stickerBouquet: BLUE_ART_ASSETS.stars,
  stickerHeart: BLUE_ART_ASSETS.pupStand,
  stickerDaisyNap: BLUE_ART_ASSETS.pupEarHang,
  stickerPeeking: BLUE_ART_ASSETS.pupNap,
  stickerMedallion: BLUE_ART_ASSETS.pupSitSmile,
  logoSrc: BLUE_ART_ASSETS.pupSitSmile,
  logoAlt: 'Cloud Puppy Planner logo',
  brandFallback: 'Cloud Puppy Planner',
  brandShort: 'Cloud Puppy',
  almanacTitle: 'Cloud Puppy Almanac',
  drawerTitle: 'Puppy & Cloud Stickers',
  drawerSubtitle: 'Think Positive Stationery Box',
  drawerHint: 'Tap any puppy, cloud, or star sticker to paste it onto today’s page.',
  emptyHint: 'Think positive — start writing today’s sky-blue page or load starter pages.',
  dividerGlyph: '★',
  stickerLabels: {
    tea: 'Desk Pup',
    garden: 'Sunny Smile',
    moon: 'Cloud Nap',
    none: 'Clean Page',
  },
  getStickerSrc: (id) =>
    id === 'tea'
      ? BLUE_ART_ASSETS.pupWrite
      : id === 'garden'
      ? BLUE_ART_ASSETS.pupSitSmile
      : id === 'moon'
      ? BLUE_ART_ASSETS.pupNap
      : null,
  getDisplayTitle: (savedTitle) => {
    const trimmed = (savedTitle || '').trim();
    if (!trimmed || /^mochi bunny|^kuro & shiro|^garden bunny/i.test(trimmed))
      return 'Cloud Puppy Planner';
    return trimmed;
  },
};

const GREEN_MASCOT: ThemeMascot = {
  isCat: false,
  isBlue: false,
  isGreen: true,
  coverHero: GREEN_ART_ASSETS.bunnyHouseHero,
  coverAlt: 'Minimalist white bunny in an orange dress beside a little cottage and botanical branch',
  stickerTea: GREEN_ART_ASSETS.bunnyRead,
  stickerGarden: GREEN_ART_ASSETS.bunnyHoldFlower,
  stickerMoon: GREEN_ART_ASSETS.bunnyFlowerStand,
  stickerBouquet: GREEN_ART_ASSETS.flowerTrio,
  stickerHeart: GREEN_ART_ASSETS.bunnySitOrange,
  stickerDaisyNap: GREEN_ART_ASSETS.bunnyRead,
  stickerPeeking: GREEN_ART_ASSETS.bunnyPeekOrange,
  stickerMedallion: GREEN_ART_ASSETS.bunnyStandNotes,
  logoSrc: GREEN_ART_ASSETS.bunnyStandNotes,
  logoAlt: 'Garden Bunny Planner logo',
  brandFallback: 'Garden Bunny Planner',
  brandShort: 'Garden Bunny',
  almanacTitle: 'Garden Bunny Almanac',
  drawerTitle: 'Garden Bunny Stickers',
  drawerSubtitle: 'Olive & Tangerine Stationery',
  drawerHint: 'Tap any bunny, cottage, or flower sticker to paste it onto today’s page.',
  emptyHint: 'Progress not perfection — plan your day, stay focused, make it happen.',
  dividerGlyph: '✿',
  stickerLabels: {
    tea: 'Book Time',
    garden: 'Flower Day',
    moon: 'Garden Rest',
    none: 'Clean Page',
  },
  getStickerSrc: (id) =>
    id === 'tea'
      ? GREEN_ART_ASSETS.bunnyRead
      : id === 'garden'
      ? GREEN_ART_ASSETS.bunnyHoldFlower
      : id === 'moon'
      ? GREEN_ART_ASSETS.bunnyFlowerStand
      : null,
  getDisplayTitle: (savedTitle) => {
    const trimmed = (savedTitle || '').trim();
    if (!trimmed || /^mochi bunny|^kuro & shiro|^cloud puppy/i.test(trimmed))
      return 'Garden Bunny Planner';
    return trimmed;
  },
};

export function useAppearance() {
  const state = useSyncExternalStore(
    appearanceStore.subscribe,
    appearanceStore.getSnapshot,
    () => DEFAULT_STATE
  );
  const theme = getThemeMeta(state.themeId);
  const isDark = state.mode === 'dark';
  const isCat = state.themeId === 'cat';
  const isBlue = state.themeId === 'blue';
  const isGreen = state.themeId === 'green';
  const mascot = isCat
    ? CAT_MASCOT
    : isBlue
    ? BLUE_MASCOT
    : isGreen
    ? GREEN_MASCOT
    : BUNNY_MASCOT;

  return {
    themeId: state.themeId,
    mode: state.mode,
    isDark,
    isCat,
    isBlue,
    isGreen,
    mascot,
    theme,
    accentColor: isDark ? theme.darkAccent : theme.accent,
    softColor: isDark ? theme.darkSoft : theme.soft,
    ribbonColor: theme.ribbon,
    setTheme: appearanceStore.setTheme,
    setMode: appearanceStore.setMode,
    toggleMode: appearanceStore.toggleMode,
  };
}
