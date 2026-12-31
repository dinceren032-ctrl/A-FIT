import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dumbbell,
  History,
  Home,
  ListChecks,
  Pause,
  Play,
  Timer,
  Utensils,
  Check,
} from 'lucide-react';
import {
  type ActiveTab,
  type AnalyzedMealResult,
  type Category,
  type Exercise,
  type MealCategory,
  type MealEntry,
  type NutritionGoals,
  type TimerPreferences,
  type UserProfile,
  type WorkoutEntry,
} from './types';
import { DEFAULT_EXERCISES } from './data/defaultExercises';
import {
  formatTimerClock,
  getLocalDateKey,
  loadCustomExercises,
  loadMealEntries,
  loadNutritionGoals,
  loadTimerPrefs,
  loadUserProfile,
  loadWorkoutEntries,
  saveCustomExercises,
  saveMealEntries,
  saveNutritionGoals,
  saveTimerPrefs,
  saveUserProfile,
  saveWorkoutEntries,
} from './utils/storage';
import { playTimerFinishedChime, primeAudio } from './utils/sound';
import { HomeView } from './components/HomeView';
import { NutritionView } from './components/NutritionView';
import { RestTimerBanner } from './components/RestTimerBanner';
import { WorkoutLogger } from './components/WorkoutLogger';
import { TodaySessionPanel } from './components/TodaySessionPanel';
import { HistoryView } from './components/HistoryView';
import { ExercisesView } from './components/ExercisesView';
import { AddExerciseModal } from './components/AddExerciseModal';
import { ConfirmModal } from './components/ConfirmModal';
import { UsageGuideModal } from './components/UsageGuideModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type PendingConfirm =
  | { type: 'delete-day'; dateKey: string; count: number }
  | { type: 'clear-all' }
  | { type: 'delete-exercise'; exercise: Exercise }
  | null;

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [entries, setEntries] = useState<WorkoutEntry[]>(() => loadWorkoutEntries());
  const [customExercises, setCustomExercises] = useState<Exercise[]>(() =>
    loadCustomExercises()
  );
  const [timerPrefs, setTimerPrefs] = useState<TimerPreferences>(() =>
    loadTimerPrefs()
  );
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadUserProfile()
  );
  const [mealEntries, setMealEntries] = useState<MealEntry[]>(() =>
    loadMealEntries()
  );
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals>(() =>
    loadNutritionGoals()
  );

  // Exercise selection state
  const [selectedCategory, setSelectedCategory] = useState<Category>('Göğüs');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    DEFAULT_EXERCISES[0].id
  );

  // Modals & toast
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalCategory, setAddModalCategory] = useState<Category>('Göğüs');
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Timestamp-based 60s Rest Timer state (never drifts when switching tabs)
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number>(
    timerPrefs.defaultSeconds
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(timerPrefs.defaultSeconds);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [isTimerFinished, setIsTimerFinished] = useState<boolean>(false);
  const targetEndMsRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimeoutRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  // Persist to localStorage
  useEffect(() => {
    saveWorkoutEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveCustomExercises(customExercises);
  }, [customExercises]);

  useEffect(() => {
    saveTimerPrefs(timerPrefs);
  }, [timerPrefs]);

  useEffect(() => {
    saveUserProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    saveMealEntries(mealEntries);
  }, [mealEntries]);

  useEffect(() => {
    saveNutritionGoals(nutritionGoals);
  }, [nutritionGoals]);

  const handleAddMeal = useCallback(
    (
      result: AnalyzedMealResult,
      category: MealCategory,
      thumbnailDataUrl?: string | null
    ) => {
      const now = new Date();
      const created: MealEntry = {
        ...result,
        id: createId('meal'),
        category,
        thumbnailDataUrl: thumbnailDataUrl ?? null,
        createdAt: now.toISOString(),
        dateKey: getLocalDateKey(now),
      };
      setMealEntries((prev) => [created, ...prev]);
      showToast(`${result.mealName} (${Math.round(result.calories)} kcal) kaydedildi`);
    },
    [showToast]
  );

  const handleDeleteMeal = useCallback(
    (id: string) => {
      setMealEntries((prev) => prev.filter((m) => m.id !== id));
      showToast('Öğün silindi');
    },
    [showToast]
  );

  const handleUpdateNutritionGoals = useCallback(
    (next: NutritionGoals) => {
      setNutritionGoals(next);
      showToast('Beslenme hedefleri güncellendi');
    },
    [showToast]
  );

  const handleUpdateProfile = useCallback(
    (next: UserProfile, toastMessage?: string) => {
      setUserProfile(next);
      if (toastMessage) {
        showToast(toastMessage);
      }
    },
    [showToast]
  );

  const handleStartWorkoutFromHome = useCallback(
    (category?: Category) => {
      if (category) {
        setSelectedCategory(category);
        const all = [...DEFAULT_EXERCISES, ...customExercises];
        const first = all.find((e) => e.category === category);
        if (first) {
          setSelectedExerciseId(first.id);
        }
      }
      setActiveTab('workout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [customExercises]
  );

  // All available exercises (built-in + user custom)
  const allExercises = useMemo(
    () => [...DEFAULT_EXERCISES, ...customExercises],
    [customExercises]
  );

  // Today's logged entries (newest first)
  const todayKey = getLocalDateKey();
  const todayEntries = useMemo(
    () => entries.filter((e) => e.dateKey === todayKey),
    [entries, todayKey]
  );
  const todayMeals = useMemo(
    () => mealEntries.filter((m) => m.dateKey === todayKey),
    [mealEntries, todayKey]
  );

  // Timer ticking loop
  useEffect(() => {
    if (!isTimerRunning) return;

    const tick = () => {
      if (targetEndMsRef.current === null) return;
      const remaining = (targetEndMsRef.current - Date.now()) / 1000;
      if (remaining <= 0) {
        setSecondsLeft(0);
        setIsTimerRunning(false);
        setIsTimerFinished(true);
        targetEndMsRef.current = null;
        if (timerPrefs.soundEnabled) {
          playTimerFinishedChime();
        }
        showToast('Dinlenme süresi doldu · Yeni sete geçebilirsin');
      } else {
        setSecondsLeft(remaining);
      }
    };

    tick();
    const interval = window.setInterval(tick, 120);
    return () => window.clearInterval(interval);
  }, [isTimerRunning, timerPrefs.soundEnabled, showToast]);

  // Rest timer controls
  const startTimerWithSeconds = useCallback((duration: number) => {
    primeAudio();
    setTimerTotalSeconds(duration);
    setSecondsLeft(duration);
    setIsTimerFinished(false);
    targetEndMsRef.current = Date.now() + duration * 1000;
    setIsTimerRunning(true);
  }, []);

  const handleToggleTimer = useCallback(() => {
    primeAudio();
    if (isTimerRunning) {
      // Pause
      if (targetEndMsRef.current !== null) {
        const remaining = Math.max(0, (targetEndMsRef.current - Date.now()) / 1000);
        setSecondsLeft(remaining);
      }
      targetEndMsRef.current = null;
      setIsTimerRunning(false);
    } else {
      // Start or restart if finished
      const startFrom =
        isTimerFinished || secondsLeft <= 0.1 ? timerTotalSeconds : secondsLeft;
      setIsTimerFinished(false);
      setSecondsLeft(startFrom);
      targetEndMsRef.current = Date.now() + startFrom * 1000;
      setIsTimerRunning(true);
    }
  }, [isTimerRunning, isTimerFinished, secondsLeft, timerTotalSeconds]);

  const handleResetTimer = useCallback(() => {
    targetEndMsRef.current = null;
    setIsTimerRunning(false);
    setIsTimerFinished(false);
    setSecondsLeft(timerTotalSeconds);
  }, [timerTotalSeconds]);

  const handleAddTimerSeconds = useCallback(
    (delta: number) => {
      primeAudio();
      if (isTimerRunning && targetEndMsRef.current !== null) {
        targetEndMsRef.current += delta * 1000;
        const nextRemaining = Math.max(0, (targetEndMsRef.current - Date.now()) / 1000);
        setSecondsLeft(nextRemaining);
        setTimerTotalSeconds((prev) => Math.max(prev, Math.ceil(nextRemaining)));
      } else {
        const next = Math.max(5, Math.min(600, Math.ceil(secondsLeft) + delta));
        setSecondsLeft(next);
        setTimerTotalSeconds((prev) => Math.max(prev, next));
        setIsTimerFinished(false);
      }
    },
    [isTimerRunning, secondsLeft]
  );

  const handleSelectTimerDuration = useCallback((seconds: number) => {
    targetEndMsRef.current = null;
    setIsTimerRunning(false);
    setIsTimerFinished(false);
    setTimerTotalSeconds(seconds);
    setSecondsLeft(seconds);
    setTimerPrefs((prev) => ({ ...prev, defaultSeconds: seconds }));
  }, []);

  const handleToggleSound = useCallback(() => {
    primeAudio();
    setTimerPrefs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleToggleAutoStart = useCallback(() => {
    setTimerPrefs((prev) => ({ ...prev, autoStartOnSave: !prev.autoStartOnSave }));
  }, []);

  // Category & exercise selection
  const handleSelectCategory = useCallback(
    (category: Category) => {
      setSelectedCategory(category);
      const first = allExercises.find((e) => e.category === category);
      if (first) {
        setSelectedExerciseId(first.id);
      }
    },
    [allExercises]
  );

  const handleOpenAddExercise = useCallback((defaultCat: Category) => {
    setAddModalCategory(defaultCat);
    setAddModalOpen(true);
  }, []);

  const handleAddCustomExercise = useCallback(
    (name: string, category: Category) => {
      const created: Exercise = {
        id: createId('custom'),
        name,
        category,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      setCustomExercises((prev) => [...prev, created]);
      setSelectedCategory(category);
      setSelectedExerciseId(created.id);
      showToast(`"${name}" ${category} listesine eklendi`);
    },
    [showToast]
  );

  const handleSelectExerciseForWorkout = useCallback((exercise: Exercise) => {
    setSelectedCategory(exercise.category);
    setSelectedExerciseId(exercise.id);
    setActiveTab('workout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Workout CRUD handlers
  const handleSaveEntry = useCallback(
    (payload: { exercise: Exercise; sets: number; reps: number; weightKg: number }) => {
      const now = new Date();
      const entry: WorkoutEntry = {
        id: createId('log'),
        exerciseId: payload.exercise.id,
        exerciseName: payload.exercise.name,
        category: payload.exercise.category,
        sets: payload.sets,
        reps: payload.reps,
        weightKg: payload.weightKg,
        createdAt: now.toISOString(),
        dateKey: getLocalDateKey(now),
      };
      setEntries((prev) => [entry, ...prev]);

      if (timerPrefs.autoStartOnSave) {
        startTimerWithSeconds(timerPrefs.defaultSeconds);
        showToast(
          `${payload.exercise.name} kaydedildi · ${timerPrefs.defaultSeconds} sn dinlenme başladı`
        );
      } else {
        showToast(`${payload.exercise.name} kaydedildi`);
      }
    },
    [timerPrefs.autoStartOnSave, timerPrefs.defaultSeconds, startTimerWithSeconds, showToast]
  );

  const handleUpdateEntry = useCallback(
    (id: string, sets: number, reps: number, weightKg: number) => {
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, sets, reps, weightKg } : e))
      );
      showToast('Kayıt güncellendi');
    },
    [showToast]
  );

  const handleDeleteEntry = useCallback(
    (id: string) => {
      setEntries((prev) => prev.filter((e) => e.id !== id));
      showToast('Kayıt silindi');
    },
    [showToast]
  );

  const handleExecuteConfirm = useCallback(() => {
    if (!pendingConfirm) return;
    if (pendingConfirm.type === 'delete-day') {
      setEntries((prev) => prev.filter((e) => e.dateKey !== pendingConfirm.dateKey));
      showToast('Günün kayıtları silindi');
    } else if (pendingConfirm.type === 'clear-all') {
      setEntries([]);
      showToast('Tüm geçmiş temizlendi');
    } else if (pendingConfirm.type === 'delete-exercise') {
      const targetId = pendingConfirm.exercise.id;
      setCustomExercises((prev) => prev.filter((ex) => ex.id !== targetId));
      if (selectedExerciseId === targetId) {
        const fallback = DEFAULT_EXERCISES.find(
          (ex) => ex.category === pendingConfirm.exercise.category
        );
        if (fallback) setSelectedExerciseId(fallback.id);
      }
      showToast(`"${pendingConfirm.exercise.name}" silindi`);
    }
    setPendingConfirm(null);
  }, [pendingConfirm, selectedExerciseId, showToast]);

  const confirmDialogProps = useMemo(() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.type === 'delete-day') {
      return {
        title: 'Günün kayıtlarını sil?',
        description: `Bu güne ait ${pendingConfirm.count} antrenman kaydı telefon hafızasından kalıcı olarak silinecek.`,
        confirmLabel: 'Günü Sil',
      };
    }
    if (pendingConfirm.type === 'clear-all') {
      return {
        title: 'Tüm geçmişi temizle?',
        description:
          'Kaydedilen tüm antrenman kayıtları telefon hafızasından kalıcı olarak silinecek. Özel hareketlerin korunur.',
        confirmLabel: 'Tümünü Sil',
      };
    }
    return {
      title: 'Özel hareketi sil?',
      description: `"${pendingConfirm.exercise.name}" hareket listesinden kaldırılacak. Geçmişteki kayıtların silinmez.`,
      confirmLabel: 'Hareketi Sil',
    };
  }, [pendingConfirm]);

  const navItems: { id: ActiveTab; label: string; icon: typeof Dumbbell }[] = [
    { id: 'home', label: 'Anasayfa', icon: Home },
    { id: 'workout', label: 'Antrenman', icon: Dumbbell },
    { id: 'nutrition', label: 'Beslenme', icon: Utensils },
    { id: 'exercises', label: 'Hareketler', icon: ListChecks },
    { id: 'history', label: 'Geçmişim', icon: History },
  ];

  return (
    <div className="min-h-screen text-[#F3EFE6] flex flex-col">
      {/* Top Bar: Refined 3-zone luxury bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-white/[0.07] bg-[#0B0A09]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-2xl font-bold tracking-[0.08em] text-[#F3EFE6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            A+1
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Ana gezinme"
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#F3EFE6]' : 'text-[#B2A898] hover:text-[#F3EFE6]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute -bottom-[17px] left-0 right-0 h-[2px] bg-[#E6D5B8]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Optional install trigger + compact live rest timer + optional profile avatar on desktop */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleToggleTimer}
              aria-label={isTimerRunning ? 'Dinlenme sayacını duraklat' : 'Dinlenme sayacını başlat'}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl px-3 text-xs font-bold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isTimerRunning
                  ? 'bg-[#C8AE7E] text-[#0B0A09]'
                  : isTimerFinished
                    ? 'border border-[#C8AE7E] bg-[#C8AE7E]/15 text-[#C8AE7E]'
                    : 'border border-white/[0.12] bg-[#141210] text-[#F3EFE6] hover:border-white/[0.25]'
              }`}
            >
              {isTimerRunning ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : isTimerFinished ? (
                <Timer className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current text-[#C8AE7E]" />
              )}
              <span className="font-mono text-sm tracking-tight">
                {formatTimerClock(secondsLeft)}
              </span>
            </button>

            {userProfile.photoDataUrl && (
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                aria-label="Profil ve anasayfa"
                className="hidden h-9 w-9 overflow-hidden rounded-full border border-[#E6D5B8]/40 transition-transform hover:scale-105 cursor-pointer sm:block shrink-0"
              >
                <img
                  src={userProfile.photoDataUrl}
                  alt={userProfile.name || 'Profil'}
                  className="h-full w-full object-cover"
                />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-12 sm:pt-8">
        {activeTab === 'home' && (
          <HomeView
            profile={userProfile}
            entries={entries}
            todayEntries={todayEntries}
            onUpdateProfile={handleUpdateProfile}
            onStartWorkout={handleStartWorkoutFromHome}
            onGoToHistory={() => setActiveTab('history')}
            onGoToExercises={() => setActiveTab('exercises')}
            onGoToNutrition={() => setActiveTab('nutrition')}
            onOpenGuide={() => setGuideModalOpen(true)}
          />
        )}

        {activeTab === 'workout' && (
          <div className="space-y-6">
            <RestTimerBanner
              secondsLeft={secondsLeft}
              totalSeconds={timerTotalSeconds}
              isRunning={isTimerRunning}
              isFinished={isTimerFinished}
              prefs={timerPrefs}
              onToggleRun={handleToggleTimer}
              onReset={handleResetTimer}
              onAddSeconds={handleAddTimerSeconds}
              onSelectDuration={handleSelectTimerDuration}
              onToggleSound={handleToggleSound}
              onToggleAutoStart={handleToggleAutoStart}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <WorkoutLogger
                  exercises={allExercises}
                  selectedCategory={selectedCategory}
                  selectedExerciseId={selectedExerciseId}
                  entries={entries}
                  onSelectCategory={handleSelectCategory}
                  onSelectExercise={setSelectedExerciseId}
                  onOpenAddExercise={handleOpenAddExercise}
                  onSaveEntry={handleSaveEntry}
                />
              </div>

              <div className="lg:col-span-5">
                <TodaySessionPanel
                  todayEntries={todayEntries}
                  onDeleteEntry={handleDeleteEntry}
                  onUpdateEntry={handleUpdateEntry}
                  onGoToHistory={() => setActiveTab('history')}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'nutrition' && (
          <NutritionView
            todayMeals={todayMeals}
            goals={nutritionGoals}
            onAddMeal={handleAddMeal}
            onDeleteMeal={handleDeleteMeal}
            onUpdateGoals={handleUpdateNutritionGoals}
          />
        )}

        {activeTab === 'exercises' && (
          <ExercisesView
            exercises={allExercises}
            entries={entries}
            onOpenAddExercise={handleOpenAddExercise}
            onSelectForWorkout={handleSelectExerciseForWorkout}
            onRequestDeleteCustom={(exercise) =>
              setPendingConfirm({ type: 'delete-exercise', exercise })
            }
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={entries}
            onDeleteEntry={handleDeleteEntry}
            onRequestDeleteDay={(dateKey, count) =>
              setPendingConfirm({ type: 'delete-day', dateKey, count })
            }
            onRequestClearAll={() => setPendingConfirm({ type: 'clear-all' })}
            onGoToWorkout={() => setActiveTab('workout')}
          />
        )}
      </main>

      {/* Subtle Desktop Footer */}
      <footer className="hidden border-t border-white/[0.06] py-5 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-[#857C6E]">
          <span>A+1 · Antrenman Takip</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setGuideModalOpen(true)}
              className="font-semibold text-[#C8AE7E] transition-colors hover:text-[#D8C299] cursor-pointer"
            >
              Kullanım Rehberi
            </button>
            <span aria-hidden="true" className="text-white/15">
              ·
            </span>
            <span>Tüm veriler yalnızca bu cihazda saklanır.</span>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (60px + safe-area) */}
      <nav
        aria-label="Mobil sekme çubuğu"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0B0A09]/94 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-[60px] grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-full flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#C8AE7E]' : 'text-[#B2A898]'
                }`}
              >
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline connectivity indicator */}
      <OfflineIndicator />

      {/* Toast confirmation banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[76px] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-[#C8AE7E]/40 bg-[#16201B] px-4 py-2.5 text-xs font-semibold text-[#F3EFE6] shadow-lg md:bottom-6"
        >
          <Check className="h-3.5 w-3.5 shrink-0 text-[#C8AE7E]" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* Custom Exercise Modal */}
      <AddExerciseModal
        isOpen={addModalOpen}
        defaultCategory={addModalCategory}
        existingExercises={allExercises}
        onClose={() => setAddModalOpen(false)}
        onAdd={handleAddCustomExercise}
      />

      {/* Reusable Confirm Dialog */}
      <ConfirmModal
        isOpen={pendingConfirm !== null}
        title={confirmDialogProps?.title ?? ''}
        description={confirmDialogProps?.description ?? ''}
        confirmLabel={confirmDialogProps?.confirmLabel ?? 'Onayla'}
        onConfirm={handleExecuteConfirm}
        onCancel={() => setPendingConfirm(null)}
      />

      {/* Interactive Usage Guide Modal */}
      <UsageGuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
