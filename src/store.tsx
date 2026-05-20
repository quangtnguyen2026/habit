import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { AppData, Challenge, Habit } from './types';
import { addDays, today } from './utils/date';
import { generateUUID, pullAll, pushAll } from './lib/sync';

const STORAGE_KEY = 'habit_app_v1';
const DEVICE_ID_KEY = 'habit_device_id';

const defaultState: AppData = {
  habits: [],
  challenges: [],
  userName: '',
  onboardingDone: false,
  notificationTime: '08:00',
  loaded: false,
};

type Action =
  | { type: 'LOAD'; payload: AppData }
  | { type: 'MERGE_REMOTE'; payload: Partial<AppData> }
  | { type: 'COMPLETE_ONBOARDING'; userName: string; notificationTime: string }
  | { type: 'ADD_HABIT'; habit: Habit }
  | { type: 'UPDATE_HABIT'; habit: Habit }
  | { type: 'DELETE_HABIT'; id: string }
  | { type: 'LOG_HABIT'; id: string; count: number }
  | { type: 'ADD_CHALLENGE'; challenge: Challenge }
  | { type: 'UPDATE_CHALLENGE'; challenge: Challenge }
  | { type: 'SET_NOTIFICATION_TIME'; time: string };

function computeStreak(logs: { date: string; count: number }[], volumeTarget: number): number {
  if (!logs.length) return 0;
  const logMap = new Map<string, number>();
  for (const log of logs) logMap.set(log.date, log.count);

  const t = today();
  let checkDate = t;

  if ((logMap.get(t) ?? 0) < volumeTarget) {
    const d = new Date(t + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    checkDate = d.toISOString().split('T')[0];
  }

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    if ((logMap.get(checkDate) ?? 0) >= volumeTarget) {
      streak++;
      const d = new Date(checkDate + 'T00:00:00');
      d.setDate(d.getDate() - 1);
      checkDate = d.toISOString().split('T')[0];
    } else {
      break;
    }
  }
  return streak;
}

function checkChallenges(
  challenges: AppData['challenges'],
  habits: Habit[],
): AppData['challenges'] {
  const t = today();
  return challenges.map(challenge => {
    if (challenge.status !== 'active') return challenge;
    const habit = habits.find(h => h.id === challenge.habitId);
    if (!habit) return { ...challenge, status: 'failed' as const };

    const endDate = addDays(challenge.startDate, challenge.durationDays - 1);
    let completedDays = 0;

    for (let i = 0; i < challenge.durationDays; i++) {
      const day = addDays(challenge.startDate, i);
      if (day > t) break;
      const log = habit.logs.find(l => l.date === day);
      if (log && log.count >= habit.volumeTarget) completedDays++;
    }

    if (completedDays === challenge.durationDays) return { ...challenge, status: 'completed' as const };
    if (endDate < t) return { ...challenge, status: 'failed' as const };
    return challenge;
  });
}

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'LOAD':
      return { ...action.payload, loaded: true };

    case 'MERGE_REMOTE': {
      // Only merge if local has no habits yet (e.g. fresh install, data lives in Supabase)
      if (state.habits.length > 0) return state;
      return {
        ...state,
        habits: action.payload.habits ?? state.habits,
        challenges: action.payload.challenges ?? state.challenges,
        userName: action.payload.userName || state.userName,
        notificationTime: action.payload.notificationTime || state.notificationTime,
        onboardingDone: action.payload.onboardingDone ?? state.onboardingDone,
      };
    }

    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        onboardingDone: true,
        userName: action.userName,
        notificationTime: action.notificationTime,
      };

    case 'ADD_HABIT':
      return { ...state, habits: [...state.habits, action.habit] };

    case 'UPDATE_HABIT':
      return {
        ...state,
        habits: state.habits.map(h => (h.id === action.habit.id ? action.habit : h)),
      };

    case 'DELETE_HABIT':
      return {
        ...state,
        habits: state.habits.filter(h => h.id !== action.id),
        challenges: state.challenges.filter(c => c.habitId !== action.id),
      };

    case 'LOG_HABIT': {
      const t = today();
      const habits = state.habits.map(h => {
        if (h.id !== action.id) return h;
        const existingIndex = h.logs.findIndex(l => l.date === t);
        let logs: typeof h.logs;
        if (action.count <= 0) {
          logs = h.logs.filter(l => l.date !== t);
        } else if (existingIndex >= 0) {
          logs = h.logs.map((l, i) => (i === existingIndex ? { ...l, count: action.count } : l));
        } else {
          logs = [...h.logs, { date: t, count: action.count }];
        }
        const streak = computeStreak(logs, h.volumeTarget);
        return { ...h, logs, streak, longestStreak: Math.max(h.longestStreak, streak) };
      });
      const challenges = checkChallenges(state.challenges, habits);
      return { ...state, habits, challenges };
    }

    case 'ADD_CHALLENGE':
      return { ...state, challenges: [...state.challenges, action.challenge] };

    case 'UPDATE_CHALLENGE':
      return {
        ...state,
        challenges: state.challenges.map(c =>
          c.id === action.challenge.id ? action.challenge : c,
        ),
      };

    case 'SET_NOTIFICATION_TIME':
      return { ...state, notificationTime: action.time };

    default:
      return state;
  }
}

interface StoreCtx {
  state: AppData;
  dispatch: React.Dispatch<Action>;
  getTodayCount: (habitId: string) => number;
  isHabitDone: (habitId: string) => boolean;
  deviceId: string | null;
  syncStatus: 'idle' | 'syncing' | 'error';
}

const Context = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, defaultState);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);

  // Init: load local data + get/generate device ID + pull from Supabase
  useEffect(() => {
    const init = async () => {
      // Get or create a stable device ID
      let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = generateUUID();
        await AsyncStorage.setItem(DEVICE_ID_KEY, id);
      }
      setDeviceId(id);

      // Load local data first so the app is usable immediately
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      try {
        const parsed = raw ? JSON.parse(raw) : null;
        dispatch({ type: 'LOAD', payload: parsed ?? defaultState });
      } catch {
        dispatch({ type: 'LOAD', payload: defaultState });
      }

      // Pull from Supabase in background (restores data after reinstall)
      const remote = await pullAll(id).catch(() => null);
      if (remote) dispatch({ type: 'MERGE_REMOTE', payload: remote });
    };

    init().catch(() => dispatch({ type: 'LOAD', payload: defaultState }));
  }, []);

  // Persist to AsyncStorage on every state change
  useEffect(() => {
    if (state.loaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [state]);

  // Debounced sync to Supabase (2s after last change, skips the initial load)
  useEffect(() => {
    if (!state.loaded || !deviceId) return;
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }

    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        await pushAll(state, deviceId);
        setSyncStatus('idle');
      } catch {
        setSyncStatus('error');
      }
    }, 2000);

    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [state, deviceId]);

  const getTodayCount = useCallback(
    (habitId: string) => {
      const t = today();
      const habit = state.habits.find(h => h.id === habitId);
      return habit?.logs.find(l => l.date === t)?.count ?? 0;
    },
    [state.habits],
  );

  const isHabitDone = useCallback(
    (habitId: string) => {
      const habit = state.habits.find(h => h.id === habitId);
      if (!habit) return false;
      return getTodayCount(habitId) >= habit.volumeTarget;
    },
    [state.habits, getTodayCount],
  );

  return (
    <Context.Provider value={{ state, dispatch, getTodayCount, isHabitDone, deviceId, syncStatus }}>
      {children}
    </Context.Provider>
  );
}

export function useStore() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
