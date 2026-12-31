import type { Exercise, TimerPreferences, UserProfile, WorkoutEntry } from '../types';

const STORAGE_KEYS = {
  entries: 'demir_workout_entries_v1',
  customExercises: 'demir_custom_exercises_v1',
  timerPrefs: 'demir_timer_prefs_v1',
  profile: 'a1_user_profile_v1',
} as const;

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '',
  goal: '',
  photoDataUrl: null,
};

export const DEFAULT_TIMER_PREFS: TimerPreferences = {
  defaultSeconds: 60,
  soundEnabled: true,
  autoStartOnSave: true,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadWorkoutEntries(): WorkoutEntry[] {
  const data = safeRead<unknown>(STORAGE_KEYS.entries, []);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (item): item is WorkoutEntry =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as WorkoutEntry).id === 'string' &&
      typeof (item as WorkoutEntry).exerciseName === 'string' &&
      typeof (item as WorkoutEntry).sets === 'number' &&
      typeof (item as WorkoutEntry).reps === 'number' &&
      typeof (item as WorkoutEntry).weightKg === 'number'
  );
}

export function saveWorkoutEntries(entries: WorkoutEntry[]): boolean {
  return safeWrite(STORAGE_KEYS.entries, entries);
}

export function loadCustomExercises(): Exercise[] {
  const data = safeRead<unknown>(STORAGE_KEYS.customExercises, []);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (item): item is Exercise =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Exercise).id === 'string' &&
      typeof (item as Exercise).name === 'string' &&
      typeof (item as Exercise).category === 'string'
  );
}

export function saveCustomExercises(exercises: Exercise[]): boolean {
  return safeWrite(STORAGE_KEYS.customExercises, exercises);
}

export function loadTimerPrefs(): TimerPreferences {
  const saved = safeRead<Partial<TimerPreferences>>(STORAGE_KEYS.timerPrefs, {});
  return {
    defaultSeconds:
      typeof saved.defaultSeconds === 'number' && saved.defaultSeconds >= 10 && saved.defaultSeconds <= 300
        ? saved.defaultSeconds
        : DEFAULT_TIMER_PREFS.defaultSeconds,
    soundEnabled:
      typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : DEFAULT_TIMER_PREFS.soundEnabled,
    autoStartOnSave:
      typeof saved.autoStartOnSave === 'boolean'
        ? saved.autoStartOnSave
        : DEFAULT_TIMER_PREFS.autoStartOnSave,
  };
}

export function saveTimerPrefs(prefs: TimerPreferences): boolean {
  return safeWrite(STORAGE_KEYS.timerPrefs, prefs);
}

export function loadUserProfile(): UserProfile {
  const saved = safeRead<Partial<UserProfile>>(STORAGE_KEYS.profile, {});
  return {
    name: typeof saved.name === 'string' ? saved.name.slice(0, 48) : '',
    goal: typeof saved.goal === 'string' ? saved.goal.slice(0, 80) : '',
    photoDataUrl:
      typeof saved.photoDataUrl === 'string' && saved.photoDataUrl.startsWith('data:image/')
        ? saved.photoDataUrl
        : null,
  };
}

export function saveUserProfile(profile: UserProfile): boolean {
  return safeWrite(STORAGE_KEYS.profile, profile);
}

/**
 * Center-crops and compresses a user-selected image file into a compact
 * square JPEG data URL so it persists cleanly in localStorage offline.
 */
export function compressProfileImage(file: File, size = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Lütfen geçerli bir görsel dosyası seç.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Görsel okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel işlenemedi.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Tarayıcı görsel işlemeyi desteklemiyor.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = '#0B0A09';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTurkishDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  const todayKey = getLocalDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  const formatted = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(date);

  if (dateKey === todayKey) return `Bugün · ${formatted}`;
  if (dateKey === yesterdayKey) return `Dün · ${formatted}`;
  return formatted;
}

export function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatNumber(value: number, maxDecimals = 1): string {
  return new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatTimerClock(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function calculateVolume(entry: Pick<WorkoutEntry, 'sets' | 'reps' | 'weightKg'>): number {
  return Math.round(entry.sets * entry.reps * entry.weightKg * 10) / 10;
}

export function exportEntriesToCsv(entries: WorkoutEntry[]): void {
  const header = ['Tarih', 'Saat', 'Kategori', 'Hareket', 'Set', 'Tekrar', 'Ağırlık (kg)', 'Toplam Hacim (kg)'];
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes('"') || str.includes(',') || str.includes(';') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = entries.map((e) => [
    e.dateKey,
    formatTimeShort(e.createdAt),
    e.category,
    e.exerciseName,
    e.sets,
    e.reps,
    e.weightKg,
    calculateVolume(e),
  ]);
  const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(escape).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `a1-antrenman-gecmisi-${getLocalDateKey()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
