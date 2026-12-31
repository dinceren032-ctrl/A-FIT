export type Category = 'Göğüs' | 'Sırt' | 'Bacak' | 'Omuz' | 'Kol';

export const CATEGORIES: Category[] = ['Göğüs', 'Sırt', 'Bacak', 'Omuz', 'Kol'];

export type ActiveTab = 'home' | 'workout' | 'exercises' | 'history';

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
