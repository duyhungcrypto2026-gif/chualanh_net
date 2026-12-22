import { useCallback, useEffect, useState } from 'react';
import type { CommittedMicroHabit } from '../../shared/types';

const STORAGE_KEY = 'chualanh_habit_checklist_v1';
const COMMITTED_KEY = 'chualanh_committed_micro_habits_v1';
const HABIT_SYNC_EVENT = 'chualanh:habit-checklist-sync';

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

function readCommittedHabits(): CommittedMicroHabit[] {
  try {
    const raw = window.localStorage.getItem(COMMITTED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CommittedMicroHabit[]) : [];
  } catch {
    return [];
  }
}

export function useHabitChecklist() {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [progress, setProgress] = useState<HabitProgressMap>(() => readStoredProgress());
  const [committedHabits, setCommittedHabits] = useState<CommittedMicroHabit[]>(() =>
    readCommittedHabits()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [progress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMMITTED_KEY, JSON.stringify(committedHabits));
    } catch {
      // Ignore storage quota errors
    }
  }, [committedHabits]);

  useEffect(() => {
    const sync = () => {
      setProgress(readStoredProgress());
      setCommittedHabits(readCommittedHabits());
    };
    window.addEventListener(HABIT_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HABIT_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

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
        const next = { ...prev, [dayKey]: nextList };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          window.dispatchEvent(new CustomEvent(HABIT_SYNC_EVENT));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [dayKey]
  );

  const commitMicroHabit = useCallback(
    (input: { title: string; detail: string; timeNeeded?: string; sourceRoute?: string }) => {
      const normalizedTitle = input.title.trim();
      if (!normalizedTitle) return;
      const habitKey = `custom-${normalizedTitle
        .toLowerCase()
        .replace(/[^a-z0-9\u00c0-\u1ef9]+/g, '-')
        .slice(0, 48)}`;

      setCommittedHabits((prev) => {
        if (prev.some((h) => h.id === habitKey || h.title === normalizedTitle)) {
          return prev;
        }
        const entry: CommittedMicroHabit = {
          id: habitKey,
          title: normalizedTitle,
          detail: input.detail.trim(),
          timeNeeded: input.timeNeeded || 'Hôm nay',
          sourceRoute: input.sourceRoute || window.location.pathname,
          committedAt: new Date().toISOString(),
        };
        const next = [entry, ...prev].slice(0, 12);
        try {
          window.localStorage.setItem(COMMITTED_KEY, JSON.stringify(next));
          window.dispatchEvent(new CustomEvent(HABIT_SYNC_EVENT));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const removeCommittedHabit = useCallback((id: string) => {
    setCommittedHabits((prev) => {
      const next = prev.filter((h) => h.id !== id);
      try {
        window.localStorage.setItem(COMMITTED_KEY, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent(HABIT_SYNC_EVENT));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const hasCommittedHabit = useCallback(
    (title: string) => committedHabits.some((h) => h.title === title.trim()),
    [committedHabits]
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
    committedHabits,
    commitMicroHabit,
    removeCommittedHabit,
    hasCommittedHabit,
    resetProgress,
    importProgress,
    progress,
    totalCompletedAllDays,
  };
}
