export type Sex = 'female' | 'male' | 'other';

export type AgeGroup = 'under-12' | '12-17' | '18-29' | '30-44' | '45-59' | '60+';

export type FemaleStage =
  | 'none'
  | 'menstruation'
  | 'trying_to_conceive'
  | 'pregnancy'
  | 'breastfeeding';

export type GoalId =
  | 'energy'
  | 'sleep'
  | 'eye_brain'
  | 'fitness'
  | 'immunity'
  | 'skin_hair'
  | 'gut'
  | 'bone_joint';

export type SunExposure = 'low' | 'moderate' | 'high';

export type DietHabit = 'balanced' | 'low_fish' | 'vegetarian' | 'takeout' | 'dairy_free';

export type CaffeineHabit = 'none' | 'moderate' | 'heavy';

export type ExerciseLevel = 'sedentary' | 'light' | 'active' | 'intense';

export type AllergyIntolerance =
  | 'none'
  | 'fish_shellfish'
  | 'dairy_lactose'
  | 'nuts'
  | 'soy_gluten'
  | 'sensitive_stomach'
  | 'caffeine_sensitive';

export type SafetyFlag =
  | 'pregnancy'
  | 'anticoagulant'
  | 'thyroid'
  | 'kidney'
  | 'none';

export type TimeSlotId = 'morning_empty' | 'breakfast' | 'lunch' | 'dinner' | 'bedtime';

export type AbsorptionType =
  | 'fat_soluble'
  | 'water_soluble'
  | 'mineral'
  | 'probiotic'
  | 'amino_other';

export type PillShape =
  | 'capsule'
  | 'softgel'
  | 'tablet'
  | 'powder'
  | 'drop'
  | 'gummy';

export interface RoutineTimes {
  morning_empty: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  bedtime: string;
}

export interface UserProfile {
  nickname: string;
  sex: Sex;
  ageGroup: AgeGroup;
  femaleStage: FemaleStage;
  goals: GoalId[];
  sunExposure: SunExposure;
  dietHabits: DietHabit[];
  caffeine: CaffeineHabit;
  exercise: ExerciseLevel;
  allergies: AllergyIntolerance[];
  safetyFlags: SafetyFlag[];
  routineTimes: RoutineTimes;
  completedOnboarding: boolean;
}

export interface FoodItem {
  name: string;
  iconKey:
    | 'avocado'
    | 'egg'
    | 'nuts'
    | 'salmon'
    | 'citrus'
    | 'kiwi'
    | 'berries'
    | 'yogurt'
    | 'oats'
    | 'olive_oil'
    | 'meat'
    | 'banana'
    | 'water'
    | 'pepper';
  reason: string;
}

export interface AvoidItem {
  name: string;
  gapHint: string;
  reason: string;
}

export type NutrientKey =
  | 'vit_d3'
  | 'vit_k2'
  | 'omega3_epa_dha'
  | 'magnesium'
  | 'vit_c'
  | 'zinc'
  | 'iron'
  | 'calcium'
  | 'vit_b6'
  | 'vit_b12'
  | 'folate'
  | 'lutein'
  | 'coq10'
  | 'creatine'
  | 'collagen'
  | 'l_theanine'
  | 'curcumin'
  | 'probiotics'
  | 'other';

export interface NutrientAmount {
  key: NutrientKey;
  name: string;
  amount: number;
  unit: string;
}

export interface SupplementSpec {
  id: string;
  name: string;
  enName: string;
  tagline: string;
  category: string;
  pillShape: PillShape;
  accentColor: string;
  badgeBg: string;
  absorptionType: AbsorptionType;
  absorptionSummary: string;
  defaultDose: string;
  doseUnitHint: string;
  upperLimit: string;
  preferredSlot: TimeSlotId;
  allowedSlots: TimeSlotId[];
  withFoodRequirement: 'empty_stomach' | 'with_fat_meal' | 'with_any_meal' | 'anytime';
  bestFoods: FoodItem[];
  avoidWith: AvoidItem[];
  synergyIds: string[];
  conflictIds: string[];
  evidenceLevel: 'A' | 'B';
  keyBenefits: string[];
  scienceTip: string;
  cautions: {
    pregnancy?: 'avoid' | 'doctor';
    anticoagulant?: 'doctor';
    thyroid?: 'avoid' | 'doctor';
    kidney?: 'doctor';
  };
  defaultSupplyDays: number;
}

export interface CustomProduct {
  id: string;
  brand: string;
  name: string;
  pillShape: PillShape;
  accentColor: string;
  servingLabel: string;
  slot: TimeSlotId;
  enabled: boolean;
  remainingServings: number;
  totalServings: number;
  ingredients: NutrientAmount[];
  note?: string;
}

export interface NutrientTotalSummary {
  key: NutrientKey;
  name: string;
  unit: string;
  totalAmount: number;
  upperLimit: number | null;
  status: 'safe' | 'near_ul' | 'exceeds_ul';
  sources: Array<{ label: string; amount: number }>;
}

export type RecommendationTier = 'essential' | 'boost' | 'optional';

export interface RecommendationResult {
  supplementId: string;
  tier: RecommendationTier;
  score: number;
  personalizedDose: string;
  reasons: string[];
  allergyNote?: string;
  stageNote?: string;
  safetyNotice?: string;
  blockedBySafety?: boolean;
}

export interface StackEntry {
  supplementId: string;
  enabled: boolean;
  customDose: string;
  slot: TimeSlotId;
  remainingServings: number;
  totalServings: number;
  note?: string;
}

export interface SynergyAlert {
  id: string;
  pairNames: [string, string];
  title: string;
  description: string;
  sameSlotBonus: boolean;
}

export interface ConflictAlert {
  id: string;
  severity: 'warn' | 'info';
  title: string;
  description: string;
  suggestion: string;
  autoResolved?: boolean;
}

export interface SlotItemView {
  id: string;
  isCustom: boolean;
  brand?: string;
  name: string;
  doseLabel: string;
  pillShape: PillShape;
  accentColor: string;
  remainingServings: number;
  totalServings: number;
  absorptionSummary: string;
  bestFoods: FoodItem[];
  avoidWith: AvoidItem[];
  ingredientsSummary?: string;
  spec?: SupplementSpec;
  recommendation?: RecommendationResult;
}

export interface DailySlotPlan {
  slotId: TimeSlotId;
  label: string;
  subtitle: string;
  time: string;
  themeColor: string;
  bgTint: string;
  entries: SlotItemView[];
  recommendedFoods: FoodItem[];
  avoidNotes: AvoidItem[];
  mealInspiration: string;
}

export interface ReminderSettings {
  icsAlarmMinutesBefore: number;
  browserNotificationsEnabled: boolean;
  soundEnabled: boolean;
  calendarName: string;
  icsSequence?: number;
  lastSyncedFingerprint?: string;
}

export type DailyCheckIns = Record<string, Record<string, boolean>>;

export interface AppState {
  profile: UserProfile;
  stack: StackEntry[];
  customProducts: CustomProduct[];
  checkIns: DailyCheckIns;
  reminders: ReminderSettings;
  xp: number;
}
