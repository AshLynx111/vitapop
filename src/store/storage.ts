import { SLOT_META } from '../data/supplements';
import { buildInitialStack, evaluateRecommendations } from '../engine/recommender';
import type { AppState, UserProfile } from '../types/supplement';

const STORAGE_KEY = 'vitapop_supplement_state_v3';

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRecentDateKeys(days: number): string[] {
  const list: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    list.push(getTodayKey(d));
  }
  return list;
}

export function createDefaultProfile(): UserProfile {
  return {
    nickname: '元气冒险家',
    sex: 'female',
    ageGroup: '18-29',
    femaleStage: 'none',
    goals: ['energy', 'sleep', 'eye_brain'],
    sunExposure: 'low',
    dietHabits: ['takeout', 'low_fish'],
    caffeine: 'moderate',
    exercise: 'light',
    allergies: ['none'],
    safetyFlags: ['none'],
    routineTimes: {
      morning_empty: SLOT_META.morning_empty.defaultTime,
      breakfast: SLOT_META.breakfast.defaultTime,
      lunch: SLOT_META.lunch.defaultTime,
      dinner: SLOT_META.dinner.defaultTime,
      bedtime: SLOT_META.bedtime.defaultTime,
    },
    completedOnboarding: false,
  };
}

export function createDefaultState(): AppState {
  const profile = createDefaultProfile();
  const recs = evaluateRecommendations(profile);
  const stack = buildInitialStack(recs, profile);
  return {
    profile,
    stack,
    customProducts: [],
    checkIns: {},
    reminders: {
      icsAlarmMinutesBefore: 5,
      browserNotificationsEnabled: false,
      soundEnabled: true,
      calendarName: 'VitaPop 维小熊每日补剂提醒',
      icsSequence: 1,
    },
    xp: 50,
  };
}

export function loadAppState(): AppState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('vitapop_supplement_state_v2') ||
      localStorage.getItem('vitapop_supplement_state_v1');
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const fallback = createDefaultState();
    const legacyPreg = parsed.profile?.safetyFlags?.includes('pregnancy');
    return {
      profile: {
        ...fallback.profile,
        ...(parsed.profile || {}),
        femaleStage:
          parsed.profile?.femaleStage || (legacyPreg ? 'pregnancy' : 'none'),
        allergies: Array.isArray(parsed.profile?.allergies) && parsed.profile.allergies.length > 0
          ? parsed.profile.allergies
          : ['none'],
        routineTimes: {
          ...fallback.profile.routineTimes,
          ...(parsed.profile?.routineTimes || {}),
        },
      },
      stack: Array.isArray(parsed.stack) && parsed.stack.length > 0 ? parsed.stack : fallback.stack,
      customProducts: Array.isArray(parsed.customProducts) ? parsed.customProducts : [],
      checkIns: parsed.checkIns && typeof parsed.checkIns === 'object' ? parsed.checkIns : {},
      reminders: {
        ...fallback.reminders,
        ...(parsed.reminders || {}),
      },
      xp: typeof parsed.xp === 'number' ? parsed.xp : 50,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
