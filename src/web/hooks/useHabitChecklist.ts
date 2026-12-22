import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'chualanh_habit_checklist_v1';

export type HabitProgressMap = Record<string, string[]>; // dayKey ("day-1".."day-7") -> habit_key[]

function readStoredProgress(): HabitProgressMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as HabitProgressMap) : {};
  } catch {
    return {};
  }
}

export function useHabitChecklist() {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [progress, setProgress] = useState<HabitProgressMap>(() => readStoredProgress());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [progress]);

  const dayKey = `day-${selectedDay}`;
  const completedToday = progress[dayKey] || [];

  const toggleHabit = useCallback(
    (habitKey: string) => {
      setProgress((prev) => {
        const current = prev[dayKey] || [];
        const exists = current.includes(habitKey);
        const nextList = exists
          ? current.filter((k) => k !== habitKey)
          : [...current, habitKey];
        return { ...prev, [dayKey]: nextList };
      });
    },
    [dayKey]
  );

  const resetProgress = useCallback(() => {
    setProgress({});
  }, []);

  const importProgress = useCallback((raw: unknown): boolean => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    const cleaned: HabitProgressMap = {};
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (/^day-[1-7]$/.test(key) && Array.isArray(val)) {
        cleaned[key] = val.filter((v): v is string => typeof v === 'string');
      }
    }
    setProgress(cleaned);
    return true;
  }, []);

  const totalCompletedAllDays = Object.values(progress).reduce(
    (acc, list) => acc + list.length,
    0
  );

  return {
    selectedDay,
    setSelectedDay,
    completedToday,
    toggleHabit,
    resetProgress,
    importProgress,
    progress,
    totalCompletedAllDays,
  };
}
