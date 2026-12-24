import { useCallback, useEffect, useState } from 'react';

export type FontScale = 'sm' | 'md' | 'lg';

interface ReaderPrefsState {
  fontScale: FontScale;
  warmNight: boolean;
  savedSlugs: string[];
}

const PREFS_KEY = 'chualanh_reader_prefs_v1';
const PREFS_EVENT = 'chualanh:reader-prefs-changed';

const DEFAULT_PREFS: ReaderPrefsState = {
  fontScale: 'md',
  warmNight: false,
  savedSlugs: [],
};

function readPrefs(): ReaderPrefsState {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReaderPrefsState>;
    const fontScale: FontScale =
      parsed.fontScale === 'sm' || parsed.fontScale === 'lg' ? parsed.fontScale : 'md';
    return {
      fontScale,
      warmNight: Boolean(parsed.warmNight),
      savedSlugs: Array.isArray(parsed.savedSlugs)
        ? parsed.savedSlugs.filter((s): s is string => typeof s === 'string')
        : [],
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function applyDomPrefs(prefs: ReaderPrefsState): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.fontScale = prefs.fontScale;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (prefs.warmNight) {
    root.dataset.theme = 'sepia-night';
    root.style.backgroundColor = '#151A17';
    root.style.colorScheme = 'dark';
    themeMeta?.setAttribute('content', '#151A17');
  } else {
    delete root.dataset.theme;
    root.style.removeProperty('background-color');
    root.style.removeProperty('color-scheme');
    themeMeta?.setAttribute('content', '#1E4D3B');
  }
}

function persistPrefs(next: ReaderPrefsState): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore restricted storage errors
  }
  applyDomPrefs(next);
  window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: next }));
}

export function useReaderPrefs() {
  const [prefs, setPrefs] = useState<ReaderPrefsState>(() => {
    const initial = readPrefs();
    applyDomPrefs(initial);
    return initial;
  });

  useEffect(() => {
    applyDomPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<ReaderPrefsState>).detail;
      if (detail) setPrefs(detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFS_KEY) {
        const synced = readPrefs();
        applyDomPrefs(synced);
        setPrefs(synced);
      }
    };
    window.addEventListener(PREFS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PREFS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setFontScale = useCallback((fontScale: FontScale) => {
    const next = { ...readPrefs(), fontScale };
    setPrefs(next);
    persistPrefs(next);
  }, []);

  const stepFontScale = useCallback((direction: 'smaller' | 'larger') => {
    const order: FontScale[] = ['sm', 'md', 'lg'];
    const current = readPrefs();
    const idx = order.indexOf(current.fontScale);
    const nextIdx =
      direction === 'larger' ? Math.min(order.length - 1, idx + 1) : Math.max(0, idx - 1);
    const next = { ...current, fontScale: order[nextIdx] };
    setPrefs(next);
    persistPrefs(next);
  }, []);

  const toggleWarmNight = useCallback(() => {
    const current = readPrefs();
    const next = { ...current, warmNight: !current.warmNight };
    setPrefs(next);
    persistPrefs(next);
  }, []);

  const setWarmNight = useCallback((warmNight: boolean) => {
    const current = readPrefs();
    const next = { ...current, warmNight };
    setPrefs(next);
    persistPrefs(next);
  }, []);

  const toggleSavedSlug = useCallback((slug: string) => {
    const current = readPrefs();
    const exists = current.savedSlugs.includes(slug);
    const savedSlugs = exists
      ? current.savedSlugs.filter((s) => s !== slug)
      : [slug, ...current.savedSlugs];
    const next = { ...current, savedSlugs };
    setPrefs(next);
    persistPrefs(next);
  }, []);

  return {
    fontScale: prefs.fontScale,
    warmNight: prefs.warmNight,
    savedSlugs: prefs.savedSlugs,
    setFontScale,
    stepFontScale,
    toggleWarmNight,
    setWarmNight,
    toggleSavedSlug,
    isSaved: (slug: string) => prefs.savedSlugs.includes(slug),
  };
}

export function useReadingProgress(): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(100, Math.max(0, Math.round((scrollTop / scrollable) * 100))));
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return progress;
}

export function useScrollDirection(): 'up' | 'down' {
  const [direction, setDirection] = useState<'up' | 'down'>('up');

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY < 48) {
        setDirection('up');
      } else if (Math.abs(currentY - lastY) > 12) {
        setDirection(currentY > lastY ? 'down' : 'up');
      }
      lastY = currentY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return direction;
}
