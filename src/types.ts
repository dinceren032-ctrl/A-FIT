export type Category = 'Göğüs' | 'Sırt' | 'Bacak' | 'Omuz' | 'Kol';

export const CATEGORIES: Category[] = ['Göğüs', 'Sırt', 'Bacak', 'Omuz', 'Kol'];

export type ActiveTab = 'home' | 'workout' | 'nutrition' | 'exercises' | 'history';

export type MealCategory = 'Kahvaltı' | 'Öğle' | 'Akşam' | 'Ara Öğün';

export const MEAL_CATEGORIES: MealCategory[] = [
  'Kahvaltı',
  'Öğle',
  'Akşam',
  'Ara Öğün',
];

export interface MealItem {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface AnalyzedMealResult {
  mealName: string;
  suggestedCategory: MealCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  confidenceNote: string;
  items: MealItem[];
}

export interface MealEntry extends AnalyzedMealResult {
  id: string;
  category: MealCategory;
  thumbnailDataUrl?: string | null;
  createdAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD in local timezone
}

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserProfile {
  name: string;
  goal: string;
  photoDataUrl: string | null;
}

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  isCustom?: boolean;
  createdAt?: string;
}

export interface WorkoutEntry {
  id: string;
  exerciseId: string;
  exerciseName: string;
  category: Category;
  sets: number;
  reps: number;
  weightKg: number;
  createdAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD in local timezone
}

export interface TimerPreferences {
  defaultSeconds: number;
  soundEnabled: boolean;
  autoStartOnSave: boolean;
}
