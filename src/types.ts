export type HabitType = 'daily' | 'volume';

export interface HabitLog {
  date: string; // 'YYYY-MM-DD'
  count: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  type: HabitType;
  volumeTarget: number; // 1 for daily, N for volume
  streak: number;
  longestStreak: number;
  createdAt: string; // 'YYYY-MM-DD'
  logs: HabitLog[];
}

export type ChallengeStatus = 'active' | 'completed' | 'failed';

export interface Challenge {
  id: string;
  name: string;
  habitId: string;
  durationDays: number;
  startDate: string; // 'YYYY-MM-DD'
  status: ChallengeStatus;
}

export interface AppData {
  habits: Habit[];
  challenges: Challenge[];
  userName: string;
  onboardingDone: boolean;
  notificationTime: string; // 'HH:MM'
  loaded: boolean;
}
