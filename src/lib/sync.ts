import { AppData, Challenge, ChallengeStatus, Habit, HabitType } from '../types';
import { isConfigured, supabase } from './supabase';

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export { generateUUID };

// ─── Push ────────────────────────────────────────────────────────────────────

export async function pushAll(state: AppData, deviceId: string): Promise<void> {
  if (!isConfigured) return;

  await Promise.all([
    pushHabits(state.habits, deviceId),
    pushChallenges(state.challenges, deviceId),
    pushConfig(state, deviceId),
  ]);
}

async function pushHabits(habits: Habit[], deviceId: string): Promise<void> {
  if (!habits.length) return;

  await supabase.from('habits').upsert(
    habits.map(h => ({
      id: h.id,
      device_id: deviceId,
      name: h.name,
      emoji: h.emoji,
      habit_type: h.type,
      volume_target: h.volumeTarget,
      streak: h.streak,
      longest_streak: h.longestStreak,
      created_at: h.createdAt,
      updated_at: new Date().toISOString(),
    })),
  );

  const logs = habits.flatMap(h =>
    h.logs.map(l => ({
      id: `${h.id}:${l.date}`,
      device_id: deviceId,
      habit_id: h.id,
      log_date: l.date,
      count: l.count,
      updated_at: new Date().toISOString(),
    })),
  );

  if (logs.length) {
    await supabase.from('habit_logs').upsert(logs);
  }
}

async function pushChallenges(challenges: Challenge[], deviceId: string): Promise<void> {
  if (!challenges.length) return;

  await supabase.from('challenges').upsert(
    challenges.map(c => ({
      id: c.id,
      device_id: deviceId,
      name: c.name,
      habit_id: c.habitId,
      duration_days: c.durationDays,
      start_date: c.startDate,
      status: c.status,
      updated_at: new Date().toISOString(),
    })),
  );
}

async function pushConfig(state: AppData, deviceId: string): Promise<void> {
  await supabase.from('user_config').upsert({
    device_id: deviceId,
    user_name: state.userName,
    notification_time: state.notificationTime,
    onboarding_done: state.onboardingDone,
    updated_at: new Date().toISOString(),
  });
}

// ─── Pull ────────────────────────────────────────────────────────────────────

export async function pullAll(deviceId: string): Promise<Partial<AppData> | null> {
  if (!isConfigured) return null;

  const [habitsRes, logsRes, challengesRes, configRes] = await Promise.all([
    supabase.from('habits').select('*').eq('device_id', deviceId),
    supabase.from('habit_logs').select('*').eq('device_id', deviceId),
    supabase.from('challenges').select('*').eq('device_id', deviceId),
    supabase.from('user_config').select('*').eq('device_id', deviceId).maybeSingle(),
  ]);

  if (habitsRes.error || !habitsRes.data?.length) return null;

  const logsByHabitId: Record<string, { date: string; count: number }[]> = {};
  for (const log of logsRes.data ?? []) {
    if (!logsByHabitId[log.habit_id]) logsByHabitId[log.habit_id] = [];
    logsByHabitId[log.habit_id].push({ date: log.log_date, count: log.count });
  }

  const habits: Habit[] = habitsRes.data.map(h => ({
    id: h.id,
    name: h.name,
    emoji: h.emoji,
    type: h.habit_type as HabitType,
    volumeTarget: h.volume_target,
    streak: h.streak,
    longestStreak: h.longest_streak,
    createdAt: h.created_at,
    logs: logsByHabitId[h.id] ?? [],
  }));

  const challenges: Challenge[] = (challengesRes.data ?? []).map(c => ({
    id: c.id,
    name: c.name,
    habitId: c.habit_id,
    durationDays: c.duration_days,
    startDate: c.start_date,
    status: c.status as ChallengeStatus,
  }));

  const config = configRes.data;

  return {
    habits,
    challenges,
    userName: config?.user_name ?? '',
    notificationTime: config?.notification_time ?? '08:00',
    onboardingDone: config?.onboarding_done ?? false,
  };
}
